// Static Studio fallbacks. A native theme wins over these values at the host boundary.
function rgb(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error('Expected an opaque sRGB value: ' + hex);
  return hex.slice(1).match(/../g).map(pair => parseInt(pair, 16));
}
function luminance(color) {
  const [r, g, b] = rgb(color).map(c => c / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
export function contrast(a, b) {
  const ratio = (luminance(a) + .05) / (luminance(b) + .05);
  return Math.max(ratio, 1 / ratio);
}
export function blend(a, b, t) {
  const to = rgb(b);
  return '#' + rgb(a).map((v, i) => Math.round(v * (1 - t) + to[i] * t).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function legible(seed, goal, surfaces, minimum) {
  for (let i = 0; i <= 100; i++) {
    const result = blend(seed, goal, i / 100);
    if (surfaces.every(surface => contrast(surface, result) >= minimum)) return result;
  }
  throw Error('No contrast solution for ' + surfaces.join(' '));
}
export function palette(seed, scheme) {
  const {canvas, panel, inset, accent} = seed;
  const surfaces = [canvas, panel, inset];
  const dark = scheme === 'dark';
  const ink = dark ? '#FFFFFF' : '#000000';
  const text = legible(blend(panel, ink, dark ? .92 : .86), ink, surfaces, 7);
  const muted = legible(blend(panel, ink, dark ? .66 : .59), ink, surfaces, 4.6);
  const focus = legible(accent, ink, surfaces, 3.2);
  const action = legible(accent, ink, surfaces, 3);
  const onAction = contrast(action, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#000000';
  const tone = c => legible(c, ink, surfaces, 4.6);
  return {canvas, panel, inset, text, muted, accent, action, onAction, focus,
    line: blend(panel, ink, dark ? .23 : .24), link: tone(accent),
    success: tone(dark ? '#81D5A3' : '#136A43'), warning: tone(dark ? '#F7BF74' : '#8C5005'),
    danger: tone(dark ? '#FE999C' : '#AE2538')};
}
