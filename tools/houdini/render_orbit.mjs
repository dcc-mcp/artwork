// Render the Houdini 22 Voxy Classic before/after 360-degree turntables from the real
// delivered geometry. The mesh snapshots come from export_orbit_mesh.py (baked cache at
// rest frame 1); this is an orthographic CPU rasterizer, no offline DCC render or synthetic
// stand-in. Frames are encoded to H.264 and decoded back per 30 degrees for the audit record.
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('./.work/', import.meta.url));
const meshDir = join(dir, 'mesh');
const reviewDir = fileURLToPath(new URL('../../studio/production/houdini/review/', import.meta.url));
const W = 640;
const H = 360;
const FPS = 12;
const FRAMES = 72; // 360 degrees at 5 degrees/frame, frame 0 = 0 degrees
const digest = b => createHash('sha256').update(b).digest('hex');

// Per triangle the file stores 18 floats as three interleaved vertices:
//   [x,y,z, r,g,b] x 3.  export_orbit_mesh.py writes pos then colour per vertex.
const POS = [0, 6, 12];
const COL = [3, 9, 15];

function load(name) {
  const buf = readFileSync(join(meshDir, name + '.mesh'));
  const count = buf.readUInt32LE(0);
  const floats = new Float32Array(buf.buffer, buf.byteOffset + 4, count * 18);
  let minY = Infinity, maxY = -Infinity, maxR = 0;
  for (let t = 0; t < count; t++) {
    const o = t * 18;
    for (const s of POS) {
      const x = floats[o + s], y = floats[o + s + 1], z = floats[o + s + 2];
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      maxR = Math.max(maxR, Math.hypot(x, z)); // worst-case horizontal extent over a full turn
    }
  }
  return { count, floats, minY, maxY, maxR };
}

// Rasterize one orthographic view: rotate the mesh around +Y and project with a z-buffer.
function frame(mesh, width, height, phi) {
  const { count, floats } = mesh;
  const depth = new Float32Array(width * height).fill(-1e30);
  const color = new Uint8Array(width * height * 3);
  // Background
  for (let i = 0; i < width * height; i++) {
    color[i * 3] = 26; color[i * 3 + 1] = 42; color[i * 3 + 2] = 58;
  }
  const cx = width / 2;
  const cy = height / 2;
  // Fit the whole turn (max horizontal radius and full vertical extent) with a margin.
  const margin = 0.86;
  const scale = Math.min(
    (width * margin) / (2 * mesh.maxR),
    (height * margin) / (mesh.maxY - mesh.minY),
  );
  const midY = (mesh.minY + mesh.maxY) / 2;
  const cos = Math.cos(phi), sin = Math.sin(phi);
  // Light direction (world, normalized) and a soft fill
  const lx = -0.42, ly = 0.68, lz = 0.60;

  for (let t = 0; t < count; t++) {
    const o = t * 18;
    // world -> rotated view: screen u from X/Z, vertical from Y, depth along view axis
    const ax = floats[o + POS[0]], ay = floats[o + POS[0] + 1], az = floats[o + POS[0] + 2];
    const bx = floats[o + POS[1]], by = floats[o + POS[1] + 1], bz = floats[o + POS[1] + 2];
    const cx3 = floats[o + POS[2]], cy3 = floats[o + POS[2] + 1], cz3 = floats[o + POS[2] + 2];
    const p = [
      [cx + scale * (ax * cos - az * sin), cy - scale * (ay - midY), ax * sin + az * cos],
      [cx + scale * (bx * cos - bz * sin), cy - scale * (by - midY), bx * sin + bz * cos],
      [cx + scale * (cx3 * cos - cz3 * sin), cy - scale * (cy3 - midY), cx3 * sin + cz3 * cos],
    ];
    const A = p[0], B = p[1], C = p[2];
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (Math.abs(area) < 1e-9) continue;
    // Face normal in view space from world edge cross product, rotated to view.
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx3 - ax, vy = cy3 - ay, vz = cz3 - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    // Rotate normal with the model so lighting stays consistent as it turns.
    const rnx = nx * cos - nz * sin, rny = ny, rnz = nx * sin + nz * cos;
    const diff = Math.abs(rnx * lx + rny * ly + rnz * lz);
    const light = 0.35 + 0.65 * diff;
    const base = [floats[o + COL[0]], floats[o + COL[0] + 1], floats[o + COL[0] + 2]];

    const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0])));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
    const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1])));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w0 = ((B[0] - A[0]) * (y + 0.5 - A[1]) - (B[1] - A[1]) * (x + 0.5 - A[0])) / area;
        const w1 = ((C[0] - B[0]) * (y + 0.5 - B[1]) - (C[1] - B[1]) * (x + 0.5 - B[0])) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w2 * A[2] + w0 * B[2] + w1 * C[2];
        const idx = y * width + x;
        if (z > depth[idx]) {
          depth[idx] = z;
          color[idx * 3] = Math.min(255, base[0] * 255 * light);
          color[idx * 3 + 1] = Math.min(255, base[1] * 255 * light);
          color[idx * 3 + 2] = Math.min(255, base[2] * 255 * light);
        }
      }
    }
  }
  return color;
}

async function encode(mesh, stage) {
  const mp4 = join(reviewDir, 'houdini22-' + stage + '.mp4');
  const encoder = spawn('ffmpeg', [
    '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
    '-s', W + 'x' + H, '-framerate', String(FPS), '-i', 'pipe:0', '-an',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', mp4,
  ], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
  const finished = once(encoder, 'close');
  for (let n = 0; n < FRAMES; n++) {
    if (!encoder.stdin.write(frame(mesh, W, H, 2 * Math.PI * n / FRAMES))) {
      await once(encoder.stdin, 'drain');
    }
  }
  encoder.stdin.end();
  if ((await finished)[0] !== 0) throw new Error('encode failed ' + stage);
  return mp4;
}

function probeAndSamples(mp4, stage) {
  const info = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-count_frames', '-show_entries',
    'stream=width,height,codec_name,nb_read_frames,duration,avg_frame_rate', '-of', 'json', mp4,
  ], { windowsHide: true })).streams[0];
  if (+info.nb_read_frames !== FRAMES || info.width !== W || info.height !== H || info.codec_name !== 'h264') {
    throw new Error('probe mismatch ' + stage + ' ' + JSON.stringify(info));
  }
  const bytesPer = W * H * 3;
  const step = FRAMES / 12;
  const raw = execFileSync('ffmpeg', [
    '-v', 'error', '-i', mp4,
    '-vf', 'select=not(mod(n\\,' + step + '))', '-fps_mode', 'passthrough',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { maxBuffer: bytesPer * 16, windowsHide: true });
  if (raw.length !== bytesPer * 12) throw new Error('decode mismatch ' + stage + ' ' + raw.length);
  const decoded = Array.from({ length: 12 }, (_, i) => ({
    degree: i * 30,
    frame: i * step,
    sha256: digest(raw.subarray(i * bytesPer, (i + 1) * bytesPer)),
  }));
  if (new Set(decoded.map(v => v.sha256)).size < 10) {
    throw new Error('repeated views ' + stage);
  }
  // Contact sheet: a 3x4 tile of the same 12 frames decoded straight from the encoded video.
  const sheet = join(reviewDir, 'houdini22-' + stage + '.png');
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', mp4,
    '-vf', 'select=not(mod(n\\,' + step + ')),scale=320:180,tile=3x4',
    '-frames:v', '1', '-update', '1', sheet,
  ], { windowsHide: true });
  return {
    stage,
    video: 'houdini22-' + stage + '.mp4',
    sha256: digest(readFileSync(mp4)),
    probe: {
      codec_name: info.codec_name, width: info.width, height: info.height,
      nb_read_frames: info.nb_read_frames, duration: info.duration,
      avg_frame_rate: info.avg_frame_rate,
    },
    contactSheet: 'houdini22-' + stage + '.png',
    contactSheetSha256: digest(readFileSync(sheet)),
    samples: decoded,
  };
}

const sourcePaths = [
  'tools/houdini/build_voxy_classic_houdini.py',
  'studio/production/houdini/models/voxy_classic_model.bgeo.sc',
];
const sourceHashes = {};
for (const rel of sourcePaths) {
  sourceHashes[rel] = digest(readFileSync(fileURLToPath(new URL('../../' + rel, import.meta.url))));
}

const captures = {};
for (const stage of ['before', 'after']) {
  captures[stage] = probeAndSamples(await encode(load(stage), stage), stage);
  console.log('ORBIT', stage, captures[stage].sha256);
}

writeFileSync(join(reviewDir, 'orbits.json'), JSON.stringify({
  version: 1,
  appearance: 'Voxy Classic KineFX + Vellum Cloth cape',
  camera: 'Orthographic, +Y up, the model rotates around its own Y axis',
  source: 'before = the shared authoritative model; after = the baked production scene at rest frame 1',
  files: sourceHashes,
  units: 'm',
  fps: FPS,
  frame0: '0 degrees',
  frames: FRAMES,
  degreesPerFrame: 360 / FRAMES,
  samples: '12 directions, every 30 degrees, decoded from the encoded H.264 video',
  groups: [{
    take: 'voxy-classic-houdini22',
    captures: [captures.before, captures.after],
  }],
}, null, 2) + '\n');
