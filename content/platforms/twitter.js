// content/platforms/twitter.js
// Twitter/X short-form video blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const TWITTER_CONFIG = {
  name: "Twitter/X",
  storageKey: "platform_twitter",
  hosts: ["twitter.com", "x.com", "mobile.twitter.com", "mobile.x.com"],
  urlPatterns: ["/i/videos", "/i/immersive_timeline", "/*/status/*/video/*"],
  selectors: {
    feedItems: [
      "[data-testid='tweet']:has([data-testid='videoPlayer'])",
      "[data-testid='cellInnerDiv']:has([data-testid='videoPlayer'])",
      "article[role='article']:has(video)",
      "[data-testid='tweet'] [data-testid='videoPlayer']"
    ],
    videoPlayer: [
      "[data-testid='videoPlayer']",
      "[data-testid='videoComponent']",
      "[data-testid='videoPlayer'] video",
      "[data-testid='playButton']",
      "[aria-label='Embedded video']",
      "video[src*='video.twimg.com']"
    ],
    immersiveViewer: [
      "#layers [role='dialog']:has(video)",
      "#layers [data-testid='videoPlayer']",
      "#layers video",
      "[data-testid='mask']",
      "[data-testid='app-bar-close']",
      "[data-testid='ScrollSnap_List']",
      "[data-testid='ImmersiveMediaViewer']",
      "[role='dialog'] [data-testid='videoPlayer']",
      "[role='dialog'] video",
      "div[style*='scroll-snap-type']"
    ],
    navLinks: [
      "a[href='/i/videos']",
      "a[data-testid='AppTabBar_Explore_Link']",
      "a[href='/explore']"
    ],
    exploreVideos: [
      "[data-testid='trend']:has([data-testid='videoPlayer'])",
      "[aria-label='Timeline: Explore'] [data-testid='videoPlayer']",
      "[data-testid='carousel']"
    ],
    shortFormVideoSpecific: [
      "video[style*='object-fit: cover']",
      "[data-testid='videoPlayer'] div[style*='padding-bottom: 177']",
      "[data-testid='tweet']:has([data-testid='videoPlayer'])"
    ],
    generic: [
      "[data-testid='videoPlayer']",
      "#layers [role='dialog']:has(video)",
      "video[src*='video.twimg.com']"
    ]
  },
  blockEntireSite: false
};