// Dynamic Game Description Loader
// Loads game description data from gamersgaming object and updates page content

(function() {
  'use strict';

  // Wait for DOM to be ready
  document.addEventListener('DOMContentLoaded', function() {
    loadDynamicGameDescription();
  });

  /**
   * Loads game description from gamersgaming object and updates:
   * - Description paragraph
   * - Meta description tags (name="description", og:description, twitter:description)
   * - ld+json structured data
   */
  function loadDynamicGameDescription() {
    // Determine the current game key based on page URL
    const gameKey = getGameKeyFromUrl();

    if (!gameKey || !window.gamersgaming || !gamersgaming[gameKey]) {
      console.warn('Game description: No game data found for key:', gameKey);
      return;
    }

    const gameData = gamersgaming[gameKey];

    // Update description paragraph
    updateDescriptionElement(gameData.description);

    // Update meta description tags
    updateMetaTag('description', gameData.metaDescription || gameData.description);
    updateMetaTag('og:description', gameData.metaDescription || gameData.description);
    updateMetaTag('twitter:description', gameData.metaDescription || gameData.description);

    // Update ld+json
    updateLdJson(gameData);
  }

  /**
   * Extracts the game key from the current URL
   * Looks for patterns like /game-key/ or game-key/index.html
   */
  function getGameKeyFromUrl() {
    const path = window.location.pathname;
    const match = path.match(/\/([^/]+)\/index\.html$/);
    if (match && match[1]) {
      // Convert path segment to game key (e.g., "JimmyBeanGame" -> "jimmy")
      const segment = match[1];
      // Map common game paths to their keys
      const pathToKeyMap = {
        'JimmyBeanGame': 'jimmy',
        '2048': '2048'
      };
      return pathToKeyMap[segment] || segment.toLowerCase();
    }
    return null;
  }

  /**
   * Updates the description paragraph element
   */
  function updateDescriptionElement(description) {
    const el = document.getElementById('dynamic-game-description');
    if (el && description) {
      // Convert \n to <br> or <p> tags for proper HTML formatting
      const formattedDescription = description.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
      el.innerHTML = formattedDescription;
    }
  }

  /**
   * Updates a meta tag by name or property attribute
   */
  function updateMetaTag(nameOrProperty, content) {
    if (!content) return;

    // Try name attribute first
    let meta = document.querySelector('meta[name="' + nameOrProperty + '"]');
    if (meta) {
      meta.content = content;
      return;
    }

    // Try property attribute
    meta = document.querySelector('meta[property="' + nameOrProperty + '"]');
    if (meta) {
      meta.content = content;
    }
  }

  /**
   * Updates the ld+json structured data script tag
   */
  function updateLdJson(gameData) {
    const ldJsonSelector = 'script[type="application/ld+json"]';
    const scriptEl = document.querySelector(ldJsonSelector);
    if (!scriptEl || !gameData.description) return;

    try {
      const ldJson = JSON.parse(scriptEl.textContent);
      ldJson.description = gameData.description;
      if (gameData.name) {
        ldJson.name = gameData.name;
      }
      scriptEl.textContent = JSON.stringify(ldJson);
    } catch (e) {
      console.warn('Failed to update ld+json:', e);
    }
  }
})();
