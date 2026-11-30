/* Generates the small, crawlable Minecraft version entry pages and updates the sitemap.
 * Run with: node scripts/generate-game-seo.js
 */
const fs = require("fs");
const path = require("path");
const { gamersgaming, getGameSeo } = require("../gamesinfo.js");

const root = path.resolve(__dirname, "..");
const site = "https://bagelcomics.com";
const minecraft = gamersgaming.Minecraft;
const seo = getGameSeo(minecraft);
const lastmod = "2026-11-20";
const escapeHtml = value => String(value).replace(/[&<>\"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const json = value => JSON.stringify(value).replace(/</g, "\\u003c");

function page(version) {
  const canonical = `${site}/games/minecraft/${version.slug}/`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "VideoGame", name: version.label, description: version.paragraph, url: canonical, image: `${site}/${minecraft.image}`, genre: seo.genre, applicationCategory: "Game", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
        { "@type": "ListItem", position: 2, name: seo.genre, item: `${site}/index.html?genre=adventure` },
        { "@type": "ListItem", position: 3, name: "Minecraft", item: `${site}/games/minecraft/index.html` },
        { "@type": "ListItem", position: 4, name: version.label, item: canonical }
      ] }
    ]
  };
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(version.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(version.metaDescription)}">
  <meta name="robots" content="index,follow"><link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website"><meta property="og:title" content="${escapeHtml(version.seoTitle)}"><meta property="og:description" content="${escapeHtml(version.metaDescription)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${site}/${minecraft.image}">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(version.seoTitle)}"><meta name="twitter:description" content="${escapeHtml(version.metaDescription)}"><meta name="twitter:image" content="${site}/${minecraft.image}">
  <script type="application/ld+json">${json(schema)}</script>
  <link rel="stylesheet" href="../../../css/main.css"><link rel="stylesheet" href="../../../css/game-seo.css"><link rel="stylesheet" href="../minecraft.css">
  <style>.version-page{max-width:1000px;margin:0 auto;padding:2rem 1rem}.version-player{max-width:960px;height:min(60vw,600px);margin:1.5rem 0;background:#000;border:3px solid var(--border);border-radius:14px;overflow:hidden}.version-placeholder{height:100%;display:grid;place-items:center;text-align:center;background:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.7)),url('../../../thumbnails/minecraft15.jpg') center/cover}.version-placeholder button{padding:.8rem 1.3rem;font:inherit;font-weight:700;cursor:pointer}.version-player iframe{width:100%;height:100%;border:0}</style>
</head><body class="game-seo-page"><main class="version-page">
  <nav class="game-breadcrumbs" aria-label="Breadcrumb"><a href="../../../index.html">Home</a><span aria-hidden="true">›</span><a href="../../../index.html?genre=adventure">Adventure</a><span aria-hidden="true">›</span><a href="../">Minecraft</a><span aria-hidden="true">›</span><span aria-current="page">${escapeHtml(version.label)}</span></nav>
  <h1>${escapeHtml(version.label)}</h1><p class="game-description">${escapeHtml(version.paragraph)}</p>
  <div class="version-player"><div class="version-placeholder" id="placeholder"><div><p>Ready to play ${escapeHtml(version.label)}?</p><button type="button" id="play">Play game</button></div></div></div>
  <section class="game-seo-content"><h2>About ${escapeHtml(version.label)}</h2><p>${escapeHtml(version.paragraph)}</p></section>
  <section class="game-seo-content"><h2>Other Minecraft versions</h2><ul>${seo.versions.filter(other => other.slug !== version.slug).map(other => `<li><a href="../${other.slug}/">${escapeHtml(other.label)}</a></li>`).join("")}</ul></section>
  <section class="game-seo-content"><h2>Related games</h2><ul><li><a href="../../megaman-x8/">Mega Man X8</a></li><li><a href="../../../JimmyBeanGame/">The Jimmy Bean Game</a></li><li><a href="../../../Phobia%200.2.1/">Phobia</a></li></ul></section>
</main><script>document.getElementById("play").addEventListener("click",function(){const frame=document.createElement("iframe");frame.title=${json(`${version.label} Eaglercraft game`)};frame.allow="autoplay; fullscreen; gamepad; clipboard-read; clipboard-write";frame.allowFullscreen=true;frame.src=${json(`../${version.client}`)};document.querySelector(".version-player").replaceChildren(frame);});</script></body></html>`;
}

for (const version of seo.versions) {
  const folder = path.join(root, "games", "minecraft", version.slug);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "index.html"), page(version));
}

const sitemapPath = path.join(root, "bagelcomics-com-sitemap.xml");
const sitemap = fs.readFileSync(sitemapPath, "utf8");
const versionEntries = seo.versions.map(version => `  <url>\n    <loc>${site}/games/minecraft/${version.slug}/</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>0.8</priority>\n  </url>`).join("\n");
const withoutVersions = sitemap.replace(/  <url>\s*<loc>https:\/\/bagelcomics\.com\/games\/minecraft\/[\s\S]*?<\/url>\s*/g, "");
fs.writeFileSync(sitemapPath, withoutVersions.replace("</urlset>", `${versionEntries}\n</urlset>`));
