'use client'
import Form from 'next/form'
import { Search as SearchIcon } from 'lucide-react'
import { useId, type FormEventHandler } from 'react'

type SearchProps = {
  defaultQuery?: string
  compact?: boolean
  onSubmit?: FormEventHandler<HTMLFormElement>
}

export function Search({ defaultQuery = '', compact = false, onSubmit }: SearchProps) {
  const id = useId()
  return (
    <Form
      action="/search"
      className={`site-search-form${compact ? ' site-search-form-compact' : ''}`}
      role="search"
      aria-label="Site search"
      onSubmit={onSubmit}
    >
      <label htmlFor={id} className="sr-only">
        Search the site
      </label>
      <input
        id={id}
        type="search"
        name="q"
        defaultValue={defaultQuery}
        placeholder={compact ? 'Search the site…' : 'What are you looking for?'}
        maxLength={200}
        enterKeyHint="search"
      />
      <button type="submit" className="button">
        <SearchIcon size={18} aria-hidden="true" />
        <span className={compact ? 'sr-only' : undefined}>Search</span>
      </button>
    </Form>
  )
}
