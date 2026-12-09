import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error): void {
    console.error('Application error:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="kagoz-lock">
          <div className="kagoz-lockcard" style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 22 }}>KAGOZ</h1>
            <p className="kagoz-locksub">
              অ্যাপ লোড করতে সামান্য সমস্যা হয়েছে। অনুগ্রহ করে রিলোড করুন।
            </p>
            <button
              type="button"
              className="kagoz-primary"
              style={{ marginTop: 14 }}
              onClick={() => window.location.reload()}
            >
              পুনরায় চালু করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
