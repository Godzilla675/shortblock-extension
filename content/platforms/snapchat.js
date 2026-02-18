// content/platforms/snapchat.js
// Snapchat Spotlight blocking configuration
// This file is a reference; the actual config is embedded in blocker.js

const SNAPCHAT_CONFIG = {
  name: "Snapchat",
  storageKey: "platform_snapchat",
  hosts: ["snapchat.com", "www.snapchat.com", "web.snapchat.com", "story.snapchat.com"],
  urlPatterns: ["/spotlight", "/spotlight/*", "/discover", "/discover/*"],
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
  },
  blockEntireSite: false
};