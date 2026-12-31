// Standalone WCAG 2.2 AA contrast, DTCG 2025.10, and tokens.css contract checker.
// Exits non-zero on any contract violation.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAudit, buildDtcgTokens, buildTokensCss, validateDtcg, assertBaselinePreserved } from './build.mjs';

const STUDIO = fileURLToPath(new URL('../../studio/', import.meta.url));
const jsonMode = process.argv.includes('--json');

const system = JSON.parse(readFileSync(join(STUDIO, 'system.json'), 'utf8'));
assertBaselinePreserved(system);

const expectedCss = buildTokensCss(system);
const actualCss = readFileSync(join(STUDIO, 'ui/tokens.css'), 'utf8').replaceAll('\r\n', '\n');
const errors = [];
if (actualCss !== expectedCss) errors.push('studio/ui/tokens.css is out of date with studio/system.json');

const expectedDtcg = buildDtcgTokens(system);
errors.push(...validateDtcg(expectedDtcg));
const actualDtcg = readFileSync(join(STUDIO, 'ui/tokens.dtcg.json'), 'utf8').replaceAll('\r\n', '\n');
if (actualDtcg !== JSON.stringify(expectedDtcg, null, 2) + '\n') {
  errors.push('studio/ui/tokens.dtcg.json is out of date with studio/system.json');
}

const audit = buildAudit(system);
const actualAudit = readFileSync(join(STUDIO, 'ui/tokens.audit.json'), 'utf8').replaceAll('\r\n', '\n');
if (actualAudit !== JSON.stringify(audit, null, 2) + '\n') {
  errors.push('studio/ui/tokens.audit.json is out of date with studio/system.json');
}

for (const [profileName, profile] of Object.entries(audit.profiles)) {
  for (const [mode, data] of Object.entries(profile)) {
    for (const c of data.checks) {
      if (!c.pass) {
        errors.push(`WCAG 2.2 AA fail ${profileName}.${mode}: ${c.fg} (${c.fgValue}) on ${c.bg} (${c.bgValue}) = ${c.ratio}:1 < ${c.min}:1`);
      }
    }
  }
}

if (jsonMode) {
  console.log(JSON.stringify({ ok: errors.length === 0, summary: audit.summary, errors }, null, 2));
} else if (errors.length) {
  console.error('Token contract check FAILED:');
  for (const e of errors) console.error('  - ' + e);
} else {
  console.log(`Token contract OK: ${audit.summary.passedPairs}/${audit.summary.totalPairs} WCAG 2.2 AA pairs pass across navy/matte light/dark.`);
  for (const [pName, p] of Object.entries(audit.profiles)) {
    for (const [mode, data] of Object.entries(p)) {
      const ramp = data.surfaces.map(s => `${s.token}=${s.hex} (L=${s.oklabL}${s.deltaL === null ? '' : `, dL=${s.deltaL}`})`).join(' -> ');
      console.log(`  ${pName}.${mode}: ${ramp}`);
    }
  }
}

process.exitCode = errors.length === 0 ? 0 : 1;
