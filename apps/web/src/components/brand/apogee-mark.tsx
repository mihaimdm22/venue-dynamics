// Inline Apogee mark + wordmark (no raster asset → crisp, themeable, zero next/image
// or external file). The mark is an orbit rising to a luminous apogee point
// (gold→coral glow), per brand/brand-guidelines.md §7. Shared across every route group.

export function ApogeeMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Apogee mark"
      className={className}
    >
      <defs>
        <linearGradient id="apg-mark-glow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC15E" />
          <stop offset="1" stopColor="#FF6B6B" />
        </linearGradient>
      </defs>
      {/* orbit */}
      <ellipse
        cx="16"
        cy="18"
        rx="12"
        ry="7"
        transform="rotate(-28 16 18)"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity="0.6"
      />
      {/* the apogee point */}
      <circle cx="24" cy="8" r="4.5" fill="url(#apg-mark-glow)" />
    </svg>
  );
}

export function ApogeeWordmark({ brand, className }: { brand: string; className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <ApogeeMark size={26} />
      <span
        className="apg-display"
        style={{ fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.01em" }}
      >
        {brand}
      </span>
    </span>
  );
}
