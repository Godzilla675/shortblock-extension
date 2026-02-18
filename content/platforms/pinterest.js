// content/platforms/pinterest.js
// Pinterest short video blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const PINTEREST_CONFIG = {
  name: "Pinterest",
  storageKey: "platform_pinterest",
  hosts: ["pinterest.com", "www.pinterest.com"],
  urlPatterns: ["/watch", "/watch/", "/idea/*"],
  selectors: {
    feedItems: [
      "[data-test-id='pin']:has(video)",
      "[data-test-id='pinWrapper']:has(video)",
      "[data-test-id='pin-visual-wrapper']:has(video)",
      "[data-test-id='pinrep'] video",
      "[data-test-id='grid-item']:has(video)",
      "[role='list'] > [role='listitem']:has(video)",
      "[data-test-id='pin'] a[href*='/pin/']",
      "[data-test-pin-id]"
    ],
    videoPlayer: [
      "video",
      "[data-test-id='pinrep'] video",
      "[data-test-id='video-player']",
      "[data-test-id='play-button']",
      "[data-test-id='video-duration']",
      "[data-test-id='pin-visual-wrapper'] video",
      "[data-test-id='closeup-video-player']",
      "[aria-label*='video' i]",
      "[data-test-id='pin'] video",
      "[data-test-id='pinWrapper'] video"
    ],
    watchTab: [
      "[data-test-id='watch-feed']",
      "[data-test-id='watch-pin']",
      "[data-test-id='watch-video-player']",
      "[data-test-id='watch-container']",
      "div[class*='WatchFeed']",
      "[data-test-id='full-bleed-video']"
    ],
    ideaPinPlayer: [
      "[data-test-id='story-pin-closeup']",
      "[data-test-id='idea-pin-closeup']",
      "[data-test-id='closeup-container']",
      "[data-test-id='storyPin-page']",
      "[data-test-id='carousel-container']",
      "[data-test-id='story-pin-navigation']",
      "[data-test-id='pin-closeup']",
      "div[role='dialog'] video",
      "[data-test-id='visual-content-container']"
    ],
    navLinks: [
      "a[href='/watch']",
      "a[href='/watch/']",
      "a[href='/ideas/']",
      "nav a[href*='watch']",
      "[data-test-id='header-desktop'] a",
      "[data-test-id='side-nav'] a"
    ],
    generic: [
      "[data-test-id='pin']:has(video)",
      "[data-test-id='watch-feed']",
      "[data-test-id='video-player']",
      "a[href='/watch']",
      "[data-test-id='story-pin-closeup']"
    ]
  },
  blockEntireSite: false
};