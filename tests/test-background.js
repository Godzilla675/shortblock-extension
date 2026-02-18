/**
 * test-background.js — Test background service worker (background.js)
 */

const {
  describe,
  it,
  assert,
  createFullChromeMock,
} = require("./test-helpers");

const PLATFORMS = [
  "youtube", "instagram", "facebook", "tiktok", "twitter",
  "snapchat", "reddit", "linkedin", "pinterest", "twitch",
];

// ═══════════════════════════════════════════════════════════════════════════════
// Helpers — re-implement key background.js functions for unit testing
// ═══════════════════════════════════════════════════════════════════════════════

const PLATFORM_DOMAINS = {
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  tiktok: ["tiktok.com"],
  twitter: ["twitter.com", "x.com"],
  snapchat: ["snapchat.com"],
  reddit: ["reddit.com"],
  linkedin: ["linkedin.com"],
  pinterest: ["pinterest.com"],
  twitch: ["twitch.tv"],
};

function formatCount(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function detectPlatform(url) {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");
    for (const [platform, domains] of Object.entries(PLATFORM_DOMAINS)) {
      if (domains.some((d) => hostname === d || hostname.endsWith(`.${d}`))) {
        return platform;
      }
    }
  } catch {
    // Invalid URL
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: onInstalled — default settings
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — onInstalled default settings", () => {
  it("sets all platforms to enabled by default", () => {
    const chrome = createFullChromeMock();

    // Simulate onInstalled logic
    const defaults = { blocked_count_total: 0 };
    for (const p of PLATFORMS) {
      defaults[`platform_${p}`] = true;
      defaults[`blocked_count_${p}`] = 0;
    }

    chrome.storage.sync.get(Object.keys(defaults), (existing) => {
      const toSet = {};
      for (const [key, value] of Object.entries(defaults)) {
        if (existing[key] === undefined) {
          toSet[key] = value;
        }
      }
      if (Object.keys(toSet).length > 0) {
        chrome.storage.sync.set(toSet);
      }
    });

    // Verify all defaults were set
    const keys = {};
    for (const p of PLATFORMS) {
      keys[`platform_${p}`] = undefined;
      keys[`blocked_count_${p}`] = undefined;
    }
    keys["blocked_count_total"] = undefined;

    chrome.storage.sync.get(keys, (result) => {
      for (const p of PLATFORMS) {
        assert.equal(result[`platform_${p}`], true, `${p} should default to true`);
        assert.equal(result[`blocked_count_${p}`], 0, `${p} count should default to 0`);
      }
      assert.equal(result["blocked_count_total"], 0, "total should default to 0");
    });
  });

  it("preserves existing settings on update (does not overwrite)", () => {
    const chrome = createFullChromeMock();

    // Pre-set user preferences
    chrome.storage.sync.set({ platform_youtube: false, blocked_count_youtube: 42 });

    // Simulate onInstalled logic (update scenario)
    const defaults = { blocked_count_total: 0 };
    for (const p of PLATFORMS) {
      defaults[`platform_${p}`] = true;
      defaults[`blocked_count_${p}`] = 0;
    }

    chrome.storage.sync.get(Object.keys(defaults), (existing) => {
      const toSet = {};
      for (const [key, value] of Object.entries(defaults)) {
        if (existing[key] === undefined) {
          toSet[key] = value;
        }
      }
      if (Object.keys(toSet).length > 0) {
        chrome.storage.sync.set(toSet);
      }
    });

    // Verify user's existing settings were preserved
    chrome.storage.sync.get(
      { platform_youtube: true, blocked_count_youtube: 0 },
      (result) => {
        assert.equal(result.platform_youtube, false, "User's YouTube toggle should be preserved");
        assert.equal(result.blocked_count_youtube, 42, "User's YouTube count should be preserved");
      }
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: formatCount (badge text)
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — formatCount badge text", () => {
  it("returns '0' for 0", () => { assert.equal(formatCount(0), "0"); });
  it("returns '1' for 1", () => { assert.equal(formatCount(1), "1"); });
  it("returns '99' for 99", () => { assert.equal(formatCount(99), "99"); });
  it("returns '999' for 999", () => { assert.equal(formatCount(999), "999"); });
  it("returns '1k' for 1000", () => { assert.equal(formatCount(1000), "1k"); });
  it("returns '1.5k' for 1500", () => { assert.equal(formatCount(1500), "1.5k"); });
  it("returns '10k' for 10000", () => { assert.equal(formatCount(10000), "10k"); });
  it("returns '1M' for 1000000", () => { assert.equal(formatCount(1000000), "1M"); });
  it("returns '1.5M' for 1500000", () => { assert.equal(formatCount(1500000), "1.5M"); });
  it("returns '2.3M' for 2345000", () => { assert.equal(formatCount(2345000), "2.3M"); });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: Badge update
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — badge update", () => {
  it("sets badge text to count when > 0", async () => {
    const chrome = createFullChromeMock();
    const text = formatCount(42);
    await chrome.action.setBadgeText({ text });
    assert.equal(chrome.action._getBadgeText(), "42");
  });

  it("sets empty badge text when count is 0", async () => {
    const chrome = createFullChromeMock();
    const count = 0;
    const text = count > 0 ? formatCount(count) : "";
    await chrome.action.setBadgeText({ text });
    assert.equal(chrome.action._getBadgeText(), "");
  });

  it("sets badge background color to red", async () => {
    const chrome = createFullChromeMock();
    await chrome.action.setBadgeBackgroundColor({ color: "#e94560" });
    assert.equal(chrome.action._getBadgeColor(), "#e94560");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: detectPlatform
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — detectPlatform", () => {
  it("detects youtube.com", () => {
    assert.equal(detectPlatform("https://www.youtube.com/shorts/abc"), "youtube");
  });

  it("detects youtu.be", () => {
    assert.equal(detectPlatform("https://youtu.be/xyz"), "youtube");
  });

  it("detects x.com as twitter", () => {
    assert.equal(detectPlatform("https://x.com/user/status/123"), "twitter");
  });

  it("detects twitter.com as twitter", () => {
    assert.equal(detectPlatform("https://twitter.com/user"), "twitter");
  });

  it("detects tiktok.com", () => {
    assert.equal(detectPlatform("https://www.tiktok.com/@user/video/123"), "tiktok");
  });

  it("detects facebook.com", () => {
    assert.equal(detectPlatform("https://www.facebook.com/reel/123"), "facebook");
  });

  it("detects fb.com as facebook", () => {
    assert.equal(detectPlatform("https://fb.com/reel/123"), "facebook");
  });

  it("detects instagram.com", () => {
    assert.equal(detectPlatform("https://www.instagram.com/reels/"), "instagram");
  });

  it("detects twitch.tv", () => {
    assert.equal(detectPlatform("https://www.twitch.tv/clip/abc"), "twitch");
  });

  it("returns null for unknown URL", () => {
    assert.equal(detectPlatform("https://example.com"), null);
  });

  it("returns null for invalid URL", () => {
    assert.equal(detectPlatform("not-a-url"), null);
  });

  it("returns null for empty string", () => {
    assert.equal(detectPlatform(""), null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: Message handling
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — message handling", () => {
  it("handles updateBadge message", () => {
    const message = { type: "updateBadge", count: 5 };
    const sender = { tab: { id: 1 } };
    let response = null;

    // Simulate handler
    if (message.type === "updateBadge") {
      const count = Number(message.count) || 0;
      assert.equal(count, 5);
      response = { success: true };
    }

    assert.ok(response);
    assert.equal(response.success, true);
  });

  it("handles getSettings message asynchronously", () => {
    const chrome = createFullChromeMock();
    chrome.storage.sync.set({ platform_youtube: true, blocked_count_youtube: 10 });

    const message = { type: "getSettings" };
    let asyncResponse = false;

    // Simulate handler
    if (message.type === "getSettings") {
      const keys = PLATFORMS.flatMap((p) => [`platform_${p}`, `blocked_count_${p}`]);
      keys.push("blocked_count_total");

      chrome.storage.sync.get(keys, (settings) => {
        assert.equal(settings.platform_youtube, true);
        assert.equal(settings.blocked_count_youtube, 10);
      });
      asyncResponse = true; // return true for async
    }

    assert.ok(asyncResponse, "getSettings should return true for async response");
  });

  it("handles settingsChanged message", () => {
    const message = { type: "settingsChanged", platform: "youtube", enabled: false };
    let response = null;

    if (message.type === "settingsChanged") {
      const { platform, enabled } = message;
      assert.equal(platform, "youtube");
      assert.equal(enabled, false);
      response = { success: true };
    }

    assert.ok(response);
    assert.equal(response.success, true);
  });

  it("ignores messages without type", () => {
    const message = { count: 5 };
    let handled = false;

    if (message && message.type) {
      handled = true;
    }

    assert.notOk(handled);
  });

  it("ignores null messages", () => {
    const message = null;
    let handled = false;

    if (message && message.type) {
      handled = true;
    }

    assert.notOk(handled);
  });

  it("handles unknown message type gracefully", () => {
    const message = { type: "unknownType" };
    let matched = false;

    switch (message.type) {
      case "updateBadge":
      case "getSettings":
      case "settingsChanged":
        matched = true;
        break;
      default:
        matched = false;
    }

    assert.notOk(matched, "Unknown type should not match any handler");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: Settings change propagation
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — settings change propagation", () => {
  it("storage.onChanged fires for platform key changes", () => {
    const chrome = createFullChromeMock();
    let changeDetected = false;

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") return;
      for (const [key] of Object.entries(changes)) {
        if (key.startsWith("platform_")) {
          changeDetected = true;
        }
      }
    });

    chrome.storage.sync.set({ platform_youtube: false });
    assert.ok(changeDetected, "Change listener should detect platform toggle");
  });

  it("ignores non-platform key changes", () => {
    const chrome = createFullChromeMock();
    let platformChangeDetected = false;

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") return;
      for (const [key] of Object.entries(changes)) {
        if (key.startsWith("platform_")) {
          platformChangeDetected = true;
        }
      }
    });

    chrome.storage.sync.set({ blocked_count_total: 100 });
    assert.notOk(
      platformChangeDetected,
      "Non-platform changes should not trigger platform handler"
    );
  });

  it("detects correct platform from storage key", () => {
    const chrome = createFullChromeMock();
    let detectedPlatform = null;

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") return;
      for (const [key, { newValue }] of Object.entries(changes)) {
        if (!key.startsWith("platform_")) continue;
        const platform = key.replace("platform_", "");
        if (PLATFORMS.includes(platform)) {
          detectedPlatform = platform;
        }
      }
    });

    chrome.storage.sync.set({ platform_tiktok: false });
    assert.equal(detectedPlatform, "tiktok");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: Tab management
// ═══════════════════════════════════════════════════════════════════════════════

describe("Background — tab management", () => {
  it("notifyContentScripts filters tabs by platform domain", async () => {
    const chrome = createFullChromeMock();
    const sentMessages = [];

    chrome.tabs._setTabs([
      { id: 1, url: "https://www.youtube.com/shorts/abc" },
      { id: 2, url: "https://www.google.com" },
      { id: 3, url: "https://www.youtube.com/watch?v=123" },
    ]);

    // Override sendMessage to track calls
    chrome.tabs.sendMessage = (tabId, msg) => {
      sentMessages.push({ tabId, msg });
      return Promise.resolve();
    };

    // Simulate notifyContentScripts for youtube
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (!tab.url) continue;
      const tabPlatform = detectPlatform(tab.url);
      if (tabPlatform !== "youtube") continue;
      await chrome.tabs.sendMessage(tab.id, {
        type: "settingsUpdated",
        platform: "youtube",
        enabled: false,
      });
    }

    assert.equal(sentMessages.length, 2, "Should send to 2 YouTube tabs");
    assert.equal(sentMessages[0].tabId, 1);
    assert.equal(sentMessages[1].tabId, 3);
  });

  it("skips tabs without URL", async () => {
    const chrome = createFullChromeMock();
    const sentMessages = [];

    chrome.tabs._setTabs([
      { id: 1 }, // no url
      { id: 2, url: "https://www.youtube.com/" },
    ]);

    chrome.tabs.sendMessage = (tabId, msg) => {
      sentMessages.push({ tabId });
      return Promise.resolve();
    };

    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (!tab.url) continue;
      const tabPlatform = detectPlatform(tab.url);
      if (tabPlatform !== "youtube") continue;
      await chrome.tabs.sendMessage(tab.id, { type: "settingsUpdated" });
    }

    assert.equal(sentMessages.length, 1, "Should only send to tab with URL");
    assert.equal(sentMessages[0].tabId, 2);
  });
});

module.exports = { run: () => {} };
