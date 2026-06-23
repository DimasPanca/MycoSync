import Link from 'next/link'

// Root not-found. The root layout is transparent (no html/body), so this page
// provides its own document shell.
export default function NotFound() {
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
          <p style={{ fontSize: '3.5rem', fontWeight: 800, margin: 0, lineHeight: 1 }}>404</p>
          <h1 style={{ fontSize: '1.25rem', margin: '0.75rem 0 0.5rem' }}>Page not found</h1>
          <p style={{ color: '#508D4E', marginBottom: '1.5rem' }}>
            The page you are looking for doesn&apos;t exist or has moved.
          </p>
          <Link
            href="/"
            style={{
              display: 'inline-block',
              background: '#508D4E',
              color: 'white',
              borderRadius: '0.5rem',
              padding: '0.625rem 1.25rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            Back to home
          </Link>
        </div>
      </body>
    </html>
  )
}
