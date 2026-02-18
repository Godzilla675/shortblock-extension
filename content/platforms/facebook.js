// content/platforms/facebook.js
// Facebook Reels blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const FACEBOOK_CONFIG = {
  name: "Facebook",
  storageKey: "platform_facebook",
  hosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.watch"],
  urlPatterns: ["/reel/*", "/reels", "/reels/", "/reels/*", "/watch", "/watch/", "/watch/*"],
  selectors: {
    feedItems: [
      "div[data-pagelet*='Reel']",
      "div[data-pagelet='ReelsForYouUnit']",
      "a[href*='/reel/']",
      "a[href*='/reels/']",
      "div[aria-label='Reels']",
      "div[aria-label='Reels and short videos']",
      "div[aria-label='Reels and Short Videos']",
      "div[aria-label*='reel' i]",
      "div[data-testid='reels_feed_unit']",
      "div[data-testid='reel_card']",
      "div[aria-roledescription='carousel']:has(a[href*='/reel/'])",
      "div[role='list']:has(a[href*='/reel/'])",
      "div[role='listitem']:has(a[href*='/reel/'])"
    ],
    navLinks: [
      "a[href='/watch/']",
      "a[href='/watch']",
      "a[href='/reels/']",
      "a[href='/reels']",
      "a[href*='/watch'][role='link']",
      "a[href*='/reels'][role='link']",
      "a[aria-label='Watch']",
      "a[aria-label='Reels']",
      "div[role='navigation'] a[href*='/watch']",
      "div[role='navigation'] a[href*='/reel']",
      "div[data-pagelet='LeftRail'] a[href*='/watch']",
      "div[data-pagelet='LeftRail'] a[href*='/reel']",
      "div[data-pagelet='LeftRail'] a[href*='/reels']",
      "div[data-pagelet='LeftNav'] a[href*='/watch']",
      "div[data-pagelet='LeftNav'] a[href*='/reel']",
      "div[data-pagelet='LeftNav'] a[href*='/reels']",
      "div[role='banner'] a[href*='/watch']",
      "div[role='banner'] a[href*='/reel']"
    ],
    playerPage: [
      "div[data-pagelet='ReelPlayer']",
      "div[data-pagelet='ReelViewerRoot']",
      "div[data-pagelet='ReelViewer']",
      "div[role='dialog']:has(video)",
      "div[role='dialog'][aria-label*='Reel']",
      "div[data-testid='reel-player']",
      "div[data-testid='reel-viewer']",
      "div[data-testid='reels_viewer']",
      "div[aria-label='Reel player']"
    ],
    reelsPage: [
      "div[data-pagelet='ReelsRoot']",
      "div[data-pagelet='Reels']",
      "div[data-pagelet='ReelsPage']",
      "div[data-pagelet='ReelsFeed']",
      "div[data-testid='reels_surface']",
      "div[data-testid='reels_page']",
      "div[data-testid='reels-viewer']"
    ],
    watchSection: [
      "div[data-pagelet='WatchRoot']",
      "div[data-pagelet='WatchPage']",
      "div[data-pagelet='WatchFeed']",
      "div[data-testid='watch_feed']",
      "div[aria-label='Watch']"
    ],
    mobile: [
      "a[href*='/reel/']",
      "div[data-type='reel']",
      "div[data-type='vscroll_reel']",
      "article:has(a[href*='/reel/'])"
    ],
    generic: [
      "a[href*='/reel/']",
      "a[href*='/reels/']",
      "div[data-pagelet*='Reel']",
      "div[data-testid*='reel']",
      "div[aria-label*='Reel']"
    ]
  },
  blockEntireSite: false
};