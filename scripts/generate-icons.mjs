import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const cornerR = size * 0.22;

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x += 1) {
      const idx = rowStart + 1 + x * 4;

      // Rounded rect mask
      const rx = Math.max(0, Math.abs(x - cx) - (size / 2 - cornerR));
      const ry = Math.max(0, Math.abs(y - cy) - (size / 2 - cornerR));
      const cornerDist = Math.hypot(rx, ry);
      if (cornerDist > cornerR) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Warm Mediterranean gradient (#f97316 -> #e11d48)
      const t = (x + y) / (size * 2);
      let r = Math.round(249 + (225 - 249) * t);
      let g = Math.round(115 + (29 - 115) * t);
      let b = Math.round(22 + (72 - 22) * t);

      // Center dot + radio waves
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const normDist = dist / size;
      const angle = Math.abs(Math.atan2(dy, Math.abs(dx)));

      let whiteAlpha = 0;
      if (normDist <= 0.088) {
        whiteAlpha = 1;
      } else if (angle < 0.72) {
        const ring1 = Math.abs(normDist - 0.22);
        const ring2 = Math.abs(normDist - 0.33);
        const stroke = 0.026;
        if (ring1 < stroke) whiteAlpha = 0.88;
        else if (ring2 < stroke) whiteAlpha = 0.6;
      }

      if (whiteAlpha > 0) {
        r = Math.round(r * (1 - whiteAlpha) + 255 * whiteAlpha);
        g = Math.round(g * (1 - whiteAlpha) + 255 * whiteAlpha);
        b = Math.round(b * (1 - whiteAlpha) + 255 * whiteAlpha);
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180]
];

for (const [name, size] of targets) {
  fs.writeFileSync(path.join(outDir, name), renderIconPng(size));
}
