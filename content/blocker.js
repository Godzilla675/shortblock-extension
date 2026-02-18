/**
 * ShortBlock — Core Blocking Engine
 * Single self-contained content script for Chromium MV3.
 *
 * Responsibilities:
 *  1. Detect the current platform from the hostname.
 *  2. Read per-platform toggle state from chrome.storage.sync.
 *  3. Hide short-form video elements matched by platform selectors.
 *  4. Block direct navigation to short-form URLs with a full-page overlay.
 *  5. Observe DOM mutations so dynamically-loaded content is caught.
 *  6. Report blocked-element counts to the background service worker.
 */

(() => {
  "use strict";

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. PLATFORM CONFIGS
  //    All selectors populated from platform research data.
  //    Reference files in content/platforms/*.js mirror these configs.
  // ═══════════════════════════════════════════════════════════════════════════

  const PLATFORM_CONFIGS = {
    youtube: {
      name: "YouTube",
      hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"],
      urlPatterns: ["/shorts"],
      selectors: {
        feedItems: [
          "ytd-rich-section-renderer:has(ytd-reel-shelf-renderer)",
          "ytd-rich-shelf-renderer[is-shorts]",
          "ytd-reel-shelf-renderer",
          "ytd-reel-item-renderer",
          "ytd-shorts-lockup-view-model",
          "ytd-shorts-lockup-view-model-v2",
          "ytd-rich-item-renderer:has(ytd-reel-item-renderer)",
          "ytd-rich-item-renderer:has(a#thumbnail[href^='/shorts/'])"
        ],
        shelves: [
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
          "ytd-search ytd-shorts-lockup-view-model"
        ],
        subscriptionFeed: [
          "ytd-browse[page-subtype='subscriptions'] ytd-reel-shelf-renderer",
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
          "ytd-reel-item-renderer a[href*='/shorts/']",
          "ytd-shorts-lockup-view-model a[href*='/shorts/']",
          "ytd-shorts-lockup-view-model-v2 a[href*='/shorts/']",
          "[is-shorts]",
          "[overlay-style='SHORTS']"
        ]
      }
    },

    instagram: {
      name: "Instagram",
      hosts: ["instagram.com", "www.instagram.com"],
      urlPatterns: ["/reels", "/reel/"],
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
          "div[role='dialog']:has(a[href*='/reel/'])",
          "div[style*='scroll-snap-type']:has(a[href*='/reel/'])"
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
      }
    },

    facebook: {
      name: "Facebook",
      hosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.watch"],
      urlPatterns: ["/reel/", "/reels"],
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
      }
    },

    tiktok: {
      name: "TikTok",
      hosts: ["tiktok.com", "www.tiktok.com"],
      urlPatterns: ["/"],
      blockEntireSite: true,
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
      }
    },

    twitter: {
      name: "Twitter / X",
      hosts: ["twitter.com", "x.com", "mobile.twitter.com", "mobile.x.com"],
      urlPatterns: ["/i/videos", "/i/immersive_timeline"],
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
      }
    },

    snapchat: {
      name: "Snapchat",
      hosts: ["snapchat.com", "www.snapchat.com", "web.snapchat.com", "story.snapchat.com"],
      urlPatterns: ["/spotlight", "/discover"],
      selectors: {
        feedItems: [
          "[class*='SpotlightFeedPlayer_']",
          "[data-testid='spotlightFeed']",
          "[class*='DesktopSpotlightPage_desktopContainer']",
          "[data-testid='desktopSpotlightPlayer']",
          "[class*='DesktopSpotlightPage_revampedPlayerContainer']",
          "[class*='DesktopSpotlightPage_revampedMedia']",
          "[class*='DesktopSpotlightPage_nextMedia']"
        ],
        videoPlayer: [
          "[class*='SpotlightWebPlayer_spotlightPlayerWrapper']",
          "[class*='SpotlightWebPlayer_spotlightPlayerMediaContainer']",
          "[class*='StoryWebPlayer_contentWrapper']",
          "[class*='StoryWebPlayer_media']",
          "[data-testid='storyWebPlayer']",
          "[class*='StoryWebPlayer_videoPlayer']",
          "[data-testid='playerContentVideo']",
          "video[data-testid='playerContentVideo']",
          "[class*='SpotlightWebPlayer_spotlightMetadataContainer']",
          "[class*='SpotlightControlsCard_controlsContainer']"
        ],
        navLinks: [
          "[data-testid='navItem-SPOTLIGHT']",
          "[data-testid='navItem-DISCOVER_HOME_PAGE']",
          "a[aria-label='SPOTLIGHT']",
          "a[data-label='SPOTLIGHT']",
          "a[href*='/spotlight']",
          "a[href*='/discover']",
          "[class*='ConsumerNavItem_link']",
          "[class*='ConsumerNav_item']",
          "[class*='MobileNavItem_link']",
          "[class*='MobileNav_item']"
        ],
        spotlightPage: [
          "[class*='ThemeOverrides_spotlightPage']",
          "[class*='Spotlight_spotlightContainer']",
          "[class*='PlayerPageLayout_desktopLayout']",
          "[class*='DesktopLayout_desktopContainer']",
          "[class*='DesktopLayout_scrollableContainer']",
          "[class*='PageFrame_desktopPageContent']"
        ],
        spotlightNavButtons: [
          "[class*='SpotlightNavButtons_navButtonsContainer']",
          "[class*='SpotlightNavButtons_navButton']",
          "[class*='SpotlightFeedNavButtonV2_navButton']",
          "#prevSpotlightButton",
          "#nextSpotlightButton",
          "[data-testid='prevSpotlightButton']",
          "[data-testid='nextSpotlightButton']"
        ],
        generic: [
          "[class*='Spotlight_']",
          "[data-testid='spotlightFeed']",
          "a[href*='/spotlight']",
          "video[data-testid='playerContentVideo']"
        ]
      }
    },

    reddit: {
      name: "Reddit",
      hosts: ["reddit.com", "www.reddit.com", "old.reddit.com", "new.reddit.com"],
      urlPatterns: ["/watch"],
      selectors: {
        feedItems: [
          "shreddit-watch shreddit-post[post-type='video']",
          "shreddit-video-player-feed shreddit-post",
          "shreddit-feed[feed-type='watch'] shreddit-post"
        ],
        verticalFeed: [
          "shreddit-app[pagetype='watch']",
          "shreddit-watch",
          "shreddit-video-player-feed",
          "[data-testid='video-player-feed']",
          "shreddit-feed[feed-type='watch']"
        ],
        generic: [
          "shreddit-watch",
          "shreddit-feed[feed-type='watch']"
        ]
      }
    },

    linkedin: {
      name: "LinkedIn",
      hosts: ["linkedin.com", "www.linkedin.com"],
      urlPatterns: ["/feed/short-form-video/", "/short-form-video/"],
      selectors: {
        feedItems: [
          ".short-form-video",
          ".short-form-video__container",
          ".short-video-feed",
          ".short-video-feed__container",
          ".feed-shared-short-video-card",
          ".feed-shared-short-video-card__thumbnail",
          ".video-reel-card",
          ".video-reel-card__thumbnail"
        ],
        videoPlayer: [
          ".short-form-video video",
          ".short-video-feed video",
          ".feed-shared-short-video-card video",
          ".video-reel-card video",
          ".short-form-video .video-s-player",
          ".short-video-feed .video-s-player",
          ".short-form-video__player"
        ],
        videoTab: [
          ".short-video-feed",
          ".short-video-feed__container",
          ".short-form-video",
          ".short-form-video__container",
          ".short-form-video__player"
        ],
        shortVideoCarousel: [
          ".video-reel-card",
          ".feed-shared-short-video-card",
          ".feed-shared-short-video-card__thumbnail"
        ],
        navLinks: [
          "a[href='/feed/short-form-video/']",
          "a[href='/short-form-video/']",
          "a[href*='/feed/short-form-video/']",
          "a[href*='/short-form-video/']"
        ],
        generic: [
          ".short-form-video",
          ".short-video-feed",
          ".feed-shared-short-video-card",
          ".video-reel-card"
        ]
      }
    },

    pinterest: {
      name: "Pinterest",
      hosts: ["pinterest.com", "www.pinterest.com"],
      urlPatterns: ["/watch", "/idea/"],
      selectors: {
        feedItems: [
          "[data-test-id='watch-pin']",
          "[data-test-id='watch-feed'] [data-test-id='pin']",
          "[data-test-id='pin'] a[href*='/idea/']",
          "[data-test-id='pinWrapper'] a[href*='/idea/']",
          "[data-test-id='idea-pin-closeup']"
        ],
        videoPlayer: [
          "[data-test-id='video-player']",
          "[data-test-id='closeup-video-player']",
          "[data-test-id='watch-video-player']",
          "[data-test-id='full-bleed-video']",
          "[data-test-id='story-pin-closeup'] video",
          "[data-test-id='idea-pin-closeup'] video"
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
          "[data-test-id='visual-content-container']"
        ],
        navLinks: [
          "a[href='/watch']",
          "a[href='/watch/']",
          "a[href='/ideas/']",
          "[data-test-id='header-desktop'] a[href='/watch']",
          "[data-test-id='header-desktop'] a[href='/watch/']",
          "[data-test-id='side-nav'] a[href='/watch']",
          "[data-test-id='side-nav'] a[href='/watch/']"
        ],
        generic: [
          "[data-test-id='watch-feed']",
          "[data-test-id='watch-video-player']",
          "[data-test-id='story-pin-closeup']",
          "[data-test-id='idea-pin-closeup']",
          "a[href='/watch']",
          "a[href='/watch/']",
          "[data-test-id='pin'] a[href*='/idea/']",
          "[data-test-id='pinWrapper'] a[href*='/idea/']"
        ]
      }
    },

    twitch: {
      name: "Twitch",
      hosts: ["twitch.tv", "www.twitch.tv", "clips.twitch.tv", "m.twitch.tv"],
      urlPatterns: ["/clip/", "/clips"],
      selectors: {
        feedItems: [
          "[data-a-target='clips-card']",
          "[data-a-target='preview-card-image-link']",
          "[data-a-target='preview-card-channel-link']",
          "[data-a-target='preview-card-title']",
          ".clip-card",
          ".tw-card",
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
          "[data-test-selector='clip-player-overlay']",
          "video.clips-player-video"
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
      }
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. PLATFORM DETECTION
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Match the current hostname against every platform's `hosts` list.
   * @returns {object|null} The matching platform config, or null.
   */
  function getCurrentPlatform() {
    const host = location.hostname.replace(/^www\./, "");
    for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
      const match = config.hosts.some((h) => {
        const normalized = h.replace(/^www\./, "");
        return host === normalized || host.endsWith("." + normalized);
      });
      if (match) return { key, ...config };
    }
    return null;
  }

  function resolvePlatformKey(platformOrKey) {
    if (typeof platformOrKey === "string") {
      const key = platformOrKey.trim();
      if (key) return key;
    }

    if (platformOrKey && typeof platformOrKey.key === "string") {
      const key = platformOrKey.key.trim();
      if (key) return key;
    }

    if (platformOrKey && typeof platformOrKey.name === "string") {
      const normalized = platformOrKey.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
      if (normalized) return normalized;
    }

    return "unknown";
  }

  function getPlatformStorageKey(platformOrKey) {
    return "platform_" + resolvePlatformKey(platformOrKey);
  }

  function getPlatformCountKey(platformOrKey) {
    return "blocked_count_" + resolvePlatformKey(platformOrKey);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. CORE BLOCKING
  // ═══════════════════════════════════════════════════════════════════════════

  let blockedCount = 0;
  let pendingBlockedTotalIncrement = 0;
  let pendingBlockedPlatformIncrements = Object.create(null);
  let blockedCountPersistInFlight = false;
  let blockedCountPersistRetryTimer = null;

  function requeueBlockedCountIncrement(countKey, increment) {
    pendingBlockedTotalIncrement += increment;
    pendingBlockedPlatformIncrements[countKey] =
      (pendingBlockedPlatformIncrements[countKey] || 0) + increment;
  }

  function scheduleBlockedCountPersistRetry() {
    if (blockedCountPersistRetryTimer) return;
    blockedCountPersistRetryTimer = setTimeout(() => {
      blockedCountPersistRetryTimer = null;
      flushBlockedCountPersistence();
    }, 500);
  }

  function queueBlockedCountPersistence(config, increment) {
    if (!increment) return;
    const countKey = getPlatformCountKey(config);
    requeueBlockedCountIncrement(countKey, increment);
    flushBlockedCountPersistence();
  }

  function flushBlockedCountPersistence() {
    if (blockedCountPersistInFlight || pendingBlockedTotalIncrement <= 0) return;

    const pendingKeys = Object.keys(pendingBlockedPlatformIncrements);
    if (pendingKeys.length === 0) return;

    const countKey = pendingKeys[0];
    const increment = pendingBlockedPlatformIncrements[countKey];
    if (!increment || increment <= 0) {
      delete pendingBlockedPlatformIncrements[countKey];
      return;
    }
    blockedCountPersistInFlight = true;

    try {
      chrome.storage.sync.get(['blocked_count_total', countKey], (data) => {
        if (chrome.runtime.lastError) {
          blockedCountPersistInFlight = false;
          scheduleBlockedCountPersistRetry();
          return;
        }
        const stored = data || {};
        const total = (stored.blocked_count_total || 0) + increment;
        const platformCount = (stored[countKey] || 0) + increment;
        chrome.storage.sync.set({
          blocked_count_total: total,
          [countKey]: platformCount
        }, () => {
          blockedCountPersistInFlight = false;
          if (chrome.runtime.lastError) {
            console.warn("[ShortBlock] Failed to save blocked counts:", chrome.runtime.lastError.message);
            scheduleBlockedCountPersistRetry();
            return;
          }
          const queuedForKey = pendingBlockedPlatformIncrements[countKey] || 0;
          const remainingForKey = queuedForKey - increment;
          if (remainingForKey > 0) {
            pendingBlockedPlatformIncrements[countKey] = remainingForKey;
          } else {
            delete pendingBlockedPlatformIncrements[countKey];
          }
          pendingBlockedTotalIncrement = Math.max(0, pendingBlockedTotalIncrement - increment);
          flushBlockedCountPersistence();
        });
      });
    } catch {
      blockedCountPersistInFlight = false;
      scheduleBlockedCountPersistRetry();
    }
  }

  /**
   * Query the DOM for every selector in the given categories and hide matches.
   * @param {object} config  Platform config object.
   * @param {string[]} categories  Which selector categories to scan
   *                               (default: all categories).
   * @returns {number} Number of *newly* hidden elements in this pass.
   */
  function blockElements(config, categories) {
    if (!config || !config.selectors) return 0;

    const cats = categories || Object.keys(config.selectors);
    let newlyBlocked = 0;
    const criticalSearchSelector =
      "input[type='search'],[role='searchbox'],[role='search'],input[placeholder*='search' i],input[aria-label*='search' i]";

    for (const cat of cats) {
      const selectorList = config.selectors[cat];
      if (!selectorList || selectorList.length === 0) continue;

      for (const selector of selectorList) {
        try {
          const elements = document.querySelectorAll(selector);
          for (const el of elements) {
            // Guardrail: avoid hiding obvious app chrome (search bars, nav containers, form controls).
            if (el.matches("input, textarea, select, option, button")) continue;
            if (el.matches("header, nav, [role='banner']")) continue;
            if (el.matches("[role='navigation']") && cat !== "navLinks") continue;
            if (el.querySelector && el.querySelector(criticalSearchSelector)) continue;
            if (!el.classList.contains("shortblock-hidden")) {
              el.classList.add("shortblock-hidden");
              el.setAttribute("data-shortblock", cat);
              newlyBlocked++;
            }
          }
        } catch (err) {
          // Invalid selector — log once and move on.
          console.warn(`[ShortBlock] Invalid selector in "${cat}":`, selector, err);
        }
      }
    }

    if (newlyBlocked > 0) {
      blockedCount += newlyBlocked;
      reportBadgeCount();
      queueBlockedCountPersistence(config, newlyBlocked);
    }

    return newlyBlocked;
  }

  /**
   * Restore all elements previously hidden by ShortBlock.
   */
  function unblockAll() {
    const hidden = document.querySelectorAll(".shortblock-hidden");
    for (const el of hidden) {
      el.classList.remove("shortblock-hidden");
      el.removeAttribute("data-shortblock");
    }
    blockedCount = 0;
    reportBadgeCount();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. URL-BASED BLOCKING (shorts page overlay)
  // ═══════════════════════════════════════════════════════════════════════════

  const OVERLAY_ID = "shortblock-overlay";

  /**
   * Check if the current URL matches a short-form video path.
   * If so, inject a full-page "blocked" overlay.
   * @param {object} config  Platform config.
   */
  function checkUrlBlocking(config) {
    if (!config) return;

    const path = location.pathname;
    const isShortUrl = config.urlPatterns.some((pattern) => path.startsWith(pattern));

    // Remove stale overlay if no longer on a shorts URL.
    if (!isShortUrl) {
      removeOverlay();
      return;
    }

    // Avoid duplicating the overlay.
    if (document.getElementById(OVERLAY_ID)) return;

    createOverlay(config);
  }

  /**
   * Build and inject the blocked-page overlay.
   */
  function createOverlay(config) {
    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.className = "shortblock-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Content blocked by ShortBlock");

    const icon = document.createElement("div");
    icon.className = "shortblock-overlay__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "🛡️";

    const heading = document.createElement("h1");
    heading.className = "shortblock-overlay__heading";
    heading.textContent = "Content Blocked";

    const message = document.createElement("p");
    message.className = "shortblock-overlay__message";
    message.append("Short-form content on ");
    const platformName = document.createElement("strong");
    platformName.textContent = config.name;
    message.appendChild(platformName);
    message.append(" has been blocked by ");
    const extensionName = document.createElement("strong");
    extensionName.textContent = "ShortBlock";
    message.appendChild(extensionName);
    message.append(".");

    const goBackButton = document.createElement("button");
    goBackButton.className = "shortblock-overlay__btn";
    goBackButton.id = "shortblock-go-back";
    goBackButton.textContent = "← Go Back";

    overlay.append(icon, heading, message, goBackButton);

    document.documentElement.appendChild(overlay);

    goBackButton.addEventListener("click", () => {
      if (history.length > 1) {
        history.back();
      } else {
        location.href = location.origin;
      }
    });
  }

  /**
   * Remove the overlay if it exists.
   */
  function removeOverlay() {
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) existing.remove();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. MUTATION OBSERVER (debounced)
  // ═══════════════════════════════════════════════════════════════════════════

  let observer = null;
  let scanTimer = null;
  const DEBOUNCE_MS = 200;

  /**
   * Start observing DOM changes so dynamically-injected shorts are caught.
   * @param {object} config  Platform config.
   */
  function startObserver(config) {
    if (observer) observer.disconnect();

    const scan = () => {
      blockElements(config);
      checkUrlBlocking(config);
    };

    observer = new MutationObserver(() => {
      // Debounce: at most one scan per DEBOUNCE_MS.
      if (scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        scan();
      }, DEBOUNCE_MS);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  /**
   * Stop the MutationObserver and clear pending timers.
   */
  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. SETTINGS INTEGRATION (chrome.storage.sync)
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Read the toggle state for a given platform key.
   * Key format: "platform_youtube", "platform_instagram", etc.
   * Default: blocking enabled (true).
   * @param {string|object} platformKey  e.g. "youtube" or platform config
   * @returns {Promise<boolean>}
   */
  function isPlatformEnabled(platformKey) {
    const storageKey = getPlatformStorageKey(platformKey);
    return new Promise((resolve) => {
      try {
        chrome.storage.sync.get({ [storageKey]: true }, (result) => {
          if (chrome.runtime.lastError) {
            resolve(true);
            return;
          }
          resolve(result[storageKey] !== false);
        });
      } catch {
        // Extension context may be invalidated; default to enabled.
        resolve(true);
      }
    });
  }

  /**
   * Listen for storage changes so toggling in the popup takes effect
   * immediately, without a page reload.
   */
  function watchSettingsChanges(platform) {
    const storageKey = getPlatformStorageKey(platform);

    try {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "sync" || !(storageKey in changes)) return;

        try {
          const enabled = changes[storageKey].newValue !== false;
          if (enabled) {
            blockElements(platform);
            checkUrlBlocking(platform);
            startObserver(platform);
          } else {
            stopObserver();
            unblockAll();
            removeOverlay();
          }
        } catch (err) {
          console.warn("[ShortBlock] Error handling settings change:", err);
        }
      });
    } catch {
      // Context invalidated — silently ignore.
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. SPA NAVIGATION DETECTION
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Many platforms are SPAs. Intercept pushState / replaceState and popstate
   * so we re-evaluate URL blocking on every client-side navigation.
   * @param {Function} callback  Invoked on every navigation event.
   */
  let spaNavigationHookInstalled = false;
  let spaNavigationCallback = null;

  function emitSpaNavigationEvent() {
    if (typeof spaNavigationCallback === "function") {
      spaNavigationCallback();
    }
  }

  function hookSpaNavigation(callback) {
    if (typeof callback !== "function") return;
    spaNavigationCallback = callback;
    if (spaNavigationHookInstalled) return;
    spaNavigationHookInstalled = true;

    const origPush = history.pushState;
    const origReplace = history.replaceState;

    history.pushState = function (...args) {
      origPush.apply(this, args);
      emitSpaNavigationEvent();
    };

    history.replaceState = function (...args) {
      origReplace.apply(this, args);
      emitSpaNavigationEvent();
    };

    window.addEventListener("popstate", emitSpaNavigationEvent);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. BADGE COUNT REPORTING
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Send the current blocked-element count to the background service worker
   * so it can update the extension badge.
   */
  function reportBadgeCount() {
    try {
      chrome.runtime.sendMessage({
        type: "updateBadge",
        count: blockedCount
      }, () => {
        if (chrome.runtime.lastError) {
          // Background may be unavailable temporarily (e.g., extension reload).
        }
      });
    } catch {
      // Extension context may have been invalidated — safe to ignore.
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. INITIALIZATION
  // ═══════════════════════════════════════════════════════════════════════════

  async function init() {
    const platform = getCurrentPlatform();
    if (!platform) return; // Not on a supported platform.

    const enabled = await isPlatformEnabled(platform);
    if (!enabled) {
      // Still watch for future toggles.
      watchSettingsChanges(platform);
      return;
    }

    // --- Block entire site if configured ---
    if (platform.blockEntireSite) {
      createOverlay(platform);
      watchSettingsChanges(platform);
      return;
    }

    // --- Initial scan ---
    blockElements(platform);
    checkUrlBlocking(platform);

    // --- SPA navigation hook ---
    hookSpaNavigation(() => {
      blockElements(platform);
      checkUrlBlocking(platform);
    });

    // --- DOM mutation observer ---
    startObserver(platform);

    // --- React to settings changes ---
    watchSettingsChanges(platform);
  }

  // Wait for the document body to be available, then boot.
  if (document.body) {
    init().catch((err) => console.warn("[ShortBlock] Init error:", err));
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      init().catch((err) => console.warn("[ShortBlock] Init error:", err));
    });
  }
})();
