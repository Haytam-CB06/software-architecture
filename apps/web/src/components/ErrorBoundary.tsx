import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Crash } from './Crash'

/** Catches a mistake in the code of a page, so the visitor sees a sentence and not an empty screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    return this.state.hasError ? <Crash onRetry={() => this.setState({ hasError: false })} /> : this.props.children
  }
}
