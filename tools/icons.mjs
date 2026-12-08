// A single canonical PNG profile (RGBA8, unfiltered rows, no ancillary chunks)
// makes all seven Windows ICO images directly comparable to their PNG siblings.
import assert from 'node:assert/strict';
import { deflateSync, inflateSync } from 'node:zlib';
import { avatarScale } from './marks.mjs';

export const frames = [16, 24, 32, 48, 64, 128, 256];
export const appSizes = [...frames, 512, 1024];
export const avatarSize = 800;
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let crc = i;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4);
  return out;
}
function header(n) {
  const data = Buffer.alloc(13);
  data.writeUInt32BE(n, 0);
  data.writeUInt32BE(n, 4);
  data[8] = 8; // channel depth
  data[9] = 6; // RGBA
  return data;
}
export function encodePng(n, rgba) {
  const stride = n * 4;
  assert.equal(rgba.length, n * stride, `Renderer did not return ${n}-square RGBA`);
  const rows = Buffer.alloc(n * (1 + stride));
  for (let y = 0; y < n; y++) rgba.copy(rows, y * (1 + stride) + 1, y * stride, (y + 1) * stride);
  return Buffer.concat([signature, chunk('IHDR', header(n)), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function decodePng(png, n) {
  assert.ok(png.subarray(0, 8).equals(signature), 'Wrong PNG signature');
  let offset = 8;
  function take(type) {
    assert.ok(offset + 12 <= png.length, `Missing PNG ${type}`);
    const len = png.readUInt32BE(offset), end = offset + 8 + len;
    assert.ok(end + 4 <= png.length && png.toString('ascii', offset + 4, offset + 8) === type, `Invalid PNG ${type}`);
    assert.equal(png.readUInt32BE(end), crc32(png.subarray(offset + 4, end)), `Invalid ${type} CRC`);
    const data = png.subarray(offset + 8, end);
    offset = end + 4;
    return data;
  }
  assert.ok(take('IHDR').equals(header(n)), `Expected a ${n}-square RGBA8 PNG`);
  const stride = 1 + n * 4, length = n * stride;
  const rows = inflateSync(take('IDAT'), { maxOutputLength: length });
  assert.equal(rows.length, length, 'Truncated PNG image data');
  for (let y = 0; y < n; y++) assert.equal(rows[y * stride], 0, 'Unexpected PNG scanline filter');
  assert.ok(take('IEND').length === 0 && offset === png.length, 'Unexpected trailing PNG data');
  return (u, v) => {
    const start = Math.floor(v * n) * stride + 1 + Math.floor(u * n) * 4;
    return rows.subarray(start, start + 4);
  };
}

// Landmarks, not snapshots: distinguish the Mitre's square seat from the
// Return's open bowl even if both valid files (and their hashes) were swapped.
// Probes are normalized master coordinates and lie inside solid-color regions.
export function checkPng(png, size, role, avatar, palette) {
  const pixel = decodePng(png, size);
  const { colors, themes: { dark } } = palette;
  const checkColor = (u, v, hex, tolerance = 24) => {
    const actual = pixel(u, v), rgb = Buffer.from(hex.slice(1), 'hex');
    assert.ok(actual[3] >= 250 && rgb.every((c, i) => Math.abs(c - actual[i]) <= tolerance),
      `${role} ${size}px: expected ${hex} at (${u}, ${v}); got RGBA ${actual.toString('hex')}`);
  };
  const place = u => avatar ? 0.5 + (u - 0.5) * avatarScale : u;
  const body = colors[dark.body], insert = colors[dark.insert], ground = colors.ground;
  const probes = [
    [0.24, 0.43, body], [0.50, 0.80, insert], // shared upright and foot
    [0.79, 0.47, role === 'server' ? body : ground],
    [0.51, 0.53, role === 'server' ? insert : ground],
    [0.83, 0.66, role === 'client' ? insert : ground],
  ];
  for (const [u, v, color] of probes) checkColor(place(u), place(v), color);
  checkColor(0.5, 0.05, ground);
  assert.ok(pixel(0, 0)[3] <= 24, 'Tile corner should be transparent');
  if (avatar) assert.equal(pixel(0.1, 0.1)[3], 0, 'Avatar must respect the circular cutout');
  else assert.ok(pixel(0.125, 0.125)[3] >= 250, 'Rounded square should fill its shoulder');
}

// ICO has no timestamps. Each directory entry references one complete PNG
// (0 in a dimension byte means 256), tightly packed in ascending frame order.
export function makeIco(files) {
  const dir = Buffer.alloc(6 + 16 * frames.length);
  dir.writeUInt16LE(1, 2);
  dir.writeUInt16LE(frames.length, 4);
  const parts = [dir];
  let offset = dir.length;
  for (const [i, n] of frames.entries()) {
    const image = files[`app-${n}.png`], entry = 6 + i * 16;
    dir[entry] = dir[entry + 1] = n % 256;
    dir.writeUInt16LE(1, entry + 4);
    dir.writeUInt16LE(32, entry + 6);
    dir.writeUInt32LE(image.length, entry + 8);
    dir.writeUInt32LE(offset, entry + 12);
    parts.push(image);
    offset += image.length;
  }
  return Buffer.concat(parts);
}
export function checkIco(ico, files) {
  assert.equal(ico.readUInt32LE(0), 0x00010000, 'Invalid ICONDIR');
  assert.equal(ico.readUInt16LE(4), frames.length, 'Wrong ICO frame count');
  let offset = 6 + 16 * frames.length;
  for (const [i, n] of frames.entries()) {
    const entry = 6 + i * 16, png = files[`app-${n}.png`];
    assert.ok(ico[entry] === n % 256 && ico[entry + 1] === n % 256 && ico.readUInt16LE(entry + 2) === 0
      && ico.readUInt16LE(entry + 4) === 1 && ico.readUInt16LE(entry + 6) === 32, `Invalid ${n}px ICO entry`);
    assert.ok(ico.readUInt32LE(entry + 8) === png.length && ico.readUInt32LE(entry + 12) === offset,
      `Invalid ${n}px ICO frame extent`);
    assert.ok(ico.subarray(offset, offset + png.length).equals(png), `${n}px ICO payload differs from its role PNG`);
    offset += png.length;
  }
  assert.equal(offset, ico.length, 'Unexpected trailing ICO bytes');
}
