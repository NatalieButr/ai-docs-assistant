import { Component } from 'react'

/**
 * Catches errors thrown while rendering, including promises rejected inside use().
 * fallback receives { error, reset }. reset() calls onReset (for example, to invalidate the failed request)
 * and renders the children again. Changing resetKey also clears the error.
 */
export default class ErrorBoundary extends Component {
  state = { error: null, resetKey: this.props.resetKey }

  static getDerivedStateFromError(error) {
    return { error }
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey }
    return null
  }

  reset = () => {
    this.props.onReset?.()
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) return this.props.fallback({ error: this.state.error, reset: this.reset })
    return this.props.children
  }
}
