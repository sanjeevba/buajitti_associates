// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { getLegacySiteContent } from '@/lib/site-content'
import { normalizeSearchQuery, searchSiteContent } from '@/lib/site-search'

const content = getLegacySiteContent()

describe('Site search', () => {
  it('normalizes repeated query parameters, whitespace and oversized input', () => {
    expect(normalizeSearchQuery(['  Power\n Apps  ', 'ignored'])).toBe('Power Apps')
    expect(normalizeSearchQuery(undefined)).toBe('')
    expect(normalizeSearchQuery('x'.repeat(201))).toHaveLength(200)
  })

  it('does not return every document for empty or punctuation-only searches', () => {
    expect(searchSiteContent(content, '  ')).toEqual([])
    expect(searchSiteContent(content, '&?!')).toEqual([])
  })

  it('matches case-insensitively and ranks an exact expertise title first', () => {
    expect(searchSiteContent(content, 'pOwEr aPpS')[0]).toMatchObject({
      title: 'Power Apps',
      type: 'Expertise',
      href: '/expertise',
    })
  })

  it('finds portfolio projects by client and links to the matching project', () => {
    const project = content.projects[0]
    expect(searchSiteContent(content, project.client)).toContainEqual(
      expect.objectContaining({
        id: `portfolio-${project.id}`,
        href: `/portfolio#${encodeURIComponent(project.slug)}`,
      }),
    )
  })

  it('finds team members by name and links to their profile', () => {
    const member = content.team[0]
    expect(searchSiteContent(content, member.name)[0]).toMatchObject({
      title: member.name,
      type: 'Team',
      href: `/team#member-${encodeURIComponent(member.id)}`,
    })
  })

  it('requires all query terms and has a no-results outcome', () => {
    expect(searchSiteContent(content, 'Power nonexistentterm')).toEqual([])
    expect(searchSiteContent(content, 'nonexistentterm')).toEqual([])
  })

  it('finds contact details and searches supplied content without stale indexed entries', () => {
    expect(searchSiteContent(content, content.settings.contact.email)).toContainEqual(
      expect.objectContaining({ href: '/contact' }),
    )
    expect(
      searchSiteContent({ ...content, projects: [] }, content.projects[0].client),
    ).not.toContainEqual(expect.objectContaining({ type: 'Portfolio' }))
  })
})
