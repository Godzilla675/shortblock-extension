// content/platforms/linkedin.js
// LinkedIn short video blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const LINKEDIN_CONFIG = {
  name: "LinkedIn",
  storageKey: "platform_linkedin",
  hosts: ["linkedin.com", "www.linkedin.com"],
  urlPatterns: ["/video", "/video/", "/video/*", "/feed/short-form-video/*", "/short-form-video/*"],
  selectors: {
    feedItems: [
      ".feed-shared-update-v2:has(.update-components-video)",
      ".feed-shared-update-v2:has(.feed-shared-inline-video)",
      ".feed-shared-update-v2:has(video)",
      ".feed-shared-update-v2:has(.video-s-player)",
      ".update-components-video",
      ".update-components-video__container",
      ".feed-shared-inline-video",
      "div.feed-shared-inline-video",
      ".feed-shared-linkedin-video",
      ".feed-shared-linkedin-video__container",
      "[data-video-urn]",
      "[data-is-video='true']"
    ],
    videoPlayer: [
      ".vjs-tech",
      "video.vjs-tech",
      ".video-js",
      ".video-s-player",
      ".video-s-player__video",
      ".video-s-player__overlay",
      ".feed-shared-inline-video__video-instance",
      ".feed-shared-inline-video__player",
      ".native-video__container",
      ".native-video-player",
      ".update-components-video__player",
      ".media-player",
      ".media-player__container",
      "video[data-video-id]",
      "video"
    ],
    videoTab: [
      ".video-feed",
      ".video-feed__container",
      ".video-feed__list",
      ".video-tab",
      ".video-tab__content",
      "[data-view-name='video-tab']",
      ".short-video-feed",
      ".short-video-feed__container",
      ".short-form-video",
      ".short-form-video__container",
      ".short-form-video__player",
      ".video-player-page",
      ".video-browse",
      ".video-browse__container"
    ],
    shortVideoCarousel: [
      ".feed-shared-video-carousel",
      ".feed-shared-video-carousel__container",
      ".feed-shared-video-carousel__card",
      ".artdeco-carousel:has(video)",
      ".artdeco-carousel:has(.video-s-player)",
      ".video-reel-card",
      ".feed-shared-short-video-card",
      ".feed-shared-short-video-card__thumbnail"
    ],
    navLinks: [
      "a[href='/video']",
      "a[href='/video/']",
      "a[href*='/video']",
      "a[data-link-to='video']",
      ".app-aware-link[href*='video']",
      ".global-nav__icon--video",
      ".global-nav a[href*='/video']",
      "li-icon[type='video-camera']",
      "li-icon[type='play-circle']"
    ],
    generic: [
      ".update-components-video",
      ".feed-shared-inline-video",
      ".video-s-player",
      "a[href*='/video']",
      ".short-form-video",
      ".video-feed"
    ]
  },
  blockEntireSite: false
};