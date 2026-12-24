'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '4rem 1rem', color: '#1f2937' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>We could not load Ruby&apos;s.pk</h1>
        <p style={{ margin: '1rem auto', maxWidth: '28rem', fontSize: '0.95rem', color: '#6b7280' }}>
          Please try again in a moment. If the issue persists, contact our team for assistance.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            backgroundColor: '#fb1b13',
            color: '#fff',
            border: 0,
            borderRadius: '0.5rem',
            padding: '0.7rem 1.4rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
