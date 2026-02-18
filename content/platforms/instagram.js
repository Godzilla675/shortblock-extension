// content/platforms/instagram.js
// Instagram Reels blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const INSTAGRAM_CONFIG = {
  name: "Instagram",
  storageKey: "platform_instagram",
  hosts: ["instagram.com", "www.instagram.com"],
  urlPatterns: ["/reels", "/reels/", "/reels/*", "/reel/*"],
  selectors: {
    feedItems: [
      "a[href*='/reel/']",
      "article:has(a[href*='/reel/'])",
      "span[aria-label='Reel']",
      "svg[aria-label='Reels']",
      "svg[aria-label='Clip']"
    ],
    navLinks: [
      "a[href='/reels/']",
      "a[href='/reels/'] svg",
      "nav a[href='/reels/']",
      "span:has(> a[href='/reels/'])",
      "[role='navigation'] a[href='/reels/']",
      "[role='tablist'] a[href='/reels/']"
    ],
    playerPage: [
      "div[role='dialog']:has(video)",
      "div[role='dialog'] video",
      "div[style*='scroll-snap-type']",
      "section > main[role='main']"
    ],
    explorePage: [
      "div[style*='grid'] a[href*='/reel/']",
      "a[href*='/reel/'] video",
      "a[href*='/reel/'] svg[aria-label='Reels']"
    ],
    suggestedReels: [
      "div:has(> div > a[href*='/reel/'])",
      "div[role='presentation']:has(a[href*='/reel/'])"
    ],
    generic: [
      "a[href*='/reel/']",
      "a[href='/reels/']",
      "svg[aria-label='Reels']"
    ]
  },
  blockEntireSite: false
};