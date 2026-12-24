import { Component, type ErrorInfo, type ReactNode } from 'react';
import Button from './Button';
import Card from './Card';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Keeps technical details out of the UI and offers simple recovery actions. */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Log only in the console for debugging; never show stack traces to learners.
    console.error('SpellStreak hit an unexpected problem:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleHome = () => {
    window.location.hash = '#/home';
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-section">
          <Card>
            <h1>Oops, something went wrong</h1>
            <p>
              SpellStreak hit a little bump. Your saved progress is still in this browser — try
              reloading to get back to your words.
            </p>
            <div className="row">
              <Button onClick={this.handleReload}>Reload SpellStreak</Button>
              <Button variant="outline" onClick={this.handleHome}>
                Go to Home
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
