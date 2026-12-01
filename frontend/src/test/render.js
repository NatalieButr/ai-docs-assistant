import { act, render } from '@testing-library/react'

/**
 * Render inside an awaited act(), so components that suspend on use() resolve their promises.
 * React only retries a suspended render inside act when that act is awaited.
 */
export async function renderAsync(ui) {
  let result
  await act(async () => {
    result = render(ui)
  })
  return result
}

/**
 * Run an interaction inside an awaited act(). Needed when the interaction makes a component suspend
 * (a transition to new data read with use()), because React resumes that render only within an awaited act.
 */
export async function actAsync(interaction) {
  await act(async () => {
    await interaction()
  })
}
