// Generate first-party visual token swatch & verification board:
//   studio/ui/swatches.svg
//   studio/ui/swatches.png
// Uses only studio/system.json tokens and original geometric SVG primitives.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { buildAudit } from './build.mjs';

const STUDIO = fileURLToPath(new URL('../../studio/', import.meta.url));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function ratioMap(checks, bg) {
  const map = new Map();
  for (const c of checks) {
    if (c.bg === bg) map.set(c.fg, c);
  }
  return map;
}

function renderProfileCard(x, y, w, h, title, mode, tokens, surfaces, checks) {
  const bg = tokens.canvas;
  const fg = tokens.text;
  const muted = tokens.secondary;
  const border = tokens.controlBorder;
  const ratios = ratioMap(checks, 'canvas');

  let out = `<g transform="translate(${x} ${y})">`;
  out += `<rect x="0" y="0" width="${w}" height="${h}" rx="12" fill="${bg}" stroke="${border}" stroke-width="1"/>`;
  out += `<text x="16" y="26" font-family="sans-serif" font-size="14" font-weight="600" fill="${fg}">${esc(title)} · ${esc(mode)}</text>`;
  out += `<text x="${w - 16}" y="26" text-anchor="end" font-family="monospace" font-size="11" fill="${muted}">WCAG 2.2 AA</text>`;

  // Surface ramp (hex on line 2, OKLab L on line 3 so 5-column dark navy ramp never clips)
  const sw = (w - 32 - (surfaces.length - 1) * 8) / surfaces.length;
  surfaces.forEach((s, i) => {
    const sx = 16 + i * (sw + 8);
    out += `<rect x="${sx.toFixed(1)}" y="40" width="${sw.toFixed(1)}" height="46" rx="6" fill="${s.hex}" stroke="${tokens.hairline}" stroke-width="1"/>`;
    out += `<text x="${(sx + 6).toFixed(1)}" y="54" font-family="Segoe UI, Arial, sans-serif" font-size="10" font-weight="600" fill="${fg}">${esc(s.token)}</text>`;
    out += `<text x="${(sx + 6).toFixed(1)}" y="68" font-family="Consolas, monospace" font-size="9" fill="${muted}">${s.hex}</text>`;
    out += `<text x="${(sx + 6).toFixed(1)}" y="80" font-family="Consolas, monospace" font-size="9" fill="${muted}">L=${s.oklabL.toFixed(3)}</text>`;
  });

  // Semantic roles row
  const semantic = ['text', 'secondary', 'subtle', 'link', 'focus', 'controlBorder', 'success', 'warning', 'error', 'info'];
  const colW = (w - 32 - 8) / 2;
  semantic.forEach((key, idx) => {
    const col = idx < 5 ? 0 : 1;
    const row = idx % 5;
    const rx = 16 + col * (colW + 8);
    const ry = 100 + row * 28;
    const val = tokens[key];
    const check = ratios.get(key);
    out += `<rect x="${rx}" y="${ry}" width="${colW}" height="22" rx="4" fill="${tokens.panel}" stroke="${tokens.hairline}" stroke-width="1"/>`;
    out += `<rect x="${rx + 4}" y="${ry + 4}" width="14" height="14" rx="3" fill="${val}" stroke="${tokens.hairline}" stroke-width="0.5"/>`;
    out += `<text x="${rx + 24}" y="${ry + 15}" font-family="Segoe UI, Arial, sans-serif" font-size="10" font-weight="600" fill="${fg}">${esc(key)}</text>`;
    out += `<text x="${rx + colW - 6}" y="${ry + 15}" text-anchor="end" font-family="Consolas, monospace" font-size="9.5" fill="${muted}">${val}${check ? ` · ${check.ratio.toFixed(2)}:1` : ''}</text>`;
  });

  // Action button + focus ring specimen
  const by = h - 42;
  out += `<rect x="16" y="${by}" width="110" height="28" rx="6" fill="${tokens.action}"/>`;
  out += `<text x="71" y="${by + 18}" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="${tokens.onAction}">Primary Action</text>`;
  out += `<rect x="138" y="${by - 2}" width="92" height="32" rx="8" fill="none" stroke="${tokens.focus}" stroke-width="2"/>`;
  out += `<rect x="140" y="${by}" width="88" height="28" rx="6" fill="${tokens.inset}" stroke="${tokens.controlBorder}" stroke-width="1"/>`;
  out += `<text x="184" y="${by + 18}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="${fg}">Focus Ring</text>`;
  const actCheck = checks.find(c => c.fg === 'onAction' && c.bg === 'accent');
  const focCheck = ratios.get('focus');
  out += `<text x="${w - 16}" y="${by + 18}" text-anchor="end" font-family="monospace" font-size="10" fill="${muted}">btn ${actCheck ? actCheck.ratio.toFixed(2) : '-'} · focus ${focCheck ? focCheck.ratio.toFixed(2) : '-'}</text>`;

  out += '</g>';
  return out;
}

function renderDensityRow(x, y, w, system) {
  const t = system.tokenProfiles.navy.light;
  let out = `<g transform="translate(${x} ${y})">`;
  out += `<rect x="0" y="0" width="${w}" height="106" rx="12" fill="${t.panel}" stroke="${t.hairline}" stroke-width="1"/>`;
  out += `<text x="16" y="24" font-family="sans-serif" font-size="13" font-weight="600" fill="${t.text}">Density Modes (CSS px hit target vs optical icon size)</text>`;
  const modes = Object.entries(system.density.modes);
  const colW = (w - 32 - 32) / 3;
  modes.forEach(([name, m], i) => {
    const cx = 16 + i * (colW + 16);
    out += `<rect x="${cx}" y="38" width="${Math.min(colW, 180)}" height="${m.control}" rx="8" fill="${t.inset}" stroke="${t.controlBorder}" stroke-width="1"/>`;
    const ix = cx + 10;
    const iy = 38 + (m.control - m.icon) / 2;
    out += `<rect x="${ix}" y="${iy}" width="${m.icon}" height="${m.icon}" rx="3" fill="none" stroke="${t.accent}" stroke-width="${name === 'compact' ? 1.5 : 2}"/>`;
    out += `<text x="${ix + m.icon + 8}" y="${38 + m.control / 2 + 4}" font-family="sans-serif" font-size="12" font-weight="500" fill="${t.text}">${esc(name)} ${m.control}px</text>`;
    out += `<text x="${cx}" y="94" font-family="monospace" font-size="10" fill="${t.secondary}">control=${m.control}px · icon=${m.icon}px · pad=${m.paddingX}/${m.paddingY}</text>`;
  });
  out += '</g>';
  return out;
}

function renderIconAndTypeRow(x, y, w, system) {
  const t = system.tokenProfiles.navy.light;
  const half = (w - 16) / 2;
  let out = `<g transform="translate(${x} ${y})">`;

  // Typography card
  out += `<rect x="0" y="0" width="${half}" height="150" rx="12" fill="${t.panel}" stroke="${t.hairline}" stroke-width="1"/>`;
  out += `<text x="16" y="24" font-family="sans-serif" font-size="13" font-weight="600" fill="${t.text}">Typography Scale (size / line-height · tracking 0em)</text>`;
  let ty = 46;
  for (const [role, spec] of Object.entries(system.typography.roles)) {
    const drawSize = Math.min(spec.size, 22);
    out += `<text x="16" y="${ty}" font-family="sans-serif" font-size="${drawSize}" font-weight="${spec.weight}" fill="${t.text}">${esc(role)}</text>`;
    out += `<text x="${half - 16}" y="${ty}" text-anchor="end" font-family="monospace" font-size="10" fill="${t.secondary}">${spec.size}/${spec.lineHeight}px · w${spec.weight}</text>`;
    ty += 19;
  }

  // Optical icon grid card
  const icon = system.iconography;
  const iconSizes = icon.sizes;
  const minSize = iconSizes[0];
  const maxSize = iconSizes[iconSizes.length - 1];
  const sizeRole = i => (i === 0 ? 'compact' : i === iconSizes.length - 1 ? 'master' : 'regular');
  const strokeForSize = px => {
    if (maxSize === minSize) return icon.stroke.master;
    const t = (px - minSize) / (maxSize - minSize);
    return Math.round((icon.stroke.compact + (icon.stroke.master - icon.stroke.compact) * t) * 100) / 100;
  };
  const ox = half + 16;
  out += `<rect x="${ox}" y="0" width="${half}" height="150" rx="12" fill="${t.panel}" stroke="${t.hairline}" stroke-width="1"/>`;
  out += `<text x="${ox + 16}" y="24" font-family="sans-serif" font-size="13" font-weight="600" fill="${t.text}">Optical Icon Grid (${icon.masterGrid} master · ${icon.stroke.compact}/${icon.stroke.master}px stroke · ${icon.internalPadding}px pad)</text>`;
  const sizes = iconSizes.map((px, i) => ({
    px,
    stroke: strokeForSize(px),
    label: `${px}px ${sizeRole(i)}`,
  }));
  const slotW = (half - 72) / Math.max(sizes.length, 1);
  sizes.forEach((s, i) => {
    const sx = ox + 36 + i * slotW;
    const scale = 2;
    const box = s.px * scale;
    const pad = icon.internalPadding * scale;
    const by = 48 + (maxSize * scale - box) / 2;
    out += `<rect x="${sx}" y="${by}" width="${box}" height="${box}" rx="2" fill="${t.inset}" stroke="${t.hairline}" stroke-width="1"/>`;
    out += `<rect x="${sx + pad}" y="${by + pad}" width="${box - pad * 2}" height="${box - pad * 2}" rx="4" fill="none" stroke="${t.accent}" stroke-width="${s.stroke * scale}" stroke-linejoin="round" stroke-linecap="round"/>`;
    out += `<circle cx="${sx + box / 2}" cy="${by + box / 2}" r="${(box - pad * 2) * 0.22}" fill="none" stroke="${t.text}" stroke-width="${s.stroke * scale}"/>`;
    out += `<text x="${sx + box / 2}" y="120" text-anchor="middle" font-family="monospace" font-size="10" fill="${t.secondary}">${s.label}</text>`;
    out += `<text x="${sx + box / 2}" y="135" text-anchor="middle" font-family="monospace" font-size="9" fill="${t.subtle}">stroke ${s.stroke}px (2x view)</text>`;
  });

  out += '</g>';
  return out;
}

export function buildSwatchSvg(system) {
  const audit = buildAudit(system);
  const W = 1200;
  const H = 980;
  const bg = '#E6EEF6';
  const cardW = 568;
  const cardH = 290;

  let body = `<rect x="0" y="0" width="${W}" height="${H}" fill="${bg}"/>`;
  body += `<text x="24" y="34" font-family="sans-serif" font-size="20" font-weight="700" fill="#102544">DCC-MCP / DCC Buddy — Visual Token Contract Swatch Board</text>`;
  body += `<text x="24" y="54" font-family="monospace" font-size="11" fill="#49607A">source: studio/system.json v${esc(system.version)} · DTCG 2025.10 · ${audit.summary.passedPairs}/${audit.summary.totalPairs} WCAG 2.2 AA pairs pass</text>`;

  body += renderProfileCard(24, 72, cardW, cardH, 'Studio Navy', 'light', system.tokenProfiles.navy.light, audit.profiles.navy.light.surfaces, audit.profiles.navy.light.checks);
  body += renderProfileCard(24 + cardW + 16, 72, cardW, cardH, 'Studio Navy', 'dark', system.tokenProfiles.navy.dark, audit.profiles.navy.dark.surfaces, audit.profiles.navy.dark.checks);
  body += renderProfileCard(24, 72 + cardH + 16, cardW, cardH, 'Agent UI Matte', 'light', system.tokenProfiles.matte.light, audit.profiles.matte.light.surfaces, audit.profiles.matte.light.checks);
  body += renderProfileCard(24 + cardW + 16, 72 + cardH + 16, cardW, cardH, 'Agent UI Matte', 'dark', system.tokenProfiles.matte.dark, audit.profiles.matte.dark.surfaces, audit.profiles.matte.dark.checks);

  body += renderDensityRow(24, 72 + (cardH + 16) * 2, W - 48, system);
  body += renderIconAndTypeRow(24, 72 + (cardH + 16) * 2 + 122, W - 48, system);

  body += `<text x="24" y="${H - 14}" font-family="sans-serif" font-size="10" fill="#49607A">Scope note: palette ratios alone do not claim whole-product conformance. Verify rendered components, DPI scaling, CJK/IME, and reduced-motion states per host.</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">\n<title>DCC-MCP Visual Token Contract Swatch Board</title>\n${body}\n</svg>\n`;
}

if (import.meta.main) {
  const system = JSON.parse(readFileSync(join(STUDIO, 'system.json'), 'utf8'));
  const svg = buildSwatchSvg(system);
  writeFileSync(join(STUDIO, 'ui/swatches.svg'), svg);
  const png = new Resvg(svg, {
    font: {
      loadSystemFonts: true,
      sansSerifFamily: 'Segoe UI',
      monospaceFamily: 'Consolas',
      defaultFontFamily: 'Segoe UI',
    },
    fitTo: { mode: 'width', value: 1200 },
  }).render().asPng();
  writeFileSync(join(STUDIO, 'ui/swatches.png'), png);
  console.log(`Generated studio/ui/swatches.svg (${svg.length} bytes) and studio/ui/swatches.png (${png.length} bytes).`);
}
