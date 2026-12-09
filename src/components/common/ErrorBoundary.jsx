import { Component } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (typeof this.props.onRetry === 'function') {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      const {
        title = 'Unable to load this section',
        message = 'A component or chunk failed to load. Check your connection and try again.',
      } = this.props;

      return (
        <section className="section-card" role="alert">
          <div className="section-card-body">
            <div className="upload-alert error">
              <div className="upload-alert-content">
                <AlertCircle size={18} className="upload-alert-icon" aria-hidden="true" />
                <div>
                  <div className="upload-alert-title">{title}</div>
                  <p className="upload-alert-message">{message}</p>
                </div>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={this.handleRetry}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
