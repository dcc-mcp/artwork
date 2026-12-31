// Unified visual token generator for studio/system.json ->
//   studio/ui/tokens.css
//   studio/ui/tokens.dtcg.json (DTCG 2025.10 interchange)
//   studio/ui/tokens.audit.json (WCAG 2.2 AA contrast & OKLab lightness audit)
// Zero runtime dependencies.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, oklabLightness, parseColor, round3, round4, toDtcgColor } from './color.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const STUDIO = join(ROOT, 'studio');

const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const declarations = pairs =>
  Object.entries(pairs)
    .map(([k, v]) => `  --dcc-${kebab(k)}: ${v};`)
    .join('\n');

const pxMap = (prefix, list) =>
  Object.fromEntries(list.map(n => [`${prefix}-${n}`, `${n}px`]));

/** Assert every entry in `theme` matches the corresponding `tokenProfiles.navy` baseline. */
export function assertBaselinePreserved(system) {
  const { theme, tokenProfiles } = system;
  if (!tokenProfiles || !tokenProfiles.navy || !tokenProfiles.matte) {
    throw new Error('studio/system.json must define tokenProfiles.navy and tokenProfiles.matte');
  }
  for (const mode of ['light', 'dark']) {
    for (const [k, v] of Object.entries(theme[mode])) {
      if (tokenProfiles.navy[mode][k] !== v) {
        throw new Error(`tokenProfiles.navy.${mode}.${k} drifted from legacy theme.${mode}.${k} (${v})`);
      }
    }
  }
}

/** Generate studio/ui/tokens.css preserving all legacy declarations and adding semantic profiles. */
export function buildTokensCss(system) {
  assertBaselinePreserved(system);
  const { layout, motion, theme, tokenProfiles, density, typography, iconography, breakpoints, elevation } = system;

  const dimensions = {
    ...pxMap('space', layout.space),
    ...pxMap('radius', layout.radius),
    ...pxMap('type', layout.type),
    ...Object.fromEntries(layout.type.map((n, i) => [`leading-${n}`, `${layout.lineHeight[i]}px`])),
    target: `${layout.target}px`,
    focusWidth: `${layout.focusWidth}px`,
    focusOffset: `${layout.focusOffset}px`,
  };
  const timing = reduced => ({
    press: `${reduced ? motion.reducedMs : motion.pressMs}ms`,
    enter: `${reduced ? motion.reducedMs : motion.enterMs}ms`,
    panelTime: `${reduced ? motion.reducedMs : motion.panelMs}ms`,
  });

  const extraDimensions = {};
  if (density?.spaceScale) {
    for (const n of density.spaceScale) {
      if (!layout.space.includes(n)) extraDimensions[`space-${n}`] = `${n}px`;
    }
  }
  if (density?.modes) {
    extraDimensions['control-compact'] = `${density.modes.compact.control}px`;
    extraDimensions['control-regular'] = `${density.modes.regular.control}px`;
    extraDimensions['control-touch'] = `${density.modes.touch.control}px`;
    extraDimensions['density-control'] = `${density.modes.regular.control}px`;
    extraDimensions['density-icon'] = `${density.modes.regular.icon}px`;
    extraDimensions['density-pad-x'] = `${density.modes.regular.paddingX}px`;
    extraDimensions['density-pad-y'] = `${density.modes.regular.paddingY}px`;
    extraDimensions['density-gap'] = `${density.modes.regular.gap}px`;
  }
  if (typography) {
    extraDimensions['font-sans'] = typography.sans;
    extraDimensions['font-mono'] = typography.mono;
    extraDimensions['font-display'] = typography.display;
    extraDimensions['weight-regular'] = String(typography.weights.regular);
    extraDimensions['weight-medium'] = String(typography.weights.medium);
    extraDimensions['weight-semibold'] = String(typography.weights.semibold);
    extraDimensions['tracking-body'] = typography.tracking.body;
    extraDimensions['tracking-display'] = typography.tracking.display;
  }
  if (iconography) {
    extraDimensions['icon-grid'] = `${iconography.masterGrid}px`;
    extraDimensions['icon-sm'] = `${iconography.sizes[0]}px`;
    extraDimensions['icon-md'] = `${iconography.sizes[1]}px`;
    extraDimensions['icon-lg'] = `${iconography.sizes[2]}px`;
    extraDimensions['icon-stroke-compact'] = `${iconography.stroke.compact}px`;
    extraDimensions['icon-stroke-master'] = `${iconography.stroke.master}px`;
    extraDimensions['icon-padding'] = `${iconography.internalPadding}px`;
  }
  if (breakpoints) {
    extraDimensions['breakpoint-narrow'] = `${breakpoints.narrow}px`;
    extraDimensions['breakpoint-compact'] = `${breakpoints.compact}px`;
    extraDimensions['breakpoint-wide'] = `${breakpoints.wide}px`;
  }

  // Keep legacy keys first in exact order, then append new semantic roles so existing
  // consumers and regex/substring checks stay stable.
  const semanticExtra = (profileTokens, legacyKeys) => {
    const out = {};
    for (const [k, v] of Object.entries(profileTokens)) {
      if (!legacyKeys.has(k)) out[k] = v;
    }
    return out;
  };
  const legacyLightKeys = new Set(Object.keys(theme.light));
  const legacyDarkKeys = new Set(Object.keys(theme.dark));

  const lightElevation = elevation?.light
    ? Object.fromEntries(Object.entries(elevation.light).map(([k, v]) => [`elevation-${k}`, v]))
    : {};
  const darkElevation = elevation?.dark
    ? Object.fromEntries(Object.entries(elevation.dark).map(([k, v]) => [`elevation-${k}`, v]))
    : {};

  const densityBlocks = density?.modes
    ? Object.entries(density.modes)
        .map(([name, m]) => `[data-dcc-density="${name}"] {\n${declarations({
          'density-control': `${m.control}px`,
          'density-icon': `${m.icon}px`,
          'density-pad-x': `${m.paddingX}px`,
          'density-pad-y': `${m.paddingY}px`,
          'density-gap': `${m.gap}px`,
        })}\n}`)
        .join('\n')
    : '';

  return [
    '/* Generated from studio/system.json */',
    ':root {',
    declarations({ ...dimensions, ...timing(false), ease: motion.ease }),
    declarations(extraDimensions),
    '}',
    ':root, [data-dcc-theme="light"] {',
    declarations(theme.light),
    declarations(semanticExtra(tokenProfiles.navy.light, legacyLightKeys)),
    declarations(lightElevation),
    '}',
    '[data-dcc-theme="dark"] {',
    declarations(theme.dark),
    declarations(semanticExtra(tokenProfiles.navy.dark, legacyDarkKeys)),
    declarations(darkElevation),
    '}',
    '[data-dcc-profile="matte"], [data-dcc-profile="matte"][data-dcc-theme="light"] {',
    declarations(tokenProfiles.matte.light),
    declarations(lightElevation),
    '}',
    '[data-dcc-profile="matte"][data-dcc-theme="dark"] {',
    declarations(tokenProfiles.matte.dark),
    declarations(darkElevation),
    '}',
    densityBlocks,
    '@media (prefers-reduced-motion: reduce) {',
    '  :root {',
    declarations(timing(true)),
    '  }',
    '}',
    '',
  ].join('\n');
}

/** Generate DTCG 2025.10 compatible design token export from studio/system.json. */
export function buildDtcgTokens(system) {
  assertBaselinePreserved(system);
  const { version, date, space, color, layout, motion, tokenProfiles, density, typography, iconography, breakpoints, elevation, roles } = system;

  const colorToken = (hex, desc) => {
    const token = { $type: 'color', $value: toDtcgColor(hex) };
    if (desc) token.$description = desc;
    return token;
  };
  const dimPx = n => ({ $type: 'dimension', $value: { value: n, unit: 'px' } });
  const durMs = n => ({ $type: 'duration', $value: { value: n, unit: 'ms' } });
  const shadowToken = raw => {
    const m = /^(-?\d+(?:\.\d+)?)(px)?\s+(-?\d+(?:\.\d+)?)(px)?\s+(-?\d+(?:\.\d+)?)(px)?(?:\s+(-?\d+(?:\.\d+)?)(px)?)?\s+(.+)$/.exec(raw.trim());
    if (!m) throw new Error(`Invalid CSS shadow value: ${raw}`);
    const dim = (num, unit) => ({ value: Number(num), unit: unit || 'px' });
    return {
      $type: 'shadow',
      $value: {
        offsetX: dim(m[1], m[2]),
        offsetY: dim(m[3], m[4]),
        blur: dim(m[5], m[6]),
        spread: m[7] !== undefined ? dim(m[7], m[8]) : { value: 0, unit: 'px' },
        color: toDtcgColor(m[9]),
      },
    };
  };

  const foundationColor = Object.fromEntries(
    Object.entries(color).map(([k, v]) => [k, colorToken(v)])
  );
  const spacing = Object.fromEntries(
    (density?.spaceScale ?? layout.space).map(n => [String(n), dimPx(n)])
  );
  const radius = Object.fromEntries(layout.radius.map(n => [String(n), dimPx(n)]));
  const typeSize = Object.fromEntries(layout.type.map(n => [String(n), dimPx(n)]));
  const lineHeight = Object.fromEntries(
    layout.type.map((n, i) => [String(n), dimPx(layout.lineHeight[i])])
  );

  const semanticProfiles = {};
  for (const [profileName, profile] of Object.entries(tokenProfiles)) {
    semanticProfiles[profileName] = {};
    for (const mode of ['light', 'dark']) {
      semanticProfiles[profileName][mode] = Object.fromEntries(
        Object.entries(profile[mode]).map(([k, v]) => [k, colorToken(v)])
      );
    }
  }

  const semantic = {
    action: { $type: 'color', $value: '{profiles.navy.light.action}', $description: 'Default light primary action alias.' },
    surface: { $type: 'color', $value: '{profiles.navy.light.canvas}', $description: 'Default light canvas surface alias.' },
    text: { $type: 'color', $value: '{profiles.navy.light.text}', $description: 'Default light primary text alias.' },
    focus: { $type: 'color', $value: '{profiles.navy.light.focus}', $description: 'Default light focus ring alias.' },
  };

  const typographyGroup = {};
  if (typography) {
    typographyGroup.family = {
      sans: { $type: 'fontFamily', $value: typography.sans.split(',').map(s => s.trim().replace(/^"|"$/g, '')) },
      mono: { $type: 'fontFamily', $value: typography.mono.split(',').map(s => s.trim().replace(/^"|"$/g, '')) },
      display: { $type: 'fontFamily', $value: typography.display.split(',').map(s => s.trim().replace(/^"|"$/g, '')) },
    };
    typographyGroup.weight = Object.fromEntries(
      Object.entries(typography.weights).map(([k, v]) => [k, { $type: 'fontWeight', $value: v }])
    );
    typographyGroup.role = Object.fromEntries(
      Object.entries(typography.roles).map(([k, r]) => {
        const lhIdx = layout.lineHeight.indexOf(r.lineHeight);
        const lineHeightToken = lhIdx !== -1
          ? { $type: 'dimension', $value: `{foundation.lineHeight.${layout.type[lhIdx]}}` }
          : dimPx(r.lineHeight);
        return [k, {
          size: { $type: 'dimension', $value: `{foundation.typeSize.${r.size}}` },
          lineHeight: lineHeightToken,
          weight: { $type: 'fontWeight', $value: r.weight },
        }];
      })
    );
  }

  // Parse cubic-bezier(x1,y1,x2,y2) into DTCG cubicBezier array.
  const bezierMatch = /cubic-bezier\(\s*([^)]+)\)/.exec(motion.ease);
  const bezier = bezierMatch ? bezierMatch[1].split(',').map(Number) : [0.23, 1, 0.32, 1];

  return {
    $schema: 'https://www.designtokens.org/tr/2025.10/format/',
    $description: 'DCC-MCP / DCC Buddy single-source visual token contract exported from studio/system.json.',
    $extensions: {
      'dcc.contract': {
        version,
        date,
        colorSpace: space,
        source: 'studio/system.json',
      },
    },
    foundation: {
      color: foundationColor,
      spacing,
      radius,
      typeSize,
      lineHeight,
      target: dimPx(layout.target),
      focusWidth: dimPx(layout.focusWidth),
      focusOffset: dimPx(layout.focusOffset),
      roles: Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, colorToken(v)])),
    },
    profiles: semanticProfiles,
    semantic,
    density: density ? {
      compact: {
        control: dimPx(density.modes.compact.control),
        minControl: dimPx(density.modes.compact.minControl),
        icon: dimPx(density.modes.compact.icon),
        paddingX: dimPx(density.modes.compact.paddingX),
        paddingY: dimPx(density.modes.compact.paddingY),
        gap: dimPx(density.modes.compact.gap),
      },
      regular: {
        control: dimPx(density.modes.regular.control),
        maxControl: dimPx(density.modes.regular.maxControl),
        icon: dimPx(density.modes.regular.icon),
        paddingX: dimPx(density.modes.regular.paddingX),
        paddingY: dimPx(density.modes.regular.paddingY),
        gap: dimPx(density.modes.regular.gap),
      },
      touch: {
        control: dimPx(density.modes.touch.control),
        icon: dimPx(density.modes.touch.icon),
        paddingX: dimPx(density.modes.touch.paddingX),
        paddingY: dimPx(density.modes.touch.paddingY),
        gap: dimPx(density.modes.touch.gap),
      },
    } : undefined,
    typography: typographyGroup,
    iconography: iconography ? {
      masterGrid: dimPx(iconography.masterGrid),
      sizes: Object.fromEntries(iconography.sizes.map(n => [String(n), dimPx(n)])),
      strokeCompact: dimPx(iconography.stroke.compact),
      strokeMaster: dimPx(iconography.stroke.master),
      internalPadding: dimPx(iconography.internalPadding),
    } : undefined,
    breakpoints: breakpoints ? Object.fromEntries(
      Object.entries(breakpoints).map(([k, v]) => [k, dimPx(v)])
    ) : undefined,
    elevation: elevation ? {
      light: Object.fromEntries(Object.entries(elevation.light).map(([k, v]) => [k, shadowToken(v)])),
      dark: Object.fromEntries(Object.entries(elevation.dark).map(([k, v]) => [k, shadowToken(v)])),
    } : undefined,
    motion: {
      press: durMs(motion.pressMs),
      enter: durMs(motion.enterMs),
      panel: durMs(motion.panelMs),
      reduced: durMs(motion.reducedMs),
      ease: { $type: 'cubicBezier', $value: bezier },
    },
  };
}

/** Required WCAG 2.2 AA contrast pairs per profile/theme. */
export const REQUIRED_PAIRS = [
  // Normal readable text: >= 4.5:1
  { fg: 'text', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'text' },
  { fg: 'secondary', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'text' },
  { fg: 'subtle', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'text' },
  { fg: 'success', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'status' },
  { fg: 'warning', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'status' },
  { fg: 'error', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'status' },
  { fg: 'info', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'status' },
  { fg: 'link', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 4.5, category: 'link' },
  { fg: 'onAction', bgs: ['accent', 'hover', 'pressed'], min: 4.5, category: 'actionLabel' },
  // Non-text UI essential boundaries and focus indicators: >= 3.0:1
  { fg: 'focus', bgs: ['canvas', 'panel', 'inset', 'elevated'], min: 3.0, category: 'focus' },
  { fg: 'controlBorder', bgs: ['canvas', 'panel', 'inset', 'elevated', 'overlay'], min: 3.0, category: 'controlBorder' },
];

const SURFACE_RAMPS = {
  matte: {
    dark: ['chrome', 'canvas', 'card', 'elevated'],
    light: ['canvas', 'chrome', 'inset'],
  },
  navy: {
    dark: ['chrome', 'canvas', 'panel', 'elevated', 'inset'],
    light: ['panel', 'canvas', 'inset'],
  },
};

/** Compute full WCAG 2.2 AA contrast & OKLab perceptual lightness audit. */
export function buildAudit(system) {
  assertBaselinePreserved(system);
  const profiles = {};
  let totalPairs = 0;
  let failedPairs = 0;

  for (const [profileName, profile] of Object.entries(system.tokenProfiles)) {
    profiles[profileName] = {};
    for (const mode of ['light', 'dark']) {
      const tokens = profile[mode];
      const checks = [];
      for (const spec of REQUIRED_PAIRS) {
        for (const bg of spec.bgs) {
          if (!tokens[spec.fg]) {
            throw new Error(`Missing required contrast token ${profileName}.${mode}.${spec.fg}`);
          }
          if (!tokens[bg]) {
            throw new Error(`Missing required contrast token ${profileName}.${mode}.${bg}`);
          }
          const rawRatio = contrastRatio(tokens[spec.fg], tokens[bg]);
          const pass = rawRatio >= spec.min;
          const ratio = round3(rawRatio);
          totalPairs++;
          if (!pass) failedPairs++;
          checks.push({
            fg: spec.fg,
            fgValue: tokens[spec.fg],
            bg,
            bgValue: tokens[bg],
            category: spec.category,
            min: spec.min,
            ratio,
            pass,
          });
        }
      }
      const rampKeys = SURFACE_RAMPS[profileName]?.[mode] ?? ['chrome', 'canvas', 'panel', 'elevated'];
      const surfaces = [];
      let prevL = null;
      for (const key of rampKeys) {
        if (!tokens[key]) continue;
        const L = round4(oklabLightness(tokens[key]));
        const deltaL = prevL === null ? null : round4(Math.abs(L - prevL));
        surfaces.push({ token: key, hex: tokens[key], oklabL: L, deltaL });
        prevL = L;
      }
      profiles[profileName][mode] = { surfaces, checks };
    }
  }

  const baselineCandidates = {};
  for (const [name, c] of Object.entries(system.contrastPolicy?.auditBaselineCandidates ?? {})) {
    baselineCandidates[name] = {
      surface: c.surface,
      legacy: c.legacy,
      legacyRatio: round3(contrastRatio(c.legacy, c.surface)),
      candidate: c.candidate,
      candidateRatio: round3(contrastRatio(c.candidate, c.surface)),
    };
  }

  return {
    standard: system.contrastPolicy?.standard ?? 'WCAG 2.2 AA',
    version: system.version,
    source: 'studio/system.json',
    scopeNote: system.contrastPolicy?.scopeNote ?? '',
    summary: {
      totalPairs,
      passedPairs: totalPairs - failedPairs,
      failedPairs,
    },
    baselineCandidates,
    profiles,
  };
}

/** Validate DTCG alias references and value shapes; returns array of error strings. */
export function validateDtcg(dtcg) {
  const errors = [];
  const resolvePath = ref => {
    const parts = ref.split('.');
    let node = dtcg;
    for (const part of parts) {
      if (node == null || typeof node !== 'object' || !(part in node)) return undefined;
      node = node[part];
    }
    return node;
  };

  const validUnits = new Set(['px', 'rem', 'em', 'ms', 's']);

  const walk = (node, path, seenRefs = new Set()) => {
    if (node == null || typeof node !== 'object') return;
    if ('$value' in node) {
      const val = node.$value;
      const type = node.$type;
      if (typeof val === 'string' && /^\{.+\}$/.test(val)) {
        const refKey = val.slice(1, -1);
        if (seenRefs.has(refKey)) {
          errors.push(`Cycle detected at ${path}: ${val}`);
          return;
        }
        const target = resolvePath(refKey);
        if (target === undefined) {
          errors.push(`Unresolved alias at ${path}: ${val}`);
          return;
        }
        walk(target, `${path}->${refKey}`, new Set([...seenRefs, refKey]));
        return;
      }
      if (type === 'color') {
        if (val && typeof val === 'object') {
          if (val.colorSpace !== 'srgb' || !Array.isArray(val.components) || val.components.length !== 3) {
            errors.push(`Invalid DTCG color object at ${path}`);
          } else {
            try {
              parseColor(val.hex);
            } catch (err) {
              errors.push(`Invalid hex at ${path}: ${err.message}`);
            }
          }
        } else {
          errors.push(`Expected DTCG color object at ${path}`);
        }
      } else if (type === 'dimension' || type === 'duration') {
        if (!val || typeof val !== 'object' || typeof val.value !== 'number' || !validUnits.has(val.unit)) {
          errors.push(`Invalid ${type} at ${path}: ${JSON.stringify(val)}`);
        }
      } else if (type === 'cubicBezier') {
        if (
          !Array.isArray(val) ||
          val.length !== 4 ||
          val.some(n => typeof n !== 'number' || !Number.isFinite(n)) ||
          val[0] < 0 || val[0] > 1 ||
          val[2] < 0 || val[2] > 1
        ) {
          errors.push(`Invalid cubicBezier at ${path}: ${JSON.stringify(val)}`);
        }
      } else if (type === 'shadow') {
        if (!val || typeof val !== 'object' || !val.offsetX || !val.offsetY || !val.blur || !val.spread || !val.color) {
          errors.push(`Invalid shadow at ${path}: ${JSON.stringify(val)}`);
        } else {
          for (const part of ['offsetX', 'offsetY', 'blur', 'spread']) {
            const d = val[part];
            if (!d || typeof d !== 'object' || typeof d.value !== 'number' || !validUnits.has(d.unit)) {
              errors.push(`Invalid shadow.${part} at ${path}: ${JSON.stringify(d)}`);
            }
          }
          if (!val.color || typeof val.color !== 'object' || val.color.colorSpace !== 'srgb' || !Array.isArray(val.color.components) || val.color.components.length !== 3) {
            errors.push(`Invalid shadow.color at ${path}`);
          } else {
            try {
              parseColor(val.color.hex);
            } catch (err) {
              errors.push(`Invalid shadow.color hex at ${path}: ${err.message}`);
            }
          }
        }
      }
      return;
    }
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('$')) continue;
      walk(v, path ? `${path}.${k}` : k, seenRefs);
    }
  };

  walk(dtcg, '');
  return errors;
}

function writeOut(relPath, content) {
  const dest = join(STUDIO, relPath);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content.replaceAll('\r\n', '\n'));
}

function runCli() {
  const check = process.argv.includes('--check');
  const system = JSON.parse(readFileSync(join(STUDIO, 'system.json'), 'utf8'));
  const css = buildTokensCss(system);
  const dtcg = buildDtcgTokens(system);
  const dtcgErrors = validateDtcg(dtcg);
  if (dtcgErrors.length) {
    throw new Error('DTCG validation failed:\n' + dtcgErrors.map(e => '  - ' + e).join('\n'));
  }
  const dtcgText = JSON.stringify(dtcg, null, 2) + '\n';
  const audit = buildAudit(system);
  const auditText = JSON.stringify(audit, null, 2) + '\n';

  if (audit.summary.failedPairs > 0) {
    const details = [];
    for (const [pName, p] of Object.entries(audit.profiles)) {
      for (const [mName, m] of Object.entries(p)) {
        for (const c of m.checks) {
          if (!c.pass) details.push(`${pName}.${mName}: ${c.fg} (${c.fgValue}) on ${c.bg} (${c.bgValue}) = ${c.ratio}:1 < ${c.min}:1`);
        }
      }
    }
    throw new Error('WCAG 2.2 AA contrast failures:\n' + details.map(d => '  - ' + d).join('\n'));
  }

  const outputs = [
    ['ui/tokens.css', css],
    ['ui/tokens.dtcg.json', dtcgText],
    ['ui/tokens.audit.json', auditText],
  ];

  if (check) {
    for (const [rel, expected] of outputs) {
      const actual = readFileSync(join(STUDIO, rel), 'utf8').replaceAll('\r\n', '\n');
      if (actual !== expected) {
        throw new Error(`Stale generated file: studio/${rel}`);
      }
    }
    console.log(`Verified ${outputs.length} token outputs (${audit.summary.passedPairs}/${audit.summary.totalPairs} WCAG 2.2 AA pairs pass).`);
  } else {
    for (const [rel, content] of outputs) writeOut(rel, content);
    console.log(`Generated ${outputs.length} token outputs (${audit.summary.passedPairs}/${audit.summary.totalPairs} WCAG 2.2 AA pairs pass).`);
  }
}

if (import.meta.main) {
  runCli();
}
