'use client';

export default function Logo({ size = 28, showText = true, textSize = '1.05rem', textColor = 'var(--text-primary)' }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="#b85028" />
        <path
          d="M10 11.5H22M16 11.5V21.5"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="10" cy="20.5" r="2.2" fill="#ffffff" />
        <circle cx="22" cy="20.5" r="2.2" fill="#ffffff" />
      </svg>

      {showText && (
        <span style={{
          fontWeight: '700',
          fontSize: textSize,
          letterSpacing: '-0.025em',
          color: textColor,
          fontFamily: 'var(--font-sans)',
        }}>
          TeamSync
        </span>
      )}
    </div>
  );
}
