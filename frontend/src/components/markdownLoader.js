// react-markdown and its plugins are the largest part of the bundle. They load in their own chunk:
// on idle after the first paint, or earlier when a result needs them.
export const loadMarkdownRenderer = () => import('./MarkdownRenderer.jsx')

export function preloadMarkdownRenderer() {
  const load = () => void loadMarkdownRenderer()
  if ('requestIdleCallback' in window) window.requestIdleCallback(load)
  else setTimeout(load, 1)
}
