import type { SiteContent } from '@/lib/site-content'

export const SEARCH_QUERY_MAX_LENGTH = 200

export type SiteSearchResult = {
  id: string
  title: string
  description: string
  href: string
  type: 'Page' | 'Expertise' | 'Portfolio' | 'Team'
}

type SearchDocument = SiteSearchResult & { keywords?: string }

export function normalizeSearchQuery(value: string | string[] | undefined): string {
  const query = Array.isArray(value) ? value[0] : value
  return (query || '').slice(0, SEARCH_QUERY_MAX_LENGTH).trim().replace(/\s+/g, ' ')
}

function searchableText(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
}

function getSearchDocuments({
  settings,
  highlights,
  projects,
  team,
}: SiteContent): SearchDocument[] {
  return [
    {
      id: 'page-home',
      title: 'Home',
      description: `${settings.hero.title} ${settings.hero.description}`,
      href: '/',
      type: 'Page',
      keywords: `${settings.companyName} ${settings.hero.eyebrow}`,
    },
    {
      id: 'page-about',
      title: 'About us',
      description: [
        settings.about.title,
        settings.about.introduction,
        settings.about.description,
        ...settings.about.benefits.map((benefit) => `${benefit.title} ${benefit.description}`),
      ].join(' '),
      href: '/about',
      type: 'Page',
      keywords: `${settings.companyName} Our approach Microsoft certified development team Power Platform Dynamics 365 Azure`,
    },
    {
      id: 'page-expertise',
      title: 'Our Expertise',
      description:
        'The platforms and technologies we bring together to build applications, automate work and connect your business.',
      href: '/expertise',
      type: 'Page',
      keywords:
        'Services Microsoft solutions consulting Power Platform apps automation Dynamics 365 business applications Microsoft Azure cloud integration Business Intelligence analytics insights',
    },
    {
      id: 'page-portfolio',
      title: 'Portfolio',
      description:
        'A closer look at the businesses and organizations we’ve supported with Microsoft solutions.',
      href: '/portfolio',
      type: 'Page',
      keywords: 'Good technology Meaningful work projects clients',
    },
    {
      id: 'page-team',
      title: 'Our team',
      description:
        'Microsoft expertise. A practical perspective. A shared commitment to helping your business move forward.',
      href: '/team',
      type: 'Page',
      keywords: 'The people behind your next solution',
    },
    {
      id: 'page-contact',
      title: 'Contact us',
      description: `Connect with our team to discuss your business and the right Microsoft solutions for it. ${settings.contact.email} ${settings.contact.phone} ${settings.contact.address}`,
      href: '/contact',
      type: 'Page',
      keywords: 'Email Call Phone Address Get in touch project enquiry',
    },
    ...highlights.map((highlight): SearchDocument => ({
      id: `expertise-${highlight.id}`,
      title: highlight.title,
      description: highlight.description || 'Explore our Microsoft platforms and technologies.',
      href: '/expertise',
      type: 'Expertise',
      keywords: 'Our capabilities services Microsoft solutions',
    })),
    ...projects.map((project): SearchDocument => ({
      id: `portfolio-${project.id}`,
      title: project.title,
      description: project.description,
      href: project.slug ? `/portfolio#${encodeURIComponent(project.slug)}` : '/portfolio',
      type: 'Portfolio',
      keywords: [
        project.client,
        project.category,
        project.projectDate,
        ...project.technologies,
      ].join(' '),
    })),
    ...team.map((member): SearchDocument => ({
      id: `team-${member.id}`,
      title: member.name,
      description: [member.role, member.bio].filter(Boolean).join('. '),
      href: `/team#member-${encodeURIComponent(member.id)}`,
      type: 'Team',
      keywords: member.email,
    })),
  ]
}

/** Searches only the public content supplied by getSiteContent, without a separate index. */
export function searchSiteContent(
  content: SiteContent,
  input: string | string[] | undefined,
): SiteSearchResult[] {
  const query = searchableText(normalizeSearchQuery(input))
  const terms = [...new Set(query.match(/[\p{L}\p{N}]+/gu) || [])]
  if (terms.length === 0) return []

  return getSearchDocuments(content)
    .map((document) => {
      const title = searchableText(document.title)
      const description = searchableText(document.description)
      const keywords = searchableText(`${document.type} ${document.keywords || ''}`)
      const text = `${title} ${description} ${keywords}`
      if (!terms.every((term) => text.includes(term))) return null

      const score =
        (title === query ? 30 : title.includes(query) ? 15 : 0) +
        terms.reduce(
          (total, term) =>
            total + (title.includes(term) ? 8 : 0) + (keywords.includes(term) ? 3 : 0),
          0,
        )

      return { document, score }
    })
    .filter((match): match is { document: SearchDocument; score: number } => match !== null)
    .sort((a, b) => b.score - a.score)
    .map(({ document: { keywords: _keywords, ...result } }) => ({
      ...result,
      description:
        result.description.length > 240
          ? `${result.description.slice(0, 237).trimEnd()}…`
          : result.description,
    }))
}
