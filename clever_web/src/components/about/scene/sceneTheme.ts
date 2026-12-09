import * as THREE from 'three'

export interface SceneThemePalette {
  isDark: boolean
  bg: THREE.Color
  primary: THREE.Color
  accent: THREE.Color
  gradA: THREE.Color
  gradB: THREE.Color
  text: THREE.Color
  surface: THREE.Color
  /** High-contrast line/wireframe color readable over current bg */
  wireColor: THREE.Color
  /** Luminous secondary/crown color */
  crownColor: THREE.Color
  /** Beam core color */
  beamColor: THREE.Color
  /** Pedestal base color */
  pedestalColor: THREE.Color
}

function parseCssColor(raw: string, fallback: string): THREE.Color {
  const value = raw.trim()
  if (!value) return new THREE.Color(fallback)

  // Three.js handles #hex, rgb(), hsl() directly; fall back via canvas 2D for rgba() or color-mix()
  try {
    if (value.startsWith('#') || /^rgb\(\s*\d/.test(value) || /^hsl\(\s*\d/.test(value)) {
      return new THREE.Color(value)
    }
  } catch {
    // continue to canvas parser
  }

  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d')
    if (ctx) {
      ctx.fillStyle = fallback
      ctx.fillStyle = value
      const resolved = ctx.fillStyle
      if (resolved.startsWith('#')) {
        return new THREE.Color(resolved)
      }
      const match = resolved.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      if (match) {
        return new THREE.Color(
          Number(match[1]) / 255,
          Number(match[2]) / 255,
          Number(match[3]) / 255,
        )
      }
    }
  }

  return new THREE.Color(fallback)
}

/**
 * Reads the currently active user theme & custom accent color from CSS custom properties
 * on document.documentElement so the 3D scene adapts seamlessly to any profile theme.
 */
export function readSceneThemePalette(): SceneThemePalette {
  if (typeof window === 'undefined') {
    const primary = new THREE.Color('#0284c7')
    const accent = new THREE.Color('#6366f1')
    return {
      isDark: false,
      bg: new THREE.Color('#f3f6fa'),
      primary,
      accent,
      gradA: primary.clone(),
      gradB: accent.clone(),
      text: new THREE.Color('#0d1b2a'),
      surface: new THREE.Color('#ffffff'),
      wireColor: primary.clone(),
      crownColor: accent.clone(),
      beamColor: primary.clone(),
      pedestalColor: new THREE.Color('#cbd5e1'),
    }
  }

  const root = document.documentElement
  const styles = window.getComputedStyle(root)

  const bg = parseCssColor(styles.getPropertyValue('--bg'), '#f3f6fa')
  const surface = parseCssColor(styles.getPropertyValue('--surface'), '#ffffff')
  const text = parseCssColor(styles.getPropertyValue('--text'), '#0d1b2a')
  const primary = parseCssColor(styles.getPropertyValue('--primary'), '#0284c7')
  const accent = parseCssColor(styles.getPropertyValue('--accent'), '#6366f1')
  const gradA = parseCssColor(styles.getPropertyValue('--grad-a'), `#${primary.getHexString()}`)
  const gradB = parseCssColor(styles.getPropertyValue('--grad-b'), `#${accent.getHexString()}`)

  const colorScheme = styles.getPropertyValue('color-scheme').trim().toLowerCase()
  // Perceived luminance check as fallback alongside color-scheme
  const bgLuma = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b
  const isDark = colorScheme === 'dark' || (colorScheme !== 'light' && bgLuma < 0.35)

  // Ensure crisp legibility on both light themes (e.g. Billete, Grafito, Lingote, Sakura)
  // and dark themes (e.g. Nocturno, Terminal, Aurora, Neón, Atardecer, Océano)
  const wireColor = isDark
    ? primary.clone().lerp(new THREE.Color('#ffffff'), 0.22)
    : primary.clone().lerp(text, 0.25)

  const crownColor = isDark
    ? accent.clone().lerp(gradB, 0.45)
    : accent.clone().lerp(primary, 0.35)

  const beamColor = isDark
    ? primary.clone().lerp(gradA, 0.5)
    : primary.clone().lerp(gradA, 0.35)

  const pedestalColor = isDark
    ? surface.clone().lerp(new THREE.Color('#1e293b'), 0.4)
    : bg.clone().lerp(text, 0.16)

  return {
    isDark,
    bg,
    primary,
    accent,
    gradA,
    gradB,
    text,
    surface,
    wireColor,
    crownColor,
    beamColor,
    pedestalColor,
  }
}
