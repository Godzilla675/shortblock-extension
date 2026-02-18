// content/platforms/youtube.js
// YouTube Shorts blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const YOUTUBE_CONFIG = {
  name: "YouTube",
  storageKey: "platform_youtube",
  hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"],
  urlPatterns: ["/shorts", "/shorts/*"],
  selectors: {
    feedItems: [
      "ytd-rich-section-renderer",
      "ytd-rich-shelf-renderer[is-shorts]",
      "ytd-reel-shelf-renderer",
      "ytd-reel-item-renderer",
      "ytd-shorts-lockup-view-model",
      "ytd-shorts-lockup-view-model-v2",
      "ytd-rich-item-renderer:has(ytd-reel-item-renderer)",
      "ytd-rich-item-renderer:has(a#thumbnail[href^='/shorts/'])"
    ],
    shelves: [
      "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])",
      "ytd-rich-section-renderer:has(ytd-reel-shelf-renderer)",
      "ytd-reel-shelf-renderer",
      "ytd-rich-shelf-renderer[is-shorts]",
      "ytd-rich-section-renderer:has([is-shorts])",
      "ytd-rich-section-renderer:has(ytd-shorts-lockup-view-model)",
      "ytd-item-section-renderer:has(ytd-reel-shelf-renderer)",
      "ytd-shelf-renderer:has(ytd-reel-item-renderer)"
    ],
    navLinks: [
      "ytd-guide-entry-renderer a[href='/shorts']",
      "ytd-guide-entry-renderer:has(a[href='/shorts'])",
      "ytd-mini-guide-entry-renderer a[href='/shorts']",
      "ytd-mini-guide-entry-renderer:has(a[href='/shorts'])",
      "ytd-guide-section-renderer a[title='Shorts']",
      "a[title='Shorts']",
      "ytd-pivot-bar-item-renderer:has(a[href='/shorts'])",
      "ytm-pivot-bar-item-renderer:has(a[href='/shorts'])"
    ],
    playerPage: [
      "ytd-shorts",
      "ytd-reel-video-renderer",
      "#shorts-container",
      "#shorts-inner-container",
      "ytd-reel-video-renderer[is-active]",
      "ytd-shorts ytd-reel-video-renderer",
      "#shorts-player",
      "ytd-reel-player-overlay-renderer",
      "ytd-reel-player-header-renderer"
    ],
    searchResults: [
      "ytd-reel-shelf-renderer.style-scope.ytd-item-section-renderer",
      "ytd-video-renderer:has(a#thumbnail[href^='/shorts/'])",
      "ytd-video-renderer [overlay-style='SHORTS']",
      "ytd-search ytd-reel-shelf-renderer",
      "ytd-search ytd-shorts-lockup-view-model",
      "ytd-item-section-renderer:has(ytd-reel-shelf-renderer)"
    ],
    subscriptionFeed: [
      "ytd-rich-section-renderer:has(ytd-reel-shelf-renderer)",
      "ytd-browse[page-subtype='subscriptions'] ytd-reel-shelf-renderer",
      "ytd-browse[page-subtype='subscriptions'] ytd-rich-section-renderer:has([is-shorts])",
      "ytd-browse[page-subtype='subscriptions'] ytd-shorts-lockup-view-model"
    ],
    channelPage: [
      "yt-tab-shape[tab-title='Shorts']",
      "tp-yt-paper-tab:has([href*='/shorts'])",
      "ytd-channel-sub-menu-renderer a[href*='/shorts']",
      "ytd-c4-tabbed-header-renderer a[href*='/shorts']"
    ],
    watchNextSidebar: [
      "ytd-watch-next-secondary-results-renderer ytd-reel-shelf-renderer",
      "ytd-compact-video-renderer:has(a#thumbnail[href^='/shorts/'])",
      "ytd-watch-next-secondary-results-renderer ytd-shorts-lockup-view-model",
      "#related ytd-reel-shelf-renderer"
    ],
    mobileSpecific: [
      "ytm-reel-shelf-renderer",
      "ytm-reel-item-renderer",
      "ytm-shorts-lockup-view-model",
      "ytm-shorts-lockup-view-model-v2",
      "ytm-pivot-bar-item-renderer:has(a[href='/shorts'])",
      "ytm-reel-player-overlay-renderer",
      "ytm-shorts"
    ],
    generic: [
      "a[href*='/shorts/']",
      "[href*='/shorts/']",
      "[is-shorts]",
      "[overlay-style='SHORTS']"
    ]
  },
  blockEntireSite: false
};
