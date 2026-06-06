// Inline Apogee calendar mark + wordmark (no raster asset → crisp, themeable, zero next/image
// or external file). A calendar glyph with a luminous "apogee day" (gold→coral) for events.
// Shared across every route group, so swapping this SVG updates the logo site-wide.

export function ApogeeMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Apogee calendar mark"
      className={className}
    >
      <defs>
        <linearGradient id="apg-mark-glow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC15E" />
          <stop offset="1" stopColor="#FF6B6B" />
        </linearGradient>
      </defs>
      {/* binder rings */}
      <line
        x1="11"
        y1="3"
        x2="11"
        y2="8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="21"
        y1="3"
        x2="21"
        y2="8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* calendar body */}
      <rect x="5" y="6" width="22" height="21" rx="4" stroke="currentColor" strokeWidth="1.8" />
      {/* header divider */}
      <line x1="5" y1="13" x2="27" y2="13" stroke="currentColor" strokeWidth="1.8" />
      {/* the luminous apogee day */}
      <rect x="18.5" y="17" width="5.5" height="5.5" rx="1.6" fill="url(#apg-mark-glow)" />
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
