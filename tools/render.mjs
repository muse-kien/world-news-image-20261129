// Render a "World News" front page from a stories data file and screenshot it.
//
//   node tools/render.mjs --data data/stories-2026-11-29.json --out image.png
//
// The same script builds any day's edition: only the data file changes.
// Playwright is a build-time tool only; it is NOT part of the graded program
// (main.ts just copies the finished image.png into /output/entry.png).
//
// v2 layout: masthead with concept line, a ticker strip of the day's key
// figures, the six story cards, and an "IN BRIEF" strip of three short
// double-sourced briefs along the bottom.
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
  MARKETS: "#b45309",
  WEATHER: "#0369a1",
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

function briefCard(brief) {
  const color = CATEGORY_COLORS[brief.category] ?? "#334155";
  return `
    <article class="brief" style="border-top-color: ${color}">
      <span class="chip small" style="background: ${color}">${escapeHtml(brief.category)}</span>
      <h3>${escapeHtml(brief.headline)}</h3>
      <p>${escapeHtml(brief.text)}</p>
      <footer>${escapeHtml(brief.source)} &middot; also ${escapeHtml(brief.verifiedWith)}</footer>
    </article>`;
}

const itemCount = edition.stories.length + (edition.briefs?.length ?? 0);
const tickerHtml = (edition.ticker ?? [])
  .map((item) => `<span>${escapeHtml(item)}</span>`)
  .join('<span class="dot">&bull;</span>');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1024px; height: 1024px; overflow: hidden;
    font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif;
    background: #f7f5f0; color: #111827;
    display: flex; flex-direction: column;
  }
  header {
    background: #0b1e3a; color: #fff; padding: 12px 36px 10px;
    display: flex; justify-content: space-between; align-items: flex-end;
    border-bottom: 6px solid #c8a24a;
  }
  header h1 { font-size: 46px; line-height: 1; font-weight: 800; letter-spacing: 1px; }
  header .kicker { font-size: 14px; letter-spacing: 4px; color: #c8a24a; font-weight: 700; margin-bottom: 4px; }
  header .concept { font-size: 14px; color: #dbe4f2; margin-top: 6px; letter-spacing: 0.4px; }
  header .concept b { color: #c8a24a; font-weight: 700; }
  header .date { text-align: right; font-size: 20px; line-height: 1.35; font-weight: 700; white-space: nowrap; }
  header .date span { display: block; font-size: 14px; font-weight: 400; color: #b9c4d6; letter-spacing: 2px; }
  .ticker {
    background: #c8a24a; color: #0b1e3a;
    padding: 5px 36px; font-size: 12.5px; font-weight: 800; letter-spacing: 1.2px;
    display: flex; flex-wrap: wrap; justify-content: center; align-items: center;
    column-gap: 11px; row-gap: 0px; line-height: 1.45; text-transform: uppercase;
  }
  .ticker .dot { color: #7a5c14; font-weight: 400; }
  main {
    padding: 10px 28px 0;
    display: grid; grid-template-columns: 1fr 1fr; gap: 11px;
  }
  .card {
    background: #fff; border: 1px solid #ddd6c6; border-top: 5px solid #334155;
    padding: 11px 20px 9px; height: 186px;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .chip {
    align-self: flex-start; color: #fff; font-size: 12.5px; font-weight: 700;
    letter-spacing: 2px; padding: 3px 10px; border-radius: 3px;
  }
  .chip.small { font-size: 11.5px; padding: 3px 8px; letter-spacing: 1.6px; }
  .card h2 { font-size: 23px; line-height: 1.18; font-weight: 800; margin: 7px 0 5px; }
  .card p { font-size: 15.5px; line-height: 1.34; color: #374151; }
  .card footer { margin-top: auto; font-size: 14px; color: #6b7280; padding-top: 5px; }
  .briefs { padding: 10px 28px 0; }
  .briefs .label {
    display: flex; align-items: center; gap: 12px;
    font-size: 14px; font-weight: 800; letter-spacing: 3px; color: #0b1e3a;
    margin-bottom: 7px;
  }
  .briefs .label::after { content: ""; flex: 1; border-top: 2px solid #c8a24a; }
  .briefs .row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 13px; }
  .brief {
    background: #0b1e3a; color: #eef2f8; border-top: 4px solid #334155;
    padding: 10px 15px 8px; height: 170px;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .brief h3 { font-size: 16px; line-height: 1.2; font-weight: 800; margin: 6px 0 4px; }
  .brief p { font-size: 13px; line-height: 1.32; color: #c3cede; }
  .brief footer { margin-top: auto; font-size: 11.5px; color: #8fa1bd; padding-top: 4px; }
  .sources {
    font-size: 14px; color: #6b7280; line-height: 1.45;
    border-top: 1px solid #ddd6c6; margin: 9px 28px 0; padding-top: 7px;
  }
  .sources b { color: #374151; }
</style></head><body>
  <header>
    <div>
      <div class="kicker">THE WORLD IN ONE PAGE</div>
      <h1>${escapeHtml(edition.title.toUpperCase())}</h1>
      <div class="concept">The whole planet, one page &mdash; <b>every item double-sourced.</b></div>
    </div>
    <div class="date">${escapeHtml(edition.dateline)}<span>${itemCount} ITEMS &middot; ONE DAY</span></div>
  </header>
  <div class="ticker">${tickerHtml}</div>
  <main>
    ${edition.stories.map(storyCard).join("\n")}
  </main>
  <section class="briefs">
    <div class="label">IN BRIEF &mdash; AROUND THE WORLD</div>
    <div class="row">
      ${(edition.briefs ?? []).map(briefCard).join("\n")}
    </div>
  </section>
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

// Fail loudly if any card's content spills out of its box, so a clipped
// front page can never be rendered silently.
const spills = await page.evaluate(() => {
  const bad = [];
  for (const el of document.querySelectorAll(".card, .brief, .ticker, header")) {
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
      bad.push(`${el.className}: ${el.scrollHeight}x${el.scrollWidth} vs ${el.clientHeight}x${el.clientWidth}`);
    }
  }
  const body = document.body;
  if (body.scrollHeight > 1024) bad.push(`body height ${body.scrollHeight} > 1024`);
  return bad;
});
if (spills.length > 0) {
  console.error("layout overflow detected:\n" + spills.join("\n"));
  await browser.close();
  process.exit(1);
}

await page.screenshot({ path: outPath, type: "png" });
await browser.close();

const size = statSync(outPath).size;
console.log(`rendered ${outPath} (${size} bytes, limit 1048576)`);
if (size > 1024 * 1024) {
  console.error("image is over the 1 MiB limit");
  process.exit(1);
}
