import fs from 'fs';
import zlib from 'zlib';

function createPng(width, height, drawFn) {
  // RGBA buffer
  const buffer = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      buffer[idx] = r;
      buffer[idx + 1] = g;
      buffer[idx + 2] = b;
      buffer[idx + 3] = a;
    }
  }

  // PNG filter byte per row (0 = None)
  const scanlines = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    scanlines[y * (width * 4 + 1)] = 0; // Filter None
    buffer.copy(scanlines, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines);

  // PNG header
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth: 8
  ihdr[9] = 6; // Color type: 6 (RGBA)
  ihdr[10] = 0; // Compression method: 0 (deflate)
  ihdr[11] = 0; // Filter method: 0
  ihdr[12] = 0; // Interlace method: 0

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const crc = crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc >>> 0, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// CRC32 implementation
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Draw Siinqee Bank Icon
function drawBankIcon(x, y, w, h) {
  const nx = x / w;
  const ny = y / h;
  const cx = 0.5, cy = 0.5;
  const dx = nx - cx, dy = ny - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background rounded squircle / gradient
  const bgR = 15, bgG = 23, bgB = 42; // #0f172a
  const goldR = 217, goldG = 119, goldB = 6; // #d97706
  const brightGoldR = 251, brightGoldG = 191, brightGoldB = 36; // #fbbf24

  // Outer border ring
  if (dist >= 0.42 && dist <= 0.46) {
    return [brightGoldR, brightGoldG, brightGoldB, 255];
  }

  // Pediment triangle (roof)
  const roofTopY = 0.22;
  const roofBaseY = 0.36;
  if (ny >= roofTopY && ny <= roofBaseY) {
    const halfWidthAtY = ((ny - roofTopY) / (roofBaseY - roofTopY)) * 0.34;
    if (Math.abs(dx) <= halfWidthAtY) {
      return [brightGoldR, brightGoldG, brightGoldB, 255];
    }
  }

  // Roof beam
  if (ny > 0.36 && ny <= 0.40 && Math.abs(dx) <= 0.35) {
    return [goldR, goldG, goldB, 255];
  }

  // Columns (4 columns)
  if (ny > 0.41 && ny <= 0.65) {
    const colXs = [-0.24, -0.08, 0.08, 0.24];
    for (const cX of colXs) {
      if (Math.abs(dx - cX) <= 0.04) {
        return [brightGoldR, brightGoldG, brightGoldB, 255];
      }
    }
    // Center vault safe dial behind/between middle columns
    const dialDist = Math.sqrt(dx * dx + (ny - 0.53) * (ny - 0.53));
    if (dialDist <= 0.07 && dialDist >= 0.045) {
      return [goldR, goldG, goldB, 255];
    }
    if (dialDist < 0.03) {
      return [brightGoldR, brightGoldG, brightGoldB, 255];
    }
  }

  // Base platform
  if (ny > 0.66 && ny <= 0.72 && Math.abs(dx) <= 0.36) {
    return [goldR, goldG, goldB, 255];
  }
  if (ny > 0.72 && ny <= 0.76 && Math.abs(dx) <= 0.40) {
    return [brightGoldR, brightGoldG, brightGoldB, 255];
  }

  // Base dark card background
  return [bgR, bgG, bgB, 255];
}

fs.mkdirSync('./public', { recursive: true });

const png192 = createPng(192, 192, drawBankIcon);
fs.writeFileSync('./public/pwa-192x192.png', png192);

const png512 = createPng(512, 512, drawBankIcon);
fs.writeFileSync('./public/pwa-512x512.png', png512);
fs.writeFileSync('./public/pwa-maskable-512x512.png', png512);

const pngApple = createPng(180, 180, drawBankIcon);
fs.writeFileSync('./public/apple-touch-icon.png', pngApple);

const png32 = createPng(32, 32, drawBankIcon);
fs.writeFileSync('./public/favicon.ico', png32);

console.log('✅ All PWA PNG icons generated successfully!');
