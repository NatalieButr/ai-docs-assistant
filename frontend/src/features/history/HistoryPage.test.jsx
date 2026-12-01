import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { actAsync, renderAsync } from '../../test/render.js'
import { afterEach, expect, it, vi } from 'vitest'
import { mockFetch, VALID_DOC } from '../../test/mockFetch.js'
import HistoryPage from './HistoryPage.jsx'

afterEach(() => vi.unstubAllGlobals())

const ITEMS = [
  {
    id: 2,
    query: 'orders',
    type: 'generate',
    result: 'The document did not pass validation.',
    score: null,
    created_at: '2026-12-01T19:50:13+00:00',
  },
  { id: 1, query: 'tasks', type: 'search', result: VALID_DOC, score: 0.81, created_at: '2026-12-01T19:49:35+00:00' },
]

it('filters by type and expands a request to show its result', async () => {
  const fetchMock = mockFetch({
    'GET /history': (_, url) => {
      const type = new URL(url, 'http://localhost').searchParams.get('type')
      return type ? ITEMS.filter((item) => item.type === type) : ITEMS
    },
  })
  const user = userEvent.setup()
  await renderAsync(<HistoryPage />)

  const rows = await screen.findAllByRole('button', { expanded: false })
  expect(rows).toHaveLength(2)

  await user.click(rows[1])
  expect(rows[1]).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('list')).toHaveTextContent('Returns the tasks of the current user.')

  await actAsync(() => user.click(screen.getByRole('button', { name: 'Search', pressed: false })))
  const list = screen.getByRole('list')
  await vi.waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1))
  expect(fetchMock).toHaveBeenLastCalledWith('/history?limit=100&type=search', expect.anything())
})

it('shows an empty state', async () => {
  mockFetch({ 'GET /history': () => [] })
  await renderAsync(<HistoryPage />)
  expect(await screen.findByText('No requests yet.')).toBeInTheDocument()
})

it('shows a load error and retries', async () => {
  let calls = 0
  mockFetch({ 'GET /history': () => (++calls === 1 ? [503, { detail: 'History is unavailable' }] : []) })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const user = userEvent.setup()
  await renderAsync(<HistoryPage />)

  expect(await screen.findByRole('alert')).toHaveTextContent('History is unavailable')
  await actAsync(() => user.click(screen.getByRole('button', { name: 'Try again' })))
  expect(await screen.findByText('No requests yet.')).toBeInTheDocument()
})
