// makefun-shiba-barista-1226 — entry validator / exporter
// Competition: u-anhtan7d123-shiba-barista-latte-art-sprint-ef81c17f
// Validates entry.jpg and copies it to the make.fun output directory.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.jpg");

if (!existsSync(source)) {
  console.error(JSON.stringify({ ok: false, error: "entry.jpg not found", source }));
  process.exit(1);
}

const size = statSync(source).size;
if (size <= 10_000) {
  console.error(JSON.stringify({ ok: false, error: "entry.jpg too small", size }));
  process.exit(1);
}

const bytes = readFileSync(source);
const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
if (!isJpeg) {
  console.error(JSON.stringify({ ok: false, error: "entry.jpg is not a JPEG" }));
  process.exit(1);
}

// Parse JPEG SOF0/SOF2 segment for pixel dimensions (no external deps).
function jpegDimensions(buf: Buffer): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) return null;
    const marker = buf[offset + 1];
    const length = buf.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

const dimensions = jpegDimensions(bytes);
if (!dimensions || dimensions.width !== 1024 || dimensions.height !== 1024) {
  console.error(
    JSON.stringify({ ok: false, error: "entry.jpg must be 1024x1024", dimensions }),
  );
  process.exit(1);
}

const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "output"));
mkdirSync(outDir, { recursive: true });
const destination = join(outDir, "entry.jpg");
copyFileSync(source, destination);

console.log(
  JSON.stringify({
    ok: true,
    entry: "makefun-shiba-barista-1226",
    slug: "u-anhtan7d123-shiba-barista-latte-art-sprint-ef81c17f",
    source,
    destination,
    bytes: size,
    width: dimensions.width,
    height: dimensions.height,
    format: "jpeg",
  }),
);
