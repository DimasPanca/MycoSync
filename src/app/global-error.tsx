'use client'

// Root error boundary — replaces the root layout when a global error occurs,
// so it must render its own <html> and <body>. No i18n provider here.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          background: '#f8faf8',
          color: '#1A5319',
          textAlign: 'center',
          padding: '1.5rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Something went wrong</h1>
          <p style={{ color: '#508D4E', marginBottom: '1.5rem', maxWidth: 420 }}>
            {error.message || 'A critical error occurred. Please try again.'}
          </p>
          <button
            onClick={reset}
            style={{
              background: '#508D4E',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              padding: '0.625rem 1.25rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
