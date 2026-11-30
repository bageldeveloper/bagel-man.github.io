(function configureSiteAds() {
  const params = new URLSearchParams(window.location.search);
  // Keep shared ad-free links independent of the visitor's saved preferences.
  window.NO_ADS = params.has("no-ads") || params.get("") === "no-ads";

  if (window.NO_ADS) {
    document.documentElement.classList.add("no-ads");
    const style = document.createElement("style");
    // Reuse the former disable-ads selectors and collapse the current ad rails.
    style.textContent = `
      html.no-ads .ad-sidebar,
      html.no-ads .game-ad,
      html.no-ads ins.adsbygoogle,
      html.no-ads .google-auto-placed,
      html.no-ads [id^="ad-"],
      html.no-ads [class*="ad-slot"] { display: none !important; }
      html.no-ads .main-content .game-window,
      html.no-ads .main-content .game-controls {
        width: 100%;
        max-width: min(50rem, var(--game-viewport-inline-limit));
      }
      @media (max-width: 767px) {
        html.no-ads body { padding-bottom: 0; }
        html.no-ads .main-content .game-area {
          height: auto;
          min-height: 0;
        }
      }
    `;
    document.head.appendChild(style);
    return;
  }

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4474724430572739";
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
})();
