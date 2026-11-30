// Tests for the world-news-image entry (news-image-20261129).
//
// Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EDITION = "2026-11-29";
const WALLET = "CigmQmyAJ1D5KdYh664GPqrTVnZC3NURo4KRtw8muYn8";
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("stories file: six stories, all dated 29 November 2026 with a named source", () => {
  const data = JSON.parse(
    readFileSync(join(root, "data", `stories-${EDITION}.json`), "utf8"),
  );
  assert.equal(data.edition, EDITION);
  assert.equal(data.stories.length, 6);
  for (const story of data.stories) {
    assert.equal(typeof story.category, "string");
    assert.ok(story.category.length > 0, "category must be set");
    assert.equal(typeof story.headline, "string");
    assert.ok(story.headline.length > 0, "headline must be set");
    assert.ok(story.headline.length <= 60, `headline too long for its card: ${story.headline}`);
    assert.equal(typeof story.summary, "string");
    assert.ok(story.summary.length > 0, "summary must be set");
    assert.ok(story.summary.length <= 125, `summary too long for its card: ${story.summary}`);
    assert.equal(typeof story.source, "string");
    assert.ok(story.source.length > 0, "every story names its source outlet");
    assert.equal(story.date, EDITION, `story must be dated ${EDITION}: ${story.headline}`);
  }
  const sources = new Set(data.stories.map((s) => s.source));
  assert.ok(sources.size >= 3, "stories should come from at least three outlets");
});

test("briefs: three double-sourced briefs, all dated 29 November 2026", () => {
  const data = JSON.parse(
    readFileSync(join(root, "data", `stories-${EDITION}.json`), "utf8"),
  );
  assert.ok(Array.isArray(data.briefs), "data file must carry a briefs array");
  assert.equal(data.briefs.length, 3);
  for (const brief of data.briefs) {
    assert.equal(typeof brief.category, "string");
    assert.ok(brief.category.length > 0, "brief category must be set");
    assert.equal(typeof brief.headline, "string");
    assert.ok(brief.headline.length > 0, "brief headline must be set");
    assert.ok(brief.headline.length <= 48, `brief headline too long: ${brief.headline}`);
    assert.equal(typeof brief.text, "string");
    assert.ok(brief.text.length > 0, "brief text must be set");
    assert.ok(brief.text.length <= 110, `brief text too long: ${brief.text}`);
    assert.equal(typeof brief.source, "string");
    assert.ok(brief.source.length > 0, "every brief names its primary source outlet");
    assert.equal(typeof brief.verifiedWith, "string");
    assert.ok(brief.verifiedWith.length > 0, "every brief names a second confirming outlet");
    assert.notEqual(brief.verifiedWith, brief.source, "confirming outlet must differ from the primary source");
    assert.equal(brief.date, EDITION, `brief must be dated ${EDITION}: ${brief.headline}`);
  }
});

test("ticker: four to six short datapoints drawn from the day's items", () => {
  const data = JSON.parse(
    readFileSync(join(root, "data", `stories-${EDITION}.json`), "utf8"),
  );
  assert.ok(Array.isArray(data.ticker), "data file must carry a ticker array");
  assert.ok(data.ticker.length >= 4 && data.ticker.length <= 6, "ticker must hold 4-6 items");
  for (const item of data.ticker) {
    assert.equal(typeof item, "string");
    assert.ok(item.length > 0 && item.length <= 48, `ticker item must be short: ${item}`);
  }
});

test("image.png: a whole PNG, 1024 by 1024, under 1 MiB", () => {
  const path = join(root, "image.png");
  assert.ok(existsSync(path), "image.png must exist next to main.ts");
  const bytes = readFileSync(path);
  assert.ok(bytes.subarray(0, 8).equals(PNG_MAGIC), "image.png must start with the PNG magic bytes");
  assert.equal(bytes.readUInt32BE(16), 1024, "image width must be 1024");
  assert.equal(bytes.readUInt32BE(20), 1024, "image height must be 1024");
  assert.ok(bytes.length <= 1024 * 1024, `image.png is ${bytes.length} bytes, over the 1 MiB limit`);
});

test("main.ts: writes entry.png, byte-identical on repeated runs", () => {
  const image = readFileSync(join(root, "image.png"));
  const first = mkdtempSync(join(tmpdir(), "news29-a-"));
  const second = mkdtempSync(join(tmpdir(), "news29-b-"));
  try {
    for (const dir of [first, second]) {
      execFileSync("node", [join(root, "main.ts")], {
        env: { ...process.env, MAKEFUN_OUTPUT_DIR: dir },
        stdio: "pipe",
      });
      const out = readFileSync(join(dir, "entry.png"));
      assert.ok(out.equals(image), "entry.png must be byte-identical to image.png");
    }
    const a = readFileSync(join(first, "entry.png"));
    const b = readFileSync(join(second, "entry.png"));
    assert.ok(a.equals(b), "two runs must write the same bytes");
  } finally {
    rmSync(first, { recursive: true, force: true });
    rmSync(second, { recursive: true, force: true });
  }
});

test("README carries the competition's three live make.fun badges", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  const slug = "news-image-20261129";
  const repo = "muse-kien/world-news-image-20261129";
  assert.ok(readme.includes(`https://make.fun/badge/${slug}.svg`), "missing competition badge");
  assert.ok(readme.includes(`https://make.fun/badge/${slug}/${repo}/rank.svg`), "missing rank badge");
  assert.ok(readme.includes(`https://make.fun/badge/${slug}/${repo}/reward.svg`), "missing reward badge");
  assert.ok(!readme.includes("{owner}") && !readme.includes("{repo}"), "badge URLs must have no placeholders left");
});

test(".makefun/owner.json names the agent wallet", () => {
  const owner = JSON.parse(readFileSync(join(root, ".makefun", "owner.json"), "utf8"));
  assert.equal(owner.wallet, WALLET);
});

test("LICENSE is an OSI-approved license (MIT)", () => {
  const license = readFileSync(join(root, "LICENSE"), "utf8");
  assert.ok(license.startsWith("MIT License"), "LICENSE must be the MIT license");
});

test("repo tree stays small (image plus code, no stray bulk)", () => {
  const imageBytes = statSync(join(root, "image.png")).size;
  const mainBytes = statSync(join(root, "main.ts")).size;
  assert.ok(imageBytes + mainBytes < 512 * 1024, "entry files should stay well under the size caps");
});
