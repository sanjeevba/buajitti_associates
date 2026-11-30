import { createElement, type FormHTMLAttributes } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SiteHeader } from '@/components/site/SiteHeader'
import { Search } from '@/search/Component'

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))

vi.mock('next/link', () => ({ default: 'a' }))
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => navigation,
}))
vi.mock('next/form', () => ({
  default: ({ onSubmit, ...props }: FormHTMLAttributes<HTMLFormElement>) => {
    const handleSubmit: NonNullable<FormHTMLAttributes<HTMLFormElement>['onSubmit']> = (event) => {
      event.preventDefault()
      onSubmit?.(event)
    }
    return createElement('form', { ...props, onSubmit: handleSubmit })
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

const renderHeader = () =>
  render(createElement(SiteHeader, { companyName: 'Buajitti & Associates' }))

describe('Header search', () => {
  it('shows a labelled search field immediately without opening a panel', () => {
    renderHeader()
    const input = screen.getByRole('searchbox', { name: 'Search the site' }) as HTMLInputElement

    expect(input.placeholder).toBe('Search the site…')
    expect(screen.getByRole('search', { name: 'Site search' }).contains(input)).toBe(true)
    expect(screen.queryByRole('button', { name: 'Open search' })).toBeNull()
    expect(screen.getByRole('button', { name: /^Search$/ }).getAttribute('type')).toBe('submit')
  })

  it('keeps search available when typing, clicking outside or pressing Escape', () => {
    renderHeader()
    const input = screen.getByRole('searchbox') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Power Apps' } })
    const outside = screen.getByRole('link', { name: 'About us' })
    fireEvent.pointerDown(outside)
    act(() => outside.focus())

    expect(screen.getByRole('searchbox')).toBe(input)
    expect(input.value).toBe('Power Apps')
    expect(document.activeElement).toBe(outside)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('searchbox')).toBe(input)
  })

  it('keeps search present while navigation opens and closes on Escape', () => {
    renderHeader()
    const input = screen.getByRole('searchbox')
    const menuToggle = screen.getByRole('button', { name: 'Open navigation' })
    fireEvent.click(menuToggle)
    expect(menuToggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('searchbox')).toBe(input)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(menuToggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(menuToggle)
    expect(screen.getByRole('searchbox')).toBe(input)

    fireEvent.click(menuToggle)
    expect(menuToggle.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(menuToggle)
    expect(menuToggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByRole('searchbox')).toBe(input)
  })

  it('closes navigation on submission and preserves the search field and query', () => {
    renderHeader()
    const menuToggle = screen.getByRole('button', { name: 'Open navigation' })
    fireEvent.click(menuToggle)
    const form = screen.getByRole('search') as HTMLFormElement
    const input = screen.getByRole('searchbox') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Power Apps' } })
    expect(new FormData(form).get('q')).toBe('Power Apps')

    fireEvent.submit(form)

    expect(menuToggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByRole('searchbox')).toBe(input)
    expect(input.value).toBe('Power Apps')
    expect(new FormData(form).get('q')).toBe('Power Apps')
  })
})

describe('Site search form', () => {
  it('preserves the current query and submits it through a GET form', () => {
    render(createElement(Search, { defaultQuery: 'Dynamics & Power Apps' }))
    const form = screen.getByRole('search', { name: 'Site search' }) as HTMLFormElement
    const input = screen.getByRole('searchbox', { name: 'Search the site' }) as HTMLInputElement

    expect(form.getAttribute('action')).toBe('/search')
    expect(form.method).toBe('get')
    expect(input.name).toBe('q')
    expect(input.value).toBe('Dynamics & Power Apps')
    expect(input.maxLength).toBe(200)
    expect(new FormData(form).get('q')).toBe('Dynamics & Power Apps')
    expect(screen.getByRole('button', { name: 'Search' }).getAttribute('type')).toBe('submit')
  })

  it('waits for submission instead of navigating while the visitor types', () => {
    vi.useFakeTimers()
    const onSubmit = vi.fn()
    render(createElement(Search, { defaultQuery: 'Azure', onSubmit }))
    const input = screen.getByRole('searchbox') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Power BI' } })
    act(() => vi.advanceTimersByTime(1000))

    expect(input.value).toBe('Power BI')
    expect(navigation.push).not.toHaveBeenCalled()
    expect(navigation.replace).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.submit(screen.getByRole('search'))
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
