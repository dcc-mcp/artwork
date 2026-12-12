// The only editable geometry and color values live in marks/ and palette.json.
import assert from 'node:assert/strict';

export const roles = {
  server: { product: 'dcc-mcp-server', design: 'Mitre', source: 'marks/server.svg' },
  client: { product: 'dcc-mcp-cli', design: 'Return', source: 'marks/client.svg' },
};
export const avatarScale = 0.75;
const themes = ['light', 'dark', 'mono'];

export function readPalette(bytes) {
  const p = JSON.parse(bytes.toString('utf8'));
  assert.equal(p.space, 'sRGB', 'Expected an sRGB palette');
  assert.match(p.version, /^\d+\.\d+\.\d+(?:-rc\.\d+)?$/, 'Expected a stable or release-candidate artwork revision');
  for (const value of Object.values(p.colors)) assert.match(value, /^#[0-9a-f]{6}$/i);
  assert.ok(Object.hasOwn(p.colors, 'ground'), 'Missing ground color');
  for (const theme of themes) {
    for (const id of ['body', 'insert']) {
      assert.ok(Object.hasOwn(p.colors, p.themes[theme][id]), `Missing color for ${theme}.${id}`);
    }
  }
  assert.equal(p.themes.mono.body, p.themes.mono.insert, 'Mono must use a single ink');
  return p;
}

// Accept only the tiny static source vocabulary we actually render. Do not pass
// arbitrary SVG, CSS, URLs, or XML declarations/entities through to a renderer.
function attributes(text, allowed) {
  const attrs = Object.create(null);
  const attribute = /\s+([\w:-]+)\s*=\s*(["'])([^<>"']*)\2/y;
  let offset = 0;
  while (text.slice(offset).trim()) {
    attribute.lastIndex = offset;
    const m = attribute.exec(text);
    assert.ok(m, 'Malformed SVG attribute');
    assert.ok(allowed.includes(m[1]) && !Object.hasOwn(attrs, m[1]), `Unexpected SVG attribute: ${m[1]}`);
    attrs[m[1]] = m[3];
    offset = attribute.lastIndex;
  }
  return attrs;
}

export function readMark(role, bytes, palette) {
  const doc = bytes.toString('utf8').trim().replace(/^<\?xml\s+[^?]*\?>\s*/, '').replace(/<!--[\s\S]*?-->/g, '');
  const svg = /^\s*<svg\b([^<>]*)>([\s\S]*?)<\/svg>\s*$/.exec(doc);
  assert.ok(svg, `Invalid ${roles[role].source}`);
  const root = attributes(svg[1], ['xmlns', 'viewBox', 'width', 'height', 'preserveAspectRatio', 'role', 'aria-labelledby', 'aria-label']);
  assert.equal(root.xmlns, 'http://www.w3.org/2000/svg');
  assert.equal(root.viewBox?.trim().split(/[\s,]+/).join(' '), '0 0 96 96', 'Expected a 96-square master');
  for (const side of ['width', 'height']) assert.match(root[side] ?? '96', /^96(?:px)?$/);
  assert.equal(root.preserveAspectRatio ?? 'xMidYMid meet', 'xMidYMid meet');

  const paths = [];
  const remainder = svg[2].replace(/<(title|desc)\b[^<>]*>[^<>]*<\/\1>/g, '')
    .replace(/<path\b([^<>]*?)(?:\/\s*>|>\s*<\/path>)/g, (_, text) => {
      const { id, d, fill, 'fill-rule': rule } = attributes(text, ['id', 'd', 'fill', 'fill-rule']);
      assert.ok(id === 'body' || id === 'insert', 'Paths must have body and insert IDs');
      assert.equal(fill?.toLowerCase(), palette.colors[palette.themes.light[id]].toLowerCase(), `${role}/${id}: wrong light fill`);
      assert.match(d, /^\s*[Mm][MmZzLlHhVvCcSsQqTtAa0-9Ee.,+\-\s]*[Zz]\s*$/, `${role}/${id}: expected closed path data`);
      assert.ok(!rule || rule === 'nonzero' || rule === 'evenodd', 'Unknown fill rule');
      paths.push({ id, d, rule });
      return '';
    });
  assert.equal(remainder.trim(), '', `${role}: only title, desc and direct path elements are supported`);
  assert.deepEqual(paths.map(p => p.id).sort(), ['body', 'insert'], `${role}: expected exactly two paths`);
  const curved = paths.some(p => /[cqast]/i.test(p.d));
  assert.equal(curved, role === 'client', `${role}: expected ${roles[role].design} geometry`);
  return paths;
}

export function vectors(role, paths, p) {
  const label = role === 'server' ? 'DCC-MCP Server' : 'DCC-MCP Client';
  const paint = theme => paths.map(({ id, d, rule }) =>
    `  <path id="${id}" fill="${p.colors[p.themes[theme][id]]}"${rule ? ` fill-rule="${rule}"` : ''} d="${d}"/>`).join('\n');
  const svg = content => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" role="img" aria-labelledby="${role}-title">\n  <title id="${role}-title">${label}</title>\n${content}\n</svg>\n`);
  const files = {};
  for (const theme of themes) files[`mark-${theme}.svg`] = svg(paint(theme));
  const ground = p.colors.ground;
  files['app.svg'] = svg(`  <rect width="96" height="96" rx="20" fill="${ground}"/>\n${paint('dark')}`);
  const inset = 48 * (1 - avatarScale);
  files['avatar.svg'] = svg(`  <circle cx="48" cy="48" r="48" fill="${ground}"/>\n  <g transform="translate(${inset} ${inset}) scale(${avatarScale})">\n${paint('dark').replace(/^/gm, '  ')}\n  </g>`);
  return files;
}
