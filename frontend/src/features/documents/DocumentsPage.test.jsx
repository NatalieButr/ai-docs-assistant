import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAsync } from '../../test/render.js'
import { afterEach, expect, it, vi } from 'vitest'
import { mockFetch, VALID_DOC } from '../../test/mockFetch.js'
import DocumentsPage from './DocumentsPage.jsx'

afterEach(() => vi.unstubAllGlobals())

const DOC = { name: 'get_tasks', file_path: 'docs/get_tasks.md', content: VALID_DOC }

async function setup(saveHandler) {
  const fetchMock = mockFetch({
    'GET /documents': () => [{ name: 'get_tasks', title: 'GET /api/v1/tasks', size: 120 }],
    'GET /documents/get_tasks': () => DOC,
    'PUT /documents/get_tasks': saveHandler,
  })
  const onDirtyChange = vi.fn()
  const onSelect = vi.fn()
  await renderAsync(<DocumentsPage selected="get_tasks" onSelect={onSelect} onDirtyChange={onDirtyChange} />)
  return { fetchMock, onDirtyChange, onSelect, user: userEvent.setup() }
}

it('lists documents and opens the selected one with a preview', async () => {
  const { onSelect, user } = await setup()
  expect(await screen.findByRole('textbox', { name: 'Markdown' })).toHaveValue(VALID_DOC)
  expect(screen.getByRole('region', { name: 'Preview' })).toHaveTextContent('Returns the tasks of the current user.')

  const item = screen.getByRole('button', { name: /GET \/api\/v1\/tasks/ })
  expect(item).toHaveAttribute('aria-current', 'true')
  await user.click(item)
  expect(onSelect).toHaveBeenCalledWith('get_tasks')
})

it('saves an edited document and reports success', async () => {
  const { fetchMock, onDirtyChange, user } = await setup((body) => ({ ...DOC, content: body.content }))
  const editor = await screen.findByRole('textbox', { name: 'Markdown' })
  const save = screen.getByRole('button', { name: 'Save' })
  expect(save).toBeDisabled()

  await user.type(editor, ' Edited.')
  expect(onDirtyChange).toHaveBeenLastCalledWith(true)
  expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument()

  await user.click(save)
  expect(await screen.findByRole('status')).toHaveTextContent('Saved and re-indexed')
  expect(onDirtyChange).toHaveBeenLastCalledWith(false)
  expect(save).toBeDisabled()
  const put = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT')
  expect(JSON.parse(put[1].body).content).toBe(`${VALID_DOC} Edited.`)
})

it('shows the format error from the API and keeps the draft', async () => {
  const { user } = await setup(() => [422, { detail: 'The document does not match the required format' }])
  const editor = await screen.findByRole('textbox', { name: 'Markdown' })
  await user.clear(editor)
  await user.type(editor, 'broken')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('does not match the required format')
  expect(editor).toHaveValue('broken')
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
})

it('reverts the draft to the saved content', async () => {
  const { onDirtyChange, user } = await setup()
  const editor = await screen.findByRole('textbox', { name: 'Markdown' })
  await user.type(editor, 'x')
  await user.click(screen.getByRole('button', { name: 'Revert' }))
  expect(editor).toHaveValue(VALID_DOC)
  expect(onDirtyChange).toHaveBeenLastCalledWith(false)
})
