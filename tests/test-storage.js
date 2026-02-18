/**
 * test-storage.js — Test storage logic (chrome.storage.sync mock)
 */

const {
  describe,
  it,
  assert,
  createChromeStorageMock,
  createFullChromeMock,
} = require("./test-helpers");

const PLATFORMS = [
  "youtube", "instagram", "facebook", "tiktok", "twitter",
  "snapchat", "reddit", "linkedin", "pinterest", "twitch",
];

// ── Default settings ─────────────────────────────────────────────────────────

describe("Storage — default settings", () => {
  it("all platforms should default to enabled (true)", () => {
    const storage = createChromeStorageMock();
    const defaults = {};
    PLATFORMS.forEach((p) => {
      defaults[`platform_${p}`] = true;
      defaults[`blocked_count_${p}`] = 0;
    });
    defaults["blocked_count_total"] = 0;

    storage.sync.get(defaults, (result) => {
      for (const p of PLATFORMS) {
        assert.equal(result[`platform_${p}`], true, `${p} should default to enabled`);
        assert.equal(result[`blocked_count_${p}`], 0, `${p} count should default to 0`);
      }
      assert.equal(result["blocked_count_total"], 0, "total count should default to 0");
    });
  });
});

// ── Toggle ON/OFF persistence ────────────────────────────────────────────────

describe("Storage — toggle ON/OFF", () => {
  it("setting a platform to false persists", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ platform_youtube: false });
    storage.sync.get({ platform_youtube: true }, (result) => {
      assert.equal(result.platform_youtube, false, "YouTube should be disabled after toggle off");
    });
  });

  it("setting a platform back to true persists", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ platform_youtube: false });
    storage.sync.set({ platform_youtube: true });
    storage.sync.get({ platform_youtube: false }, (result) => {
      assert.equal(result.platform_youtube, true, "YouTube should be re-enabled");
    });
  });

  it("toggling one platform does not affect others", () => {
    const storage = createChromeStorageMock();
    // Set all to true first
    PLATFORMS.forEach((p) => storage.sync.set({ [`platform_${p}`]: true }));
    // Toggle youtube off
    storage.sync.set({ platform_youtube: false });

    const keys = {};
    PLATFORMS.forEach((p) => { keys[`platform_${p}`] = true; });
    storage.sync.get(keys, (result) => {
      assert.equal(result.platform_youtube, false);
      for (const p of PLATFORMS.filter((x) => x !== "youtube")) {
        assert.equal(result[`platform_${p}`], true, `${p} should still be enabled`);
      }
    });
  });
});

// ── "Block All" sets all to true ─────────────────────────────────────────────

describe("Storage — Block All", () => {
  it("sets all platforms to true", () => {
    const storage = createChromeStorageMock();
    // Start with some disabled
    storage.sync.set({ platform_youtube: false, platform_tiktok: false });

    // Block All
    const update = {};
    PLATFORMS.forEach((p) => { update[`platform_${p}`] = true; });
    storage.sync.set(update);

    const keys = {};
    PLATFORMS.forEach((p) => { keys[`platform_${p}`] = false; });
    storage.sync.get(keys, (result) => {
      for (const p of PLATFORMS) {
        assert.equal(result[`platform_${p}`], true, `${p} should be enabled after Block All`);
      }
    });
  });
});

// ── "Unblock All" sets all to false ──────────────────────────────────────────

describe("Storage — Unblock All", () => {
  it("sets all platforms to false", () => {
    const storage = createChromeStorageMock();
    // Start with all enabled
    PLATFORMS.forEach((p) => storage.sync.set({ [`platform_${p}`]: true }));

    // Unblock All
    const update = {};
    PLATFORMS.forEach((p) => { update[`platform_${p}`] = false; });
    storage.sync.set(update);

    const keys = {};
    PLATFORMS.forEach((p) => { keys[`platform_${p}`] = true; });
    storage.sync.get(keys, (result) => {
      for (const p of PLATFORMS) {
        assert.equal(result[`platform_${p}`], false, `${p} should be disabled after Unblock All`);
      }
    });
  });
});

// ── Blocked count storage & retrieval ────────────────────────────────────────

describe("Storage — blocked count", () => {
  it("stores and retrieves per-platform count", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ blocked_count_youtube: 42 });
    storage.sync.get({ blocked_count_youtube: 0 }, (result) => {
      assert.equal(result.blocked_count_youtube, 42);
    });
  });

  it("stores and retrieves total count", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ blocked_count_total: 999 });
    storage.sync.get({ blocked_count_total: 0 }, (result) => {
      assert.equal(result.blocked_count_total, 999);
    });
  });

  it("increments count correctly", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ blocked_count_youtube: 10 });
    storage.sync.get({ blocked_count_youtube: 0 }, (result) => {
      const newCount = result.blocked_count_youtube + 5;
      storage.sync.set({ blocked_count_youtube: newCount });
      storage.sync.get({ blocked_count_youtube: 0 }, (result2) => {
        assert.equal(result2.blocked_count_youtube, 15);
      });
    });
  });

  it("multiple platform counts are independent", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ blocked_count_youtube: 10, blocked_count_tiktok: 20 });
    storage.sync.get({ blocked_count_youtube: 0, blocked_count_tiktok: 0 }, (result) => {
      assert.equal(result.blocked_count_youtube, 10);
      assert.equal(result.blocked_count_tiktok, 20);
    });
  });
});

// ── Storage get with array keys ──────────────────────────────────────────────

describe("Storage — get with array keys", () => {
  it("returns only requested keys", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ platform_youtube: true, platform_tiktok: false, blocked_count_total: 5 });

    storage.sync.get(["platform_youtube", "blocked_count_total"], (result) => {
      assert.equal(result.platform_youtube, true);
      assert.equal(result.blocked_count_total, 5);
      assert.equal(result.platform_tiktok, undefined, "Should not return unrequested keys");
    });
  });

  it("returns empty object for missing keys", () => {
    const storage = createChromeStorageMock();
    storage.sync.get(["nonexistent_key"], (result) => {
      assert.equal(result.nonexistent_key, undefined);
    });
  });
});

// ── onChanged listener ───────────────────────────────────────────────────────

describe("Storage — onChanged listener", () => {
  it("fires when a value changes", () => {
    const storage = createChromeStorageMock();
    let changesFired = null;
    let areaFired = null;

    storage.onChanged.addListener((changes, area) => {
      changesFired = changes;
      areaFired = area;
    });

    storage.sync.set({ platform_youtube: false });

    assert.ok(changesFired, "onChanged should have fired");
    assert.equal(areaFired, "sync");
    assert.equal(changesFired.platform_youtube.newValue, false);
  });

  it("includes old and new value in changes", () => {
    const storage = createChromeStorageMock();
    storage.sync.set({ platform_youtube: true });

    let captured = null;
    storage.onChanged.addListener((changes) => { captured = changes; });

    storage.sync.set({ platform_youtube: false });

    assert.ok(captured);
    assert.equal(captured.platform_youtube.oldValue, true);
    assert.equal(captured.platform_youtube.newValue, false);
  });
});

module.exports = { run: () => {} };
