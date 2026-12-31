// Pure sRGB, WCAG 2.2 AA contrast, alpha compositing, and OKLab lightness utilities.
// Zero runtime dependencies.

const HEX_RE = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;
const RGBA_RE = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i;

/** Parse `#RRGGBB`, `#RRGGBBAA`, `rgb(...)`, or `rgba(...)` into normalized RGBA `[0..1]`. */
export function parseColor(input) {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected color string, got ${typeof input}`);
  }
  const s = input.trim();
  const hexMatch = HEX_RE.exec(s);
  if (hexMatch) {
    const rgb = hexMatch[1];
    const alphaHex = hexMatch[2];
    const r = parseInt(rgb.slice(0, 2), 16) / 255;
    const g = parseInt(rgb.slice(2, 4), 16) / 255;
    const b = parseInt(rgb.slice(4, 6), 16) / 255;
    const a = alphaHex ? parseInt(alphaHex, 16) / 255 : 1;
    return { r, g, b, a };
  }
  const rgbaMatch = RGBA_RE.exec(s);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]) / 255;
    const g = Number(rgbaMatch[2]) / 255;
    const b = Number(rgbaMatch[3]) / 255;
    const a = rgbaMatch[4] === undefined ? 1 : Number(rgbaMatch[4]);
    if ([r, g, b, a].some(v => Number.isNaN(v) || v < 0 || v > 1)) {
      throw new RangeError(`Color channel out of range: ${input}`);
    }
    return { r, g, b, a };
  }
  throw new Error(`Invalid sRGB color format: ${input}`);
}

/** Format normalized RGBA into uppercase `#RRGGBB`. */
export function toHex({ r, g, b }) {
  const ch = v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${ch(r)}${ch(g)}${ch(b)}`;
}

function compositeRgba(fg, bg) {
  const a = fg.a;
  if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

/** Alpha-composite foreground over an opaque background in sRGB. */
export function compositeOver(fgInput, bgInput) {
  const fg = parseColor(fgInput);
  const bg = parseColor(bgInput);
  return compositeRgba(fg, bg);
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminanceFromRgba(c) {
  return 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
}

/** WCAG 2.2 relative luminance for a color (optionally composited over background). */
export function relativeLuminance(colorInput, backgroundInput) {
  const c = backgroundInput ? compositeOver(colorInput, backgroundInput) : parseColor(colorInput);
  return luminanceFromRgba(c);
}

/**
 * WCAG 2.2 contrast ratio between foreground and background (1..21).
 * Transparent backgrounds are rejected unless an opaque backdrop is supplied.
 */
export function contrastRatio(fgInput, bgInput, backdropInput) {
  const fg = parseColor(fgInput);
  const bg = parseColor(bgInput);
  let resolvedBg = bg;
  if (bg.a < 1) {
    if (backdropInput === undefined) {
      throw new Error(`Background color must be opaque unless a backdrop is supplied: ${bgInput}`);
    }
    const backdrop = parseColor(backdropInput);
    if (backdrop.a < 1) {
      throw new Error(`Backdrop color must be opaque: ${backdropInput}`);
    }
    resolvedBg = compositeRgba(bg, backdrop);
  }
  const resolvedFg = fg.a < 1 ? compositeRgba(fg, resolvedBg) : fg;
  const bgLum = luminanceFromRgba(resolvedBg);
  const fgLum = luminanceFromRgba(resolvedFg);
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Round ratio to 3 decimal places for reproducible audit files. */
export function round3(n) {
  return Math.round(n * 1000) / 1000;
}

/** Round OKLab lightness to 4 decimal places. */
export function round4(n) {
  return Math.round(n * 10000) / 10000;
}

/**
 * Perceptual OKLab lightness L (0..1) using Bjorn Ottosson's canonical matrix.
 * Matches the numeric baseline in dcc-mcp/artwork#8.
 */
export function oklabLightness(colorInput) {
  const { r, g, b } = parseColor(colorInput);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
}

/** Convert a parsed color to DTCG 2025.10 sRGB color value object. */
export function toDtcgColor(colorInput) {
  const c = parseColor(colorInput);
  const value = {
    colorSpace: 'srgb',
    components: [round4(c.r), round4(c.g), round4(c.b)],
    hex: toHex(c),
  };
  if (c.a < 1) value.alpha = round4(c.a);
  return value;
}
