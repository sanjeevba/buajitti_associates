import type { Metadata } from 'next'
import Link from 'next/link'

import { PageIntro } from '@/components/site/Shared'
import { getSiteContent } from '@/lib/site-content'
import { normalizeSearchQuery, searchSiteContent } from '@/lib/site-search'
import { Search } from '@/search/Component'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search our expertise, portfolio, team and contact information.',
  robots: { index: false, follow: true },
}

type Args = {
  searchParams: Promise<{ q?: string | string[] }>
}

export default async function SearchPage({ searchParams }: Args) {
  const query = normalizeSearchQuery((await searchParams).q)
  const content = await getSiteContent()
  const results = searchSiteContent(content, query)

  return (
    <main id="main-content">
      <PageIntro eyebrow="SEARCH THE SITE" title="What are you looking for?">
        Find our expertise, projects, people and contact information.
      </PageIntro>
      <section className="site-section">
        <div className="site-container search-page-content">
          <Search key={query} defaultQuery={query} />
          {query ? (
            <>
              <p className="search-summary" role="status">
                {results.length} {results.length === 1 ? 'result' : 'results'} for “{query}”
              </p>
              {results.length > 0 ? (
                <ul className="search-results" aria-label="Search results">
                  {results.map((result) => (
                    <li key={result.id} className="search-result">
                      <span className="search-result-type">{result.type}</span>
                      <h2>
                        <Link href={result.href}>{result.title}</Link>
                      </h2>
                      <p>{result.description}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="search-empty">
                  <h2>No results found.</h2>
                  <p>Try a different name, a technology such as Power Apps, or a shorter search.</p>
                </div>
              )}
            </>
          ) : (
            <p className="search-empty">
              Enter a keyword to search, such as Power Apps, a client name or a team member.
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
