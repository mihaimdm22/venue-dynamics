/**
 * Apogee — Tailwind color preset (Venew Dynamics)
 *
 *   // tailwind.config.js
 *   const apogee = require('./brand/color/tailwind-colors.cjs')
 *   module.exports = { presets: [apogee] }
 *
 * Raw ramps are available as `apogee-violet-500`, `apogee-gold-400`, etc.
 * Semantic, theme-aware utilities (`bg-bg`, `text-fg`, `border-border`,
 * `bg-brand`, `text-accent`) resolve to the CSS variables in
 * apogee-colors.css, so they follow light/dark automatically.
 */
module.exports = {
  theme: {
    extend: {
      colors: {
        'apogee-violet': {
          50: '#EFEDFE', 100: '#DCD8FC', 200: '#BDB4F9', 300: '#9C8FF4',
          400: '#7C6CF0', 500: '#5B4BE6', 600: '#4C3CD0', 700: '#3D2FB0',
          800: '#2E2470', 900: '#211A52',
        },
        'apogee-gold': {
          50: '#FFF6E6', 100: '#FFE9C2', 200: '#FFD98F', 300: '#FFC95C',
          400: '#FFC15E', 500: '#F5A623', 600: '#D8860B', 700: '#A8650A',
        },
        'apogee-coral': {
          300: '#FFB1A6', 400: '#FF8A5E', 500: '#FF6B6B', 600: '#E5484D', 700: '#B42318',
        },
        'apogee-slate': {
          50: '#F6F7FB', 100: '#EEF0F6', 200: '#D4D8E6', 300: '#AEB4CC',
          400: '#818AA8', 500: '#5A6488', 600: '#3D466F', 700: '#2B3358',
          800: '#1E2547', 850: '#161C3A', 900: '#11162E', 950: '#0B1020',
        },
        success: '#1FA971',
        warning: '#E8A33D',
        error: '#E5484D',
        // semantic, theme-aware (require apogee-colors.css)
        bg: 'var(--apg-bg)',
        surface: 'var(--apg-surface)',
        'surface-muted': 'var(--apg-surface-muted)',
        fg: 'var(--apg-fg)',
        'fg-muted': 'var(--apg-fg-muted)',
        border: 'var(--apg-border)',
        brand: 'var(--apg-brand)',
        'brand-strong': 'var(--apg-brand-strong)',
        accent: 'var(--apg-accent)',
        ring: 'var(--apg-ring)',
        'on-brand': 'var(--apg-on-brand)',
        'on-accent': 'var(--apg-on-accent)',
      },
      backgroundImage: {
        'apogee-glow': 'linear-gradient(135deg, #FFC15E 0%, #FF6B6B 100%)',
        'apogee-cosmos': 'linear-gradient(160deg, #0B1020 0%, #2E2470 60%, #4C3CD0 100%)',
        'apogee-aurora': 'linear-gradient(120deg, #5B4BE6 0%, #FF6B6B 55%, #FFC15E 100%)',
      },
    },
  },
}
