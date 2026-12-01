import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { renderAsync } from '../test/render.js'
import { expect, it } from 'vitest'
import Tabs from './Tabs.jsx'

const TABS = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'three', label: 'Three' },
]

function Harness() {
  const [active, setActive] = useState('one')
  return <Tabs tabs={TABS} activeId={active} onChange={setActive} label="Sections" />
}

it('moves selection and focus with the arrow keys', async () => {
  const user = userEvent.setup()
  await renderAsync(<Harness />)
  await user.click(screen.getByRole('tab', { name: 'One' }))

  await user.keyboard('{ArrowRight}')
  expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus()

  await user.keyboard('{ArrowLeft}{ArrowLeft}')
  expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus()

  await user.keyboard('{Home}')
  expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true')
})

it('keeps only the selected tab in the tab order', async () => {
  await renderAsync(<Harness />)
  expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('tabindex', '0')
  expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('tabindex', '-1')
})
