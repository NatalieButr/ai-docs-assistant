import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderAsync } from '../../test/render.js'
import { afterEach, expect, it, vi } from 'vitest'
import { mockFetch, VALID_DOC } from '../../test/mockFetch.js'
import SearchPage from './SearchPage.jsx'

afterEach(() => vi.unstubAllGlobals())

it('shows the best match with its score and opens it for editing', async () => {
  mockFetch({
    'POST /search': () => ({ found: true, content: VALID_DOC, source: 'docs/get_tasks.md', score: 0.8123 }),
  })
  const onEdit = vi.fn()
  const user = userEvent.setup()
  await renderAsync(<SearchPage onEdit={onEdit} />)

  await user.type(screen.getByRole('textbox', { name: /looking for/ }), 'tasks of a user')
  await user.click(screen.getByRole('button', { name: 'Search' }))

  const result = await screen.findByRole('article', { name: 'Search result' })
  expect(result).toHaveTextContent('GET /api/v1/tasks')
  expect(result).toHaveTextContent('similarity 0.812')
  await user.click(screen.getByRole('button', { name: 'Edit document' }))
  expect(onEdit).toHaveBeenCalledWith('get_tasks')
})

it('explains when nothing is found and surfaces API errors', async () => {
  let call = 0
  mockFetch({
    'POST /search': () =>
      ++call === 1
        ? { found: false, content: null, message: 'Documentation not found.' }
        : [503, { detail: 'Search is temporarily unavailable' }],
  })
  const user = userEvent.setup()
  await renderAsync(<SearchPage onEdit={vi.fn()} />)
  const input = screen.getByRole('textbox', { name: /looking for/ })

  await user.type(input, 'unknown{Control>}{Enter}{/Control}')
  expect(await screen.findByRole('status')).toHaveTextContent('Documentation not found.')

  await user.click(screen.getByRole('button', { name: 'Search' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Search is temporarily unavailable')
})

it('does not submit an empty query', async () => {
  await renderAsync(<SearchPage onEdit={vi.fn()} />)
  expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
})
