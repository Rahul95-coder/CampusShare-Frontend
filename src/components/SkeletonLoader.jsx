import React from 'react';

const skeletonKeyframes = `
  @keyframes shimmer {
    0% { background-position: -400px 0; }
    100% { background-position: 400px 0; }
  }
`;

const shimmerStyle = {
  background: 'linear-gradient(90deg, var(--bg-tertiary) 25%, rgba(255,255,255,0.04) 50%, var(--bg-tertiary) 75%)',
  backgroundSize: '400px 100%',
  animation: 'shimmer 1.4s infinite linear',
  borderRadius: '6px',
};

export function SkeletonBlock({ width = '100%', height = 16, borderRadius = 6, style = {} }) {
  return (
    <>
      <style>{skeletonKeyframes}</style>
      <div style={{ ...shimmerStyle, width, height, borderRadius, ...style }} />
    </>
  );
}

export function SkeletonCard() {
  return (
    <>
      <style>{skeletonKeyframes}</style>
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--glass-border)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
      }}>
        {/* Image placeholder */}
        <div style={{ ...shimmerStyle, height: '160px', borderRadius: 0 }} />

        {/* Content */}
        <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <div style={{ ...shimmerStyle, height: '18px', width: '75%' }} />
          <div style={{ ...shimmerStyle, height: '13px', width: '50%' }} />
          <div style={{ ...shimmerStyle, height: '13px', width: '65%' }} />
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderTop: '1px solid var(--border-faint)', paddingTop: '0.75rem'
          }}>
            <div style={{ ...shimmerStyle, height: '18px', width: '40%' }} />
            <div style={{ ...shimmerStyle, height: '18px', width: '25%', borderRadius: '20px' }} />
          </div>
        </div>
      </div>
    </>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="items-grid">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
