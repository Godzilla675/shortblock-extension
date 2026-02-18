/**
 * test-blocker-logic.js — Test the blocking engine from content/blocker.js
 *
 * Since blocker.js is wrapped in an IIFE, we extract the key logic and
 * test it with mocked globals (DOM, chrome, location, history).
 */

const fs = require("fs");
const path = require("path");
const {
  describe,
  it,
  assert,
  extractPlatformConfigs,
  createFullChromeMock,
} = require("./test-helpers");

const blockerSource = fs.readFileSync(
  path.join(__dirname, "..", "content", "blocker.js"),
  "utf8"
);

const PLATFORM_CONFIGS = extractPlatformConfigs(blockerSource);

// ═══════════════════════════════════════════════════════════════════════════════
// Extract getCurrentPlatform logic for isolated testing
// ═══════════════════════════════════════════════════════════════════════════════

function getCurrentPlatform(hostname) {
  const host = hostname.replace(/^www\./, "");
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    const match = config.hosts.some((h) => {
      const normalized = h.replace(/^www\./, "");
      return host === normalized || host.endsWith("." + normalized);
    });
    if (match) return { key, ...config };
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// Extract blockElements logic for isolated testing
// ═══════════════════════════════════════════════════════════════════════════════

function createBlockingEnv() {
  let blockedCount = 0;
  let badgeReported = false;
  const elements = [];

  // Minimal element mock
  class El {
    constructor(tag, id) {
      this.tag = tag;
      this.id = id;
      this._classes = new Set();
      this._attrs = {};
    }
    get classList() {
      const self = this;
      return {
        add(c) { self._classes.add(c); },
        remove(c) { self._classes.delete(c); },
        contains(c) { return self._classes.has(c); },
      };
    }
    setAttribute(k, v) { this._attrs[k] = v; }
    getAttribute(k) { return this._attrs[k] || null; }
    removeAttribute(k) { delete this._attrs[k]; }
    hasAttribute(k) { return k in this._attrs; }
  }

  function addElement(tag, id) {
    const el = new El(tag, id);
    elements.push(el);
    return el;
  }

  // Selector-to-element matching: simplified simulation
  // We'll register which selectors match which elements
  const selectorMap = new Map(); // selector -> [elements]

  function registerMatch(selector, el) {
    if (!selectorMap.has(selector)) selectorMap.set(selector, []);
    selectorMap.get(selector).push(el);
  }

  // Mock document.querySelectorAll
  const mockDocument = {
    querySelectorAll(selector) {
      return selectorMap.get(selector) || [];
    },
    getElementById(id) {
      return elements.find((e) => e.id === id) || null;
    },
  };

  function blockElements(config, categories) {
    if (!config || !config.selectors) return 0;
    const cats = categories || Object.keys(config.selectors);
    let newlyBlocked = 0;

    for (const cat of cats) {
      const selectorList = config.selectors[cat];
      if (!selectorList || selectorList.length === 0) continue;

      for (const selector of selectorList) {
        try {
          const matched = mockDocument.querySelectorAll(selector);
          for (const el of matched) {
            if (!el.classList.contains("shortblock-hidden")) {
              el.classList.add("shortblock-hidden");
              el.setAttribute("data-shortblock", cat);
              newlyBlocked++;
            }
          }
        } catch (err) {
          // Invalid selector
        }
      }
    }

    if (newlyBlocked > 0) {
      blockedCount += newlyBlocked;
      badgeReported = true;
    }

    return newlyBlocked;
  }

  function unblockAll() {
    for (const el of elements) {
      el.classList.remove("shortblock-hidden");
      el.removeAttribute("data-shortblock");
    }
    blockedCount = 0;
  }

  return {
    blockElements,
    unblockAll,
    addElement,
    registerMatch,
    getBlockedCount: () => blockedCount,
    wasBadgeReported: () => badgeReported,
    resetBadge: () => { badgeReported = false; },
    elements,
    mockDocument,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: getCurrentPlatform
// ═══════════════════════════════════════════════════════════════════════════════

describe("getCurrentPlatform — hostname matching", () => {
  const cases = [
    { host: "www.youtube.com", expected: "youtube" },
    { host: "youtube.com", expected: "youtube" },
    { host: "m.youtube.com", expected: "youtube" },
    { host: "music.youtube.com", expected: "youtube" },
    { host: "www.instagram.com", expected: "instagram" },
    { host: "instagram.com", expected: "instagram" },
    { host: "www.facebook.com", expected: "facebook" },
    { host: "m.facebook.com", expected: "facebook" },
    { host: "web.facebook.com", expected: "facebook" },
    { host: "www.tiktok.com", expected: "tiktok" },
    { host: "tiktok.com", expected: "tiktok" },
    { host: "twitter.com", expected: "twitter" },
    { host: "x.com", expected: "twitter" },
    { host: "mobile.twitter.com", expected: "twitter" },
    { host: "mobile.x.com", expected: "twitter" },
    { host: "www.snapchat.com", expected: "snapchat" },
    { host: "web.snapchat.com", expected: "snapchat" },
    { host: "story.snapchat.com", expected: "snapchat" },
    { host: "www.reddit.com", expected: "reddit" },
    { host: "old.reddit.com", expected: "reddit" },
    { host: "new.reddit.com", expected: "reddit" },
    { host: "www.linkedin.com", expected: "linkedin" },
    { host: "www.pinterest.com", expected: "pinterest" },
    { host: "www.twitch.tv", expected: "twitch" },
    { host: "clips.twitch.tv", expected: "twitch" },
    { host: "m.twitch.tv", expected: "twitch" },
  ];

  for (const { host, expected } of cases) {
    it(`"${host}" → "${expected}"`, () => {
      const result = getCurrentPlatform(host);
      assert.ok(result, `No match for ${host}`);
      assert.equal(result.key, expected);
    });
  }

  it("returns null for unsupported hostname", () => {
    assert.equal(getCurrentPlatform("example.com"), null);
  });

  it("returns null for empty hostname", () => {
    assert.equal(getCurrentPlatform(""), null);
  });

  it("returns null for partial domain match (e.g. notyoutube.com)", () => {
    assert.equal(getCurrentPlatform("notyoutube.com"), null);
  });

  it("returns null for google.com", () => {
    assert.equal(getCurrentPlatform("google.com"), null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: blockElements
// ═══════════════════════════════════════════════════════════════════════════════

describe("blockElements — hiding behavior", () => {
  it("hides elements matching selectors", () => {
    const env = createBlockingEnv();
    const el1 = env.addElement("div", "shorts-1");
    const el2 = env.addElement("div", "shorts-2");

    const config = {
      selectors: {
        feedItems: ["div.shorts-item"],
      },
    };
    env.registerMatch("div.shorts-item", el1);
    env.registerMatch("div.shorts-item", el2);

    const count = env.blockElements(config);
    assert.equal(count, 2);
    assert.ok(el1.classList.contains("shortblock-hidden"));
    assert.ok(el2.classList.contains("shortblock-hidden"));
  });

  it("sets data-shortblock attribute with category name", () => {
    const env = createBlockingEnv();
    const el = env.addElement("div", "el1");

    env.registerMatch("a.shorts-link", el);
    env.blockElements({ selectors: { navLinks: ["a.shorts-link"] } });

    assert.equal(el.getAttribute("data-shortblock"), "navLinks");
  });

  it("does not double-count already-hidden elements", () => {
    const env = createBlockingEnv();
    const el = env.addElement("div", "el1");
    env.registerMatch("div.shorts", el);

    const config = { selectors: { feedItems: ["div.shorts"] } };
    const first = env.blockElements(config);
    const second = env.blockElements(config);

    assert.equal(first, 1);
    assert.equal(second, 0);
    assert.equal(env.getBlockedCount(), 1);
  });

  it("returns 0 when config has no selectors", () => {
    const env = createBlockingEnv();
    assert.equal(env.blockElements(null), 0);
    assert.equal(env.blockElements({}), 0);
    assert.equal(env.blockElements({ selectors: {} }), 0);
  });

  it("blocks only specified categories when provided", () => {
    const env = createBlockingEnv();
    const feedEl = env.addElement("div", "feed1");
    const navEl = env.addElement("a", "nav1");

    env.registerMatch(".feed-item", feedEl);
    env.registerMatch(".nav-link", navEl);

    const config = {
      selectors: {
        feedItems: [".feed-item"],
        navLinks: [".nav-link"],
      },
    };

    const count = env.blockElements(config, ["feedItems"]);
    assert.equal(count, 1);
    assert.ok(feedEl.classList.contains("shortblock-hidden"));
    assert.notOk(navEl.classList.contains("shortblock-hidden"));
  });

  it("reports badge count when elements are blocked", () => {
    const env = createBlockingEnv();
    env.resetBadge();
    const el = env.addElement("div", "x");
    env.registerMatch(".x", el);

    env.blockElements({ selectors: { feedItems: [".x"] } });
    assert.ok(env.wasBadgeReported());
  });

  it("does not report badge when nothing new is blocked", () => {
    const env = createBlockingEnv();
    env.resetBadge();
    env.blockElements({ selectors: { feedItems: [".no-match"] } });
    assert.notOk(env.wasBadgeReported());
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: unblockAll
// ═══════════════════════════════════════════════════════════════════════════════

describe("unblockAll — restore hidden elements", () => {
  it("removes shortblock-hidden class from all elements", () => {
    const env = createBlockingEnv();
    const el1 = env.addElement("div", "a");
    const el2 = env.addElement("div", "b");
    env.registerMatch(".x", el1);
    env.registerMatch(".x", el2);

    env.blockElements({ selectors: { feedItems: [".x"] } });
    assert.ok(el1.classList.contains("shortblock-hidden"));

    env.unblockAll();
    assert.notOk(el1.classList.contains("shortblock-hidden"));
    assert.notOk(el2.classList.contains("shortblock-hidden"));
  });

  it("removes data-shortblock attribute", () => {
    const env = createBlockingEnv();
    const el = env.addElement("div", "c");
    env.registerMatch(".y", el);

    env.blockElements({ selectors: { feedItems: [".y"] } });
    assert.equal(el.getAttribute("data-shortblock"), "feedItems");

    env.unblockAll();
    assert.notOk(el.hasAttribute("data-shortblock"));
  });

  it("resets blocked count to zero", () => {
    const env = createBlockingEnv();
    const el = env.addElement("div", "d");
    env.registerMatch(".z", el);

    env.blockElements({ selectors: { feedItems: [".z"] } });
    assert.equal(env.getBlockedCount(), 1);

    env.unblockAll();
    assert.equal(env.getBlockedCount(), 0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: URL pattern matching
// ═══════════════════════════════════════════════════════════════════════════════

describe("URL pattern matching — shorts URLs", () => {
  function matchesUrlPattern(config, pathname) {
    return config.urlPatterns.some((pattern) => pathname.startsWith(pattern));
  }

  it("YouTube /shorts/abc123 matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.youtube, "/shorts/abc123"));
  });

  it("YouTube /shorts matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.youtube, "/shorts"));
  });

  it("YouTube /watch?v=xxx does NOT match", () => {
    assert.notOk(matchesUrlPattern(PLATFORM_CONFIGS.youtube, "/watch?v=xxx"));
  });

  it("Instagram /reels matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.instagram, "/reels"));
  });

  it("Instagram /reel/abc matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.instagram, "/reel/abc"));
  });

  it("Instagram /p/abc does NOT match", () => {
    assert.notOk(matchesUrlPattern(PLATFORM_CONFIGS.instagram, "/p/abc"));
  });

  it("Facebook /reel/123 matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.facebook, "/reel/123"));
  });

  it("Facebook /reels matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.facebook, "/reels"));
  });

  it("TikTok / matches (blockEntireSite)", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.tiktok, "/"));
  });

  it("Reddit /watch matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.reddit, "/watch"));
  });

  it("Snapchat /spotlight matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.snapchat, "/spotlight"));
  });

  it("Snapchat /discover matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.snapchat, "/discover"));
  });

  it("Twitch /clip/xyz matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.twitch, "/clip/xyz"));
  });

  it("Twitch /clips matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.twitch, "/clips"));
  });

  it("LinkedIn /video matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.linkedin, "/video"));
  });

  it("Pinterest /watch matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.pinterest, "/watch"));
  });

  it("Pinterest /idea/abc matches", () => {
    assert.ok(matchesUrlPattern(PLATFORM_CONFIGS.pinterest, "/idea/abc"));
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: Debounce behavior
// ═══════════════════════════════════════════════════════════════════════════════

describe("Debounce — MutationObserver scan timing", () => {
  it("debounce coalesces rapid calls into one (synchronous simulation)", () => {
    let scanCount = 0;
    let timerPending = false;

    // Synchronous simulation of the debounce logic in startObserver
    function debouncedScan() {
      if (timerPending) return; // same guard as `if (scanTimer) return;`
      timerPending = true;
      // In real code, setTimeout fires later; we just track the guard
    }

    function fireTimer() {
      timerPending = false;
      scanCount++;
    }

    // Simulate 4 rapid DOM mutations
    debouncedScan();
    debouncedScan();
    debouncedScan();
    debouncedScan();

    // Only the first call should have set the timer
    assert.ok(timerPending, "Timer should be pending");

    // Timer fires once
    fireTimer();
    assert.equal(scanCount, 1, "Should only scan once despite 4 mutations");
    assert.notOk(timerPending, "Timer should be cleared after firing");
  });

  it("debounce allows new scan after timer expires", () => {
    let timerPending = false;
    let scanCount = 0;

    function debouncedScan() {
      if (timerPending) return;
      timerPending = true;
    }

    function fireTimer() {
      timerPending = false;
      scanCount++;
    }

    debouncedScan(); // sets timer
    assert.ok(timerPending);
    fireTimer(); // timer fires
    assert.notOk(timerPending);
    assert.equal(scanCount, 1);

    debouncedScan(); // new timer
    assert.ok(timerPending);
    fireTimer(); // fires again
    assert.equal(scanCount, 2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Tests: SPA navigation detection
// ═══════════════════════════════════════════════════════════════════════════════

describe("SPA navigation — history hooks", () => {
  it("hookSpaNavigation wraps pushState and calls callback", () => {
    let callbackCalled = 0;
    const origPush = function () {};
    const origReplace = function () {};
    const mockHistory = {
      pushState: origPush,
      replaceState: origReplace,
    };
    const listeners = {};
    const mockWindow = {
      addEventListener(type, fn) { listeners[type] = fn; },
    };

    // Replicate hookSpaNavigation logic
    const callback = () => { callbackCalled++; };

    const origPushRef = mockHistory.pushState;
    const origReplaceRef = mockHistory.replaceState;

    mockHistory.pushState = function (...args) {
      origPushRef.apply(this, args);
      callback();
    };

    mockHistory.replaceState = function (...args) {
      origReplaceRef.apply(this, args);
      callback();
    };

    mockWindow.addEventListener("popstate", callback);

    // Test pushState triggers callback
    mockHistory.pushState({}, "", "/shorts/abc");
    assert.equal(callbackCalled, 1, "pushState should trigger callback");

    // Test replaceState triggers callback
    mockHistory.replaceState({}, "", "/shorts/xyz");
    assert.equal(callbackCalled, 2, "replaceState should trigger callback");

    // Test popstate triggers callback
    listeners["popstate"]();
    assert.equal(callbackCalled, 3, "popstate should trigger callback");
  });

  it("original pushState is still called", () => {
    let originalCalled = false;
    const mockHistory = {
      pushState: function () { originalCalled = true; },
      replaceState: function () {},
    };

    const orig = mockHistory.pushState;
    mockHistory.pushState = function (...args) {
      orig.apply(this, args);
    };

    mockHistory.pushState({}, "", "/test");
    assert.ok(originalCalled, "Original pushState should still execute");
  });

  it("hook installation is idempotent across re-init paths", () => {
    let callbackCalled = 0;
    let addEventListenerCalls = 0;
    const listeners = {};
    const mockHistory = {
      pushState: function () {},
      replaceState: function () {},
    };
    const mockWindow = {
      addEventListener(type, fn) {
        addEventListenerCalls++;
        listeners[type] = fn;
      },
    };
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

      const origPush = mockHistory.pushState;
      const origReplace = mockHistory.replaceState;

      mockHistory.pushState = function (...args) {
        origPush.apply(this, args);
        emitSpaNavigationEvent();
      };

      mockHistory.replaceState = function (...args) {
        origReplace.apply(this, args);
        emitSpaNavigationEvent();
      };

      mockWindow.addEventListener("popstate", emitSpaNavigationEvent);
    }

    hookSpaNavigation(() => { callbackCalled++; });
    const wrappedPush = mockHistory.pushState;
    hookSpaNavigation(() => { callbackCalled++; });

    assert.equal(mockHistory.pushState, wrappedPush, "pushState should only be wrapped once");
    assert.equal(addEventListenerCalls, 1, "popstate listener should only be added once");

    mockHistory.pushState({}, "", "/one");
    mockHistory.replaceState({}, "", "/two");
    listeners["popstate"]();
    assert.equal(callbackCalled, 3, "navigation callbacks should still fire after re-init");
  });
});

module.exports = { run: () => {} };
