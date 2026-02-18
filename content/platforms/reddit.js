// content/platforms/reddit.js
// Reddit short video blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const REDDIT_CONFIG = {
  name: "Reddit",
  storageKey: "platform_reddit",
  hosts: ["reddit.com", "www.reddit.com", "old.reddit.com", "new.reddit.com"],
  urlPatterns: ["/watch", "/watch/*", "/r/*/watch*"],
  selectors: {
    feedItems: [
      "shreddit-post[post-type='video']",
      "shreddit-post[content-href*='v.redd.it']",
      "shreddit-post[domain='v.redd.it']",
      "shreddit-post:has(shreddit-player)",
      "shreddit-post:has(shreddit-player-2)"
    ],
    videoPlayer: [
      "shreddit-player",
      "shreddit-player-2",
      "shreddit-post [slot='post-media-container']",
      "shreddit-aspect-ratio",
      "shreddit-embed",
      "[data-testid='shreddit-player']",
      "shreddit-media-lightbox",
      "faceplate-dialog shreddit-player"
    ],
    verticalFeed: [
      "shreddit-app[pagetype='watch']",
      "shreddit-watch",
      "shreddit-video-player-feed",
      "[data-testid='video-player-feed']",
      "shreddit-async-loader[bundlename*='watch']",
      "shreddit-feed[feed-type='watch']"
    ],
    navLinks: [
      "a[href='/watch']",
      "a[href*='/watch']",
      "reddit-header-large",
      "reddit-header-action-items",
      "[data-testid='header-watch-link']"
    ],
    shortVideoIndicators: [
      "shreddit-post flair",
      "shreddit-post [slot='post-flair']",
      "shreddit-post-flair",
      "[data-testid='post-type-indicator']"
    ],
    generic: [
      "shreddit-post[post-type='video']",
      "shreddit-player",
      "shreddit-player-2",
      "a[href='/watch']",
      "shreddit-watch"
    ]
  },
  blockEntireSite: false
};