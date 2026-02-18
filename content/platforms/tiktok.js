// content/platforms/tiktok.js
// TikTok blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const TIKTOK_CONFIG = {
  name: "TikTok",
  storageKey: "platform_tiktok",
  hosts: ["tiktok.com", "www.tiktok.com"],
  urlPatterns: ["/*"],
  selectors: {
    feedItems: [
      "[data-e2e='recommend-list-item-container']",
      "[data-e2e='following-list-item-container']",
      "[data-e2e='explore-item']",
      "[data-e2e='search-card-desc']",
      "[class*='DivItemContainerV2']",
      "[class*='DivItemContainer']",
      "[class*='DivVideoItemContainer']"
    ],
    videoPlayer: [
      "[data-e2e='browse-video']",
      "[data-e2e='video-player']",
      "[class*='DivBasicPlayerWrapper']",
      "[class*='DivPlayerContainer']",
      "[class*='DivVideoPlayerContainer']",
      "[class*='DivFullScreenPlayerContainer']",
      "video"
    ],
    mainContent: [
      "#app",
      "[data-e2e='recommend-list']",
      "[data-e2e='following-page']",
      "[data-e2e='explore-page']",
      "[data-e2e='search-page']",
      "[class*='DivVideoFeedV2']",
      "[class*='DivVideoFeed']",
      "[class*='DivMainContainer']",
      "[class*='DivContentContainer']"
    ],
    navLinks: [
      "[data-e2e='nav-foryou']",
      "[data-e2e='nav-following']",
      "[data-e2e='nav-explore']",
      "[data-e2e='nav-live']",
      "[data-e2e='channel-item']",
      "[class*='DivSideNavContainer']",
      "[data-e2e='top-navbar']"
    ],
    generic: [
      "#app",
      "[data-e2e='fyp-item']",
      "video"
    ]
  },
  blockEntireSite: true
};