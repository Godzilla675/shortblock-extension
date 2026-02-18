/**
 * test-selectors.js — Validate platform configs in blocker.js
 */

const fs = require("fs");
const path = require("path");
const {
  describe,
  it,
  assert,
  extractPlatformConfigs,
  isValidCSSSelector,
} = require("./test-helpers");

const blockerSource = fs.readFileSync(
  path.join(__dirname, "..", "content", "blocker.js"),
  "utf8"
);

const PLATFORM_CONFIGS = extractPlatformConfigs(blockerSource);
const EXPECTED_PLATFORMS = [
  "youtube",
  "instagram",
  "facebook",
  "tiktok",
  "twitter",
  "snapchat",
  "reddit",
  "linkedin",
  "pinterest",
  "twitch",
];

// ── All 10 platforms are present ──────────────────────────────────────────────

describe("Platform configs — completeness", () => {
  it("should contain exactly 10 platforms", () => {
    const keys = Object.keys(PLATFORM_CONFIGS);
    assert.equal(keys.length, 10, `Found ${keys.length} platforms: ${keys.join(", ")}`);
  });

  for (const p of EXPECTED_PLATFORMS) {
    it(`should include "${p}"`, () => {
      assert.ok(PLATFORM_CONFIGS[p], `Missing platform config for "${p}"`);
    });
  }
});

// ── Required fields ──────────────────────────────────────────────────────────

describe("Platform configs — required fields", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    it(`"${key}" has a name string`, () => {
      assert.ok(typeof config.name === "string" && config.name.length > 0);
    });

    it(`"${key}" has a non-empty hosts array`, () => {
      assert.ok(Array.isArray(config.hosts), `hosts is not an array for ${key}`);
      assert.greaterThan(config.hosts.length, 0, `hosts is empty for ${key}`);
    });

    it(`"${key}" has a urlPatterns array`, () => {
      assert.ok(Array.isArray(config.urlPatterns), `urlPatterns is not an array for ${key}`);
      assert.greaterThan(config.urlPatterns.length, 0, `urlPatterns is empty for ${key}`);
    });

    it(`"${key}" has a selectors object with at least one category`, () => {
      assert.ok(
        typeof config.selectors === "object" && config.selectors !== null,
        `selectors is not an object for ${key}`
      );
      const cats = Object.keys(config.selectors);
      assert.greaterThan(cats.length, 0, `selectors has no categories for ${key}`);
    });
  }
});

// ── Storage key format ───────────────────────────────────────────────────────

describe("Platform configs — storageKey format", () => {
  for (const key of Object.keys(PLATFORM_CONFIGS)) {
    it(`"platform_${key}" is a valid storage key (lowercase, no spaces)`, () => {
      const storageKey = `platform_${key}`;
      assert.match(storageKey, /^platform_[a-z]+$/, `Invalid storage key format: ${storageKey}`);
    });
  }
});

// ── Hosts arrays ─────────────────────────────────────────────────────────────

describe("Platform configs — hosts validation", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    it(`"${key}" hosts are non-empty strings`, () => {
      for (const host of config.hosts) {
        assert.ok(typeof host === "string" && host.length > 0, `Empty host in ${key}`);
      }
    });

    it(`"${key}" hosts contain no protocol prefixes`, () => {
      for (const host of config.hosts) {
        assert.notOk(host.startsWith("http"), `Host should not include protocol: ${host}`);
      }
    });

    it(`"${key}" has no duplicate hosts`, () => {
      const unique = new Set(config.hosts);
      assert.equal(unique.size, config.hosts.length, `Duplicate hosts in ${key}`);
    });
  }
});

// ── CSS selector validity ────────────────────────────────────────────────────

describe("Platform configs — CSS selector validity", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    for (const [category, selectors] of Object.entries(config.selectors)) {
      it(`"${key}.${category}" selectors are all valid CSS strings`, () => {
        assert.ok(Array.isArray(selectors), `selectors.${category} is not an array`);
        for (const sel of selectors) {
          assert.ok(
            isValidCSSSelector(sel),
            `Invalid CSS selector in ${key}.${category}: "${sel}"`
          );
        }
      });
    }
  }
});

// ── No duplicate selectors within a platform ─────────────────────────────────

describe("Platform configs — no duplicate selectors within a category", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    for (const [category, selectors] of Object.entries(config.selectors)) {
      it(`"${key}.${category}" has no duplicate selectors`, () => {
        const seen = new Set();
        const dupes = [];
        for (const s of selectors) {
          if (seen.has(s)) dupes.push(s);
          seen.add(s);
        }
        assert.equal(
          dupes.length,
          0,
          `Duplicate selectors in ${key}.${category}: ${dupes.map((d) => `"${d}"`).join(", ")}`
        );
      });
    }
  }

  // Cross-category duplication is an intentional pattern: some selectors appear
  // in multiple context-specific categories (e.g. shelves + searchResults) because
  // they target the same element type in different page sections. We only verify
  // that within a single category there are no duplicates (tested above).
});

// ── Selector arrays are non-empty ────────────────────────────────────────────

describe("Platform configs — selector arrays are non-empty", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    for (const [category, selectors] of Object.entries(config.selectors)) {
      it(`"${key}.${category}" has at least one selector`, () => {
        assert.greaterThan(selectors.length, 0, `Empty selector array: ${key}.${category}`);
      });
    }
  }
});

// ── URL patterns start with "/" ──────────────────────────────────────────────

describe("Platform configs — URL patterns", () => {
  for (const [key, config] of Object.entries(PLATFORM_CONFIGS)) {
    it(`"${key}" urlPatterns all start with "/"`, () => {
      for (const pattern of config.urlPatterns) {
        assert.ok(
          pattern.startsWith("/"),
          `URL pattern should start with "/": "${pattern}" in ${key}`
        );
      }
    });
  }
});

module.exports = { run: () => {} };
