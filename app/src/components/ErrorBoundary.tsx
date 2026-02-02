import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-warm-50 px-8 text-center">
          <div className="w-16 h-16 rounded-full bg-pink/10 flex items-center justify-center mb-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2f4f4f"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-warm-900 mb-2">Something went wrong</h2>
          <p className="text-warm-500 text-sm mb-6">
            An unexpected error occurred. Please reload and try again.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-teal text-white rounded-xl font-semibold text-[15px] active:opacity-80 transition-opacity"
          >
            Reload
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
