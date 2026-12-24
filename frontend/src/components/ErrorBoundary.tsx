import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('VeriFlow boundary', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-md p-6">
        <h1 className="text-lg font-medium">This screen crashed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Reload the session. Camera tracks are stopped on unmount, so a refresh is safe.
        </p>
        <pre className="mt-4 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {this.state.error.message}
        </pre>
        <Button className="mt-4" onClick={() => this.setState({ error: null })}>
          Try the last screen again
        </Button>
      </div>
    )
  }
}
