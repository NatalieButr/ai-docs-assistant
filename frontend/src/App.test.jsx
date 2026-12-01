import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { actAsync, renderAsync } from './test/render.js'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App.jsx'
import { mockFetch, VALID_DOC } from './test/mockFetch.js'

afterEach(() => vi.unstubAllGlobals())

async function setup() {
  mockFetch({
    'GET /health': () => ({ status: 'healthy', checks: { qdrant: true } }),
    'POST /search': () => ({ found: true, content: VALID_DOC, source: 'docs/get_users.md', score: 0.7 }),
    'GET /documents': () => [
      { name: 'get_tasks', title: 'GET /api/v1/tasks', size: 1 },
      { name: 'get_users', title: 'GET /api/v1/users', size: 1 },
    ],
    'GET /documents/get_tasks': () => ({ name: 'get_tasks', file_path: 'docs/get_tasks.md', content: VALID_DOC }),
    'GET /documents/get_users': () => ({ name: 'get_users', file_path: 'docs/get_users.md', content: VALID_DOC }),
  })
  await renderAsync(<App />)
  return userEvent.setup()
}

it('keeps unsaved edits across tabs and asks before discarding them', async () => {
  const user = await setup()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  expect(await screen.findByText('healthy')).toBeInTheDocument()

  await actAsync(() => user.click(screen.getByRole('tab', { name: 'Documents' })))
  const item = await screen.findByRole('button', { name: /GET \/api\/v1\/tasks/ })
  await actAsync(() => user.click(item))
  const editor = await screen.findByRole('textbox', { name: 'Markdown' })
  await user.type(editor, ' draft')

  // Search, then try to open another document from the result
  await user.click(screen.getByRole('tab', { name: 'Search' }))
  await user.type(screen.getByRole('textbox', { name: /looking for/ }), 'users')
  await user.click(screen.getByRole('button', { name: 'Search' }))
  await user.click(await screen.findByRole('button', { name: 'Edit document' }))

  expect(confirm).toHaveBeenCalledOnce()
  expect(screen.getByRole('tab', { name: 'Search' })).toHaveAttribute('aria-selected', 'true')

  await user.click(screen.getByRole('tab', { name: 'Documents' }))
  expect(screen.getByRole('textbox', { name: 'Markdown' })).toHaveValue(`${VALID_DOC} draft`)
})

it('refreshes the history after a search', async () => {
  const history = []
  mockFetch({
    'GET /health': () => ({ status: 'healthy', checks: {} }),
    'GET /history': () => [...history],
    'GET /documents': () => [],
    'POST /search': (body) => {
      history.unshift({
        id: 1,
        query: body.query,
        type: 'search',
        result: null,
        score: null,
        created_at: '2026-12-01T20:00:00Z',
      })
      return { found: false, content: null, message: 'Documentation not found.' }
    },
  })
  const user = userEvent.setup()
  await renderAsync(<App />)

  await actAsync(() => user.click(screen.getByRole('tab', { name: 'History' })))
  expect(await screen.findByText('No requests yet.')).toBeInTheDocument()

  await actAsync(() => user.click(screen.getByRole('tab', { name: 'Search' })))
  await user.type(screen.getByRole('textbox', { name: /looking for/ }), 'orders')
  await actAsync(() => user.click(screen.getByRole('button', { name: 'Search' })))
  expect(await screen.findByText('Documentation not found.')).toBeInTheDocument()

  await actAsync(() => user.click(screen.getByRole('tab', { name: 'History' })))
  const panel = screen.getByRole('tabpanel', { name: 'History' })
  expect(await within(panel).findByText('orders')).toBeInTheDocument()
})
