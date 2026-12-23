// Minimal PNG reader for device screenshots. Supports non-interlaced 8-bit
// RGB/RGBA/gray/gray-alpha and indexed PNGs (the formats Android's
// Bitmap.compress(PNG) and common test fixtures produce).
import zlib from 'node:zlib';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
}

export function decodePng(buffer) {
    const input = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    if (!input.subarray(0, 8).equals(PNG_SIG)) throw new Error('不是 PNG 图像');
    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    let interlace = 0;
    let palette = null;
    let transparency = null;
    const idat = [];
    while (offset + 8 <= input.length) {
        const length = input.readUInt32BE(offset);
        const type = input.toString('ascii', offset + 4, offset + 8);
        const dataStart = offset + 8;
        const data = input.subarray(dataStart, dataStart + length);
        offset = dataStart + length + 4;
        if (type === 'IHDR') {
            width = data.readUInt32BE(0);
            height = data.readUInt32BE(4);
            bitDepth = data[8];
            colorType = data[9];
            interlace = data[12];
        } else if (type === 'PLTE') {
            palette = Buffer.from(data);
        } else if (type === 'tRNS') {
            transparency = Buffer.from(data);
        } else if (type === 'IDAT') {
            idat.push(data);
        } else if (type === 'IEND') {
            break;
        }
    }
    if (!width || !height) throw new Error('PNG 缺少 IHDR');
    if (bitDepth !== 8) throw new Error(`不支持的 PNG 位深: ${bitDepth}`);
    if (interlace !== 0) throw new Error('不支持隔行 PNG');
    const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 0 ? 1 : colorType === 3 ? 1 : 0;
    if (!channels) throw new Error(`不支持的 PNG 颜色类型: ${colorType}`);
    const raw = zlib.inflateSync(Buffer.concat(idat));
    const stride = width * channels;
    const expected = (stride + 1) * height;
    if (raw.length < expected) throw new Error('PNG 数据不完整');
    const pixels = Buffer.alloc(stride * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)];
        const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
        const out = pixels.subarray(y * stride, (y + 1) * stride);
        const prev = y > 0 ? pixels.subarray((y - 1) * stride, y * stride) : null;
        for (let x = 0; x < stride; x++) {
            const a = x >= channels ? out[x - channels] : 0;
            const b = prev ? prev[x] : 0;
            const c = prev && x >= channels ? prev[x - channels] : 0;
            let v = line[x];
            if (filter === 1) v = (v + a) & 0xff;
            else if (filter === 2) v = (v + b) & 0xff;
            else if (filter === 3) v = (v + ((a + b) >> 1)) & 0xff;
            else if (filter === 4) v = (v + paeth(a, b, c)) & 0xff;
            else if (filter !== 0) throw new Error(`不支持的 PNG 滤波器: ${filter}`);
            out[x] = v;
        }
    }
    const rgba = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        let r;
        let g;
        let b;
        let a = 255;
        if (colorType === 6) {
            r = pixels[i * 4];
            g = pixels[i * 4 + 1];
            b = pixels[i * 4 + 2];
            a = pixels[i * 4 + 3];
        } else if (colorType === 2) {
            r = pixels[i * 3];
            g = pixels[i * 3 + 1];
            b = pixels[i * 3 + 2];
        } else if (colorType === 0) {
            r = g = b = pixels[i];
        } else if (colorType === 4) {
            r = g = b = pixels[i * 2];
            a = pixels[i * 2 + 1];
        } else {
            const index = pixels[i];
            if (!palette || index * 3 + 2 >= palette.length) throw new Error('PNG 调色板不完整');
            r = palette[index * 3];
            g = palette[index * 3 + 1];
            b = palette[index * 3 + 2];
            if (transparency && index < transparency.length) a = transparency[index];
        }
        rgba[i * 4] = r;
        rgba[i * 4 + 1] = g;
        rgba[i * 4 + 2] = b;
        rgba[i * 4 + 3] = a;
    }
    return { width, height, data: rgba };
}