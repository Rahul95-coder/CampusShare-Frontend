import React from 'react';

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-primary)',
    color: 'var(--text-primary)',
  },
  logoWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1.5rem',
  },
  glow: {
    position: 'absolute',
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    background: 'rgba(139, 92, 246, 0.25)',
    filter: 'blur(20px)',
    animation: 'pulse 2s ease-in-out infinite',
  },
  logoBadge: {
    position: 'relative',
    width: '72px',
    height: '72px',
    borderRadius: '20px',
    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2rem',
    boxShadow: '0 12px 32px rgba(139, 92, 246, 0.35)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    animation: 'float 3s ease-in-out infinite',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)',
    background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    marginBottom: '0.35rem',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: '600',
    letterSpacing: '0.15em',
    textTransform: 'uppercase',
    marginBottom: '2rem',
  },
  spinnerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    background: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderRadius: '999px',
    padding: '0.6rem 1.25rem',
    backdropFilter: 'blur(8px)',
  },
  spinner: {
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    border: '2px solid var(--bg-tertiary)',
    borderTopColor: 'var(--primary)',
    animation: 'spin 0.8s linear infinite',
    flexShrink: 0,
  },
  message: {
    fontSize: '0.82rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
};

const keyframes = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes pulse {
    0%, 100% { opacity: 0.4; transform: scale(1); }
    50% { opacity: 0.8; transform: scale(1.1); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-6px); }
  }
`;

export default function LoaderScreen({ message = 'Loading CampusShare...' }) {
  return (
    <div style={styles.overlay}>
      <style>{keyframes}</style>

      <div style={styles.logoWrapper}>
        <div style={styles.glow} />
        <div style={styles.logoBadge}>⚡</div>
      </div>

      <h2 style={styles.title}>CampusShare</h2>
      <p style={styles.subtitle}>Trust-Based Campus Rental Network</p>

      <div style={styles.spinnerRow}>
        <div style={styles.spinner} />
        <span style={styles.message}>{message}</span>
      </div>
    </div>
  );
}
