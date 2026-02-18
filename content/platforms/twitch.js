// content/platforms/twitch.js
// Twitch Clips blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const TWITCH_CONFIG = {
  name: "Twitch",
  storageKey: "platform_twitch",
  hosts: ["twitch.tv", "www.twitch.tv", "clips.twitch.tv", "m.twitch.tv"],
  urlPatterns: ["/*/clip/*", "/*/clips", "/directory/all/clips", "/directory/game/*/clips", "/directory/category/*/clips", "/following/clips"],
  selectors: {
    feedItems: [
      "[data-a-target='clips-card']",
      "[data-a-target='preview-card-image-link']",
      "[data-a-target='preview-card-channel-link']",
      "[data-a-target='preview-card-title']",
      ".clip-card",
      ".tw-card",
      "article[data-a-target]",
      "[data-a-target='clips-card-image']",
      "[data-a-target='preview-card-stat']",
      "[data-test-selector='clips-card-component']"
    ],
    videoPlayer: [
      "[data-a-target='player-overlay-click-handler']",
      "[data-a-target='video-player']",
      ".video-player",
      ".video-player__container",
      ".clips-player",
      ".clips-player-overlay",
      "[data-a-target='player-controls']",
      "[data-a-target='player-play-pause-button']",
      "[data-a-target='player-volume-slider']",
      "[data-a-target='player-fullscreen-button']",
      "[data-a-target='player-seek-slider']",
      ".clips-chat-replay",
      "video",
      "[data-test-selector='clip-player-overlay']"
    ],
    clipsSection: [
      "[data-a-target='clips-tab']",
      "[data-a-target='channel-clips-tab']",
      "a[href$='/clips']",
      "[data-a-target='clips-filter-dropdown']",
      "[data-a-target='clippable-area']",
      ".channel-clips",
      ".clips-manager",
      "[data-a-target='clips-manager-table']"
    ],
    navLinks: [
      "a[data-a-target='clips-channel-tab-link']",
      "a[href*='/clips']",
      "a[href*='/clip/']",
      "[data-a-target='top-nav-clips-link']",
      "a[href='/directory/all/clips']",
      "[data-a-target='following-clips-link']"
    ],
    recommendations: [
      "[data-a-target='clips-recommendation']",
      "[data-a-target='clips-recommendation-card']",
      ".clips-sidebar",
      ".clips-sidebar-item",
      ".recommended-clips",
      "[data-a-target='related-clips']",
      "[data-a-target='shelf-card']",
      ".clips-watch__suggestions"
    ],
    generic: [
      "[data-a-target='clips-card']",
      "[data-a-target='video-player']",
      "a[href*='/clip/']",
      "a[href*='/clips']",
      ".clips-player"
    ]
  },
  blockEntireSite: false
};