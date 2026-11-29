// World News Image — make.fun entry for news-image-20261129.
//
// The day's front page is rendered at build time from
// data/stories-2026-11-29.json by tools/render.mjs and committed as
// image.png (the brief's simplest program: it copies an image the
// repository holds). This program only carries that image into the
// grader's output directory, unchanged, as entry.png.
//
// The grader runs this with no network, on a read-only copy of the
// repository, so the image must already be in the tree — and it is.
// The copy is byte-for-byte, so two runs always write the same bytes.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_IMAGE_BYTES = 1024 * 1024;

function fail(message: string): never {
  console.error(`world-news-image: ${message}`);
  process.exit(1);
}

// The repository lives next to this file, wherever the grader mounts it;
// the output directory comes from the environment, defaulting to ./output
// so the program also runs by hand from a checkout.
const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "image.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "output");
const target = join(outDir, "entry.png");

if (!existsSync(source)) {
  fail("image.png is missing next to main.ts — run tools/render.mjs first");
}
const head = readFileSync(source).subarray(0, PNG_MAGIC.length);
if (!head.equals(PNG_MAGIC)) {
  fail("image.png is not a PNG file");
}
const bytes = statSync(source).size;
if (bytes > MAX_IMAGE_BYTES) {
  fail(`image.png is ${bytes} bytes, over the 1 MiB limit`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
console.log(`world-news-image: wrote ${target} (${bytes} bytes)`);
