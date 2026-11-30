const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert/strict");

const root = path.resolve(__dirname, "..");
const assetVersionPattern = "(?:20260921-5|20260924-[1-3]|20261129)";

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if ([".git", "node_modules"].includes(entry.name) ||
        (directory === root && entry.name === "dist")) return [];
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

const failures = [];
const gamePages = walk(root).filter(file => {
  if (!file.endsWith(".html")) return false;
  return fs.readFileSync(file, "utf8").includes('<div class="game-window"');
});

for (const file of gamePages) {
  const html = fs.readFileSync(file, "utf8");
  const relative = path.relative(root, file);
  const count = pattern => (html.match(pattern) || []).length;
  const legacyGameAdSdkIndex = html.indexOf("imasdk.googleapis.com/js/sdkloader/ima3.js");
  const adsenseLoaderIndex = html.indexOf("js/site-ads.js");
  const adLayoutIndex = html.indexOf("js/ad-layout.js");
  const checks = {
    banner: count(/game-ad--banner/g),
    rectangle: count(/game-ad--rectangle(?!-(?:left|right))/g),
    leftRectangle: count(/game-ad--rectangle-left/g),
    rightRectangle: count(/game-ad--rectangle-right/g),
    mobileFooter: count(/game-ad--mobile-footer/g),
    legacySidebar: count(/<div class="ad-sidebar">/g),
    blockAdsUi: count(/id="toggle-ads"/g),
    blockAdsCode: count(/applyAdBlock|bagel_block_ads|localStorage\.getItem\(['"](?:adBlock|blockAds)/g),
    adLayoutScript: count(/js\/ad-layout\.js/g),
    versionedAdLayoutScript: count(new RegExp(`js/ad-layout\\.js\\?v=${assetVersionPattern}`, "g")),
    versionedMainCss: count(new RegExp(`css/main\\.css\\?v=${assetVersionPattern}`, "g")),
    adsenseUnits: count(/<ins class="adsbygoogle"/g),
    blockAdsenseUnits: count(/<ins class="adsbygoogle" style="display:block"/g),
    adsenseLoaders: count(/js\/site-ads\.js/g)
  };
  const safeLegacySdkOrder = legacyGameAdSdkIndex === -1 ||
    (adsenseLoaderIndex > legacyGameAdSdkIndex && adsenseLoaderIndex < adLayoutIndex);
  if (checks.banner !== 1 || checks.rectangle !== 6 || checks.leftRectangle !== 3 ||
      checks.rightRectangle !== 3 || checks.mobileFooter !== 1 ||
      checks.legacySidebar !== 0 || checks.blockAdsUi !== 0 || checks.blockAdsCode !== 0 ||
      checks.adLayoutScript !== 1 || checks.versionedAdLayoutScript !== 1 ||
      checks.versionedMainCss !== 1 || checks.adsenseUnits !== 8 ||
      checks.blockAdsenseUnits !== 8 || checks.adsenseLoaders !== 1 || !safeLegacySdkOrder) {
    failures.push(`${relative}: ${JSON.stringify(checks)}`);
  }
}

const globalBlockAds = walk(root)
  .filter(file => /\.(html|js)$/.test(file))
  .filter(file => !file.includes(`${path.sep}scripts${path.sep}`))
  .filter(file => /Block ads|applyAdBlock|bagel_block_ads/.test(fs.readFileSync(file, "utf8")))
  .map(file => path.relative(root, file));

if (globalBlockAds.length) failures.push(`Remaining block-ads feature references: ${globalBlockAds.join(", ")}`);

// Shared links must suppress ad requests before the rest of the page runs.
const loader = fs.readFileSync(path.join(root, "js/site-ads.js"), "utf8");
for (const [search, disabled] of [
  ["", false], ["?game=run", false], ["?no-ads", true],
  ["?no-ads=1", true], ["?game=run&no-ads", true], ["?=no-ads", true]
]) {
  const appended = [];
  const classes = [];
  const window = { location: { search } };
  vm.runInNewContext(loader, {
    window, URLSearchParams,
    document: {
      documentElement: { classList: { add: value => classes.push(value) } },
      createElement: tag => ({ tag }),
      head: { appendChild: element => appended.push(element) }
    }
  });
  assert.equal(window.NO_ADS, disabled, search);
  assert.equal(appended.filter(node => node.tag === "script").length, disabled ? 0 : 1, search);
  assert.equal(classes.includes("no-ads"), disabled, search);
}

for (const file of walk(root).filter(file => file.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  if (html.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js")) {
    failures.push(`Unconditional ad loader: ${path.relative(root, file)}`);
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`Verified ${gamePages.length} game pages and shared ?no-ads links; no block-ads button remains.`);
