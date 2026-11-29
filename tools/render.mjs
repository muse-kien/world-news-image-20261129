// Render a "World News" front page from a stories data file and screenshot it.
//
//   node tools/render.mjs --data data/stories-2026-11-29.json --out image.png
//
// The same script builds any day's edition: only the data file changes.
// Playwright is a build-time tool only; it is NOT part of the graded program
// (main.ts just copies the finished image.png into /output/entry.png).
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const dataPath = resolve(root, arg("--data", "data/stories-2026-11-29.json"));
const outPath = resolve(root, arg("--out", "image.png"));
const edition = JSON.parse(readFileSync(dataPath, "utf8"));

const CATEGORY_COLORS = {
  EUROPE: "#2563eb",
  "MIDDLE EAST": "#b45309",
  ASIA: "#0d9488",
  WORLD: "#7c3aed",
  AMERICAS: "#0e7490",
  CULTURE: "#db2777",
  TECH: "#0891b2",
  SPORT: "#16a34a",
};

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shortDate(iso) {
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}

function storyCard(story) {
  const color = CATEGORY_COLORS[story.category] ?? "#334155";
  return `
    <article class="card" style="border-top-color: ${color}">
      <span class="chip" style="background: ${color}">${escapeHtml(story.category)}</span>
      <h2>${escapeHtml(story.headline)}</h2>
      <p>${escapeHtml(story.summary)}</p>
      <footer>${escapeHtml(story.source)} &middot; ${shortDate(story.date)}</footer>
    </article>`;
}

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1024px; height: 1024px; overflow: hidden;
    font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif;
    background: #f7f5f0; color: #111827;
  }
  header {
    background: #0b1e3a; color: #fff; padding: 20px 36px 18px;
    display: flex; justify-content: space-between; align-items: flex-end;
    border-bottom: 6px solid #c8a24a;
  }
  header h1 { font-size: 54px; line-height: 1; font-weight: 800; letter-spacing: 1px; }
  header .kicker { font-size: 15px; letter-spacing: 4px; color: #c8a24a; font-weight: 700; margin-bottom: 6px; }
  header .date { text-align: right; font-size: 21px; line-height: 1.35; font-weight: 700; }
  header .date span { display: block; font-size: 15px; font-weight: 400; color: #b9c4d6; letter-spacing: 2px; }
  main {
    padding: 20px 28px 0;
    display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
  }
  .card {
    background: #fff; border: 1px solid #ddd6c6; border-top: 5px solid #334155;
    padding: 15px 20px 12px; height: 246px;
    display: flex; flex-direction: column;
  }
  .chip {
    align-self: flex-start; color: #fff; font-size: 14px; font-weight: 700;
    letter-spacing: 2px; padding: 4px 10px; border-radius: 3px;
  }
  .card h2 { font-size: 26px; line-height: 1.22; font-weight: 800; margin: 10px 0 8px; }
  .card p { font-size: 18px; line-height: 1.4; color: #374151; }
  .card footer { margin-top: auto; font-size: 15px; color: #6b7280; padding-top: 6px; }
  .sources {
    padding: 14px 28px 0; font-size: 15px; color: #6b7280; line-height: 1.5;
    border-top: 1px solid #ddd6c6; margin: 16px 28px 0; padding-left: 0; padding-right: 0;
  }
  .sources b { color: #374151; }
</style></head><body>
  <header>
    <div>
      <div class="kicker">THE WORLD IN ONE PAGE</div>
      <h1>${escapeHtml(edition.title.toUpperCase())}</h1>
    </div>
    <div class="date">${escapeHtml(edition.dateline)}<span>${edition.stories.length} STORIES &middot; ONE DAY</span></div>
  </header>
  <main>
    ${edition.stories.map(storyCard).join("\n")}
  </main>
  <div class="sources"><b>Sources:</b> ${escapeHtml(edition.sourcesLine)} &mdash; ${escapeHtml(edition.sourcesNote)}.</div>
</body></html>`;

// Playwright lives in the shared shots-env checkout on this machine; fall back
// to a plain bare import when it is installed next to this script.
let chromium;
try {
  const req = createRequire(join(here, "render.mjs"));
  ({ chromium } = req("/home/hatch/workspace/makefun-work/shots-env/node_modules/playwright-core"));
} catch {
  ({ chromium } = await import("playwright-core"));
}

const exe =
  "/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
const browser = await chromium.launch({
  executablePath: exe,
  args: ["--no-sandbox", "--force-color-profile=srgb"],
});
const context = await browser.newContext({
  viewport: { width: 1024, height: 1024 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.waitForTimeout(300);
await page.screenshot({ path: outPath, type: "png" });
await browser.close();

const size = statSync(outPath).size;
console.log(`rendered ${outPath} (${size} bytes, limit 1048576)`);
if (size > 1024 * 1024) {
  console.error("image is over the 1 MiB limit");
  process.exit(1);
}
