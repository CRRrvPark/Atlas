import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const dir = path.resolve(import.meta.dirname, "..", "src-tauri", "icons");
fs.mkdirSync(dir, { recursive: true });

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const tag = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([tag, data])));
  return Buffer.concat([length, tag, data, crc]);
}

function png(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const paper = [244, 239, 230];
  const sage = [62, 83, 71];
  const ink = [43, 38, 32];
  const inset = Math.round(size * 0.16);
  const radius = Math.round(size * 0.14);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const i = y * (size * 4 + 1) + 1 + x * 4;
      let [r, g, b] = paper;
      const inPlate =
        x >= inset &&
        x < size - inset &&
        y >= inset &&
        y < size - inset &&
        !(x < inset + radius && y < inset + radius && (x - inset - radius) ** 2 + (y - inset - radius) ** 2 > radius ** 2) &&
        !(x > size - inset - radius - 1 && y < inset + radius && (x - (size - inset - 1 - radius)) ** 2 + (y - inset - radius) ** 2 > radius ** 2) &&
        !(x < inset + radius && y > size - inset - radius - 1 && (x - inset - radius) ** 2 + (y - (size - inset - 1 - radius)) ** 2 > radius ** 2) &&
        !(
          x > size - inset - radius - 1 &&
          y > size - inset - radius - 1 &&
          (x - (size - inset - 1 - radius)) ** 2 + (y - (size - inset - 1 - radius)) ** 2 > radius ** 2
        );
      if (inPlate) {
        [r, g, b] = sage;
        const barTop = Math.round(size * 0.38);
        const barBot = Math.round(size * 0.46);
        const barLeft = Math.round(size * 0.32);
        const barRight = Math.round(size * 0.68);
        if (y >= barTop && y <= barBot && x >= barLeft && x <= barRight) {
          [r, g, b] = paper;
        }
        const stemTop = barBot;
        const stemBot = Math.round(size * 0.64);
        const stemLeft = Math.round(size * 0.47);
        const stemRight = Math.round(size * 0.53);
        if (y >= stemTop && y <= stemBot && x >= stemLeft && x <= stemRight) {
          [r, g, b] = paper;
        }
      } else if (x < 2 || y < 2 || x > size - 3 || y > size - 3) {
        [r, g, b] = ink;
      }
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function writeIco(file, image) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = 0;
  entry[1] = 0;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(image.length, 8);
  entry.writeUInt32LE(22, 12);
  fs.writeFileSync(file, Buffer.concat([header, entry, image]));
}

function writeIcns(file, images) {
  const parts = [Buffer.from("icns"), Buffer.alloc(4)];
  let total = 8;
  for (const [type, data] of images) {
    const block = Buffer.alloc(8);
    block.write(type, 0);
    block.writeUInt32BE(8 + data.length, 4);
    parts.push(block, data);
    total += 8 + data.length;
  }
  parts[1].writeUInt32BE(total);
  fs.writeFileSync(file, Buffer.concat(parts));
}

const p32 = png(32);
const p128 = png(128);
const p256 = png(256);
const p512 = png(512);

fs.writeFileSync(path.join(dir, "32x32.png"), p32);
fs.writeFileSync(path.join(dir, "128x128.png"), p128);
fs.writeFileSync(path.join(dir, "128x128@2x.png"), p256);
fs.writeFileSync(path.join(dir, "icon.png"), p512);
writeIco(path.join(dir, "icon.ico"), p256);
writeIcns(path.join(dir, "icon.icns"), [
  ["ic07", p128],
  ["ic08", p256],
  ["ic09", p512],
]);

console.log("Wrote Atlas desktop icons to", dir);
