type Mode = 'unicast' | 'fanout' | 'broadcast';

type Props = {
  mode: Mode;
  size?: number;
  className?: string;
};

/** Tiny topology glyphs — no emoji, pure SVG. */
export function TopoIcon({ mode, size = 48, className }: Props) {
  const stroke = 'currentColor';
  if (mode === 'unicast') {
    return (
      <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 48 48"
        aria-hidden
      >
        <circle cx="12" cy="24" r="5" fill={stroke} />
        <circle cx="36" cy="24" r="5" fill={stroke} opacity="0.85" />
        <path
          d="M17 24 H31"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (mode === 'fanout') {
    return (
      <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 48 48"
        aria-hidden
      >
        <circle cx="10" cy="24" r="5" fill={stroke} />
        <circle cx="38" cy="12" r="4" fill={stroke} opacity="0.9" />
        <circle cx="38" cy="24" r="4" fill={stroke} opacity="0.9" />
        <circle cx="38" cy="36" r="4" fill={stroke} opacity="0.9" />
        <path
          d="M15 24 L34 12 M15 24 L34 24 M15 24 L34 36"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden
    >
      <circle cx="24" cy="24" r="5" fill={stroke} />
      <circle cx="24" cy="8" r="3.5" fill={stroke} opacity="0.75" />
      <circle cx="38" cy="16" r="3.5" fill={stroke} opacity="0.75" />
      <circle cx="38" cy="32" r="3.5" fill={stroke} opacity="0.75" />
      <circle cx="24" cy="40" r="3.5" fill={stroke} opacity="0.75" />
      <circle cx="10" cy="32" r="3.5" fill={stroke} opacity="0.75" />
      <circle cx="10" cy="16" r="3.5" fill={stroke} opacity="0.75" />
      <path
        d="M24 19 V12 M30 21 L35 17 M30 27 L35 31 M24 29 V36 M18 27 L13 31 M18 21 L13 17"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export type { Mode as TopoMode };
