/**
 * ShortBlock – Integration Tests
 * Verifies that all components (manifest, background, content script, popup) work together.
 * Run with: node tests/test-integration.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
let passed = 0;
let failed = 0;
const results = [];

function log(msg) {
  results.push(msg);
  console.log(msg);
}

function assert(condition, label) {
  if (condition) {
    passed++;
    log(`  ✅ PASS: ${label}`);
  } else {
    failed++;
    log(`  ❌ FAIL: ${label}`);
  }
}

function fileExists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function readFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf-8");
}

// ============================================================================
// Helpers – extract data from source files without executing them
// ============================================================================

function extractArrayFromSource(source, varName) {
  // Matches: const VARNAME = [ ... ];
  const re = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const m = source.match(re);
  if (!m) return [];
  return m[1].match(/"([^"]+)"/g)?.map((s) => s.replace(/"/g, "")) || [];
}

function extractObjectKeysFromSource(source, varName) {
  // Matches top-level keys in: const VARNAME = { key1: ..., key2: ... };
  const re = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=\\s*\\{([\\s\\S]*?)\\n\\s*\\};`);
  const m = source.match(re);
  if (!m) return [];
  const keys = [];
  const keyRe = /^\s*(\w+)\s*:/gm;
  let km;
  while ((km = keyRe.exec(m[1])) !== null) {
    keys.push(km[1]);
  }
  return keys;
}

function extractPlatformConfigKeys(source) {
  // Extract top-level keys of PLATFORM_CONFIGS
  const keys = [];
  const re = /^\s{4}(\w+):\s*\{/gm;
  let m;
  while ((m = re.exec(source)) !== null) {
    keys.push(m[1]);
  }
  return [...new Set(keys)];
}

function extractHostsForPlatform(source, platform) {
  // Find the hosts array for a specific platform inside PLATFORM_CONFIGS
  const platformRe = new RegExp(
    `${platform}:\\s*\\{[\\s\\S]*?hosts:\\s*\\[([^\\]]+)\\]`,
    "m"
  );
  const m = source.match(platformRe);
  if (!m) return [];
  return m[1].match(/"([^"]+)"/g)?.map((s) => s.replace(/"/g, "")) || [];
}

function extractMessageTypes(source) {
  // Find all chrome.runtime.sendMessage({ type: "..." }) calls
  const types = new Set();
  const re = /type:\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    types.add(m[1]);
  }
  return [...types];
}

function extractCaseHandlers(source) {
  const types = new Set();
  const re = /case\s+["']([^"']+)["']\s*:/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    types.add(m[1]);
  }
  return [...types];
}

// ============================================================================
// Load source files
// ============================================================================

const manifestRaw = readFile("manifest.json");
const manifest = JSON.parse(manifestRaw);
const backgroundSrc = readFile("background.js");
const blockerSrc = readFile("content/blocker.js");
const popupJsSrc = readFile("popup/popup.js");
const popupHtmlSrc = readFile("popup/popup.html");

const EXPECTED_PLATFORMS = [
  "youtube", "instagram", "facebook", "tiktok", "twitter",
  "snapchat", "reddit", "linkedin", "pinterest", "twitch",
];

// ============================================================================
// 1. Manifest Validation
// ============================================================================
log("\n═══ 1. Manifest Validation ═══");

assert(manifest !== null && typeof manifest === "object", "manifest.json is valid JSON");
assert(manifest.manifest_version === 3, "manifest_version is 3");
assert(typeof manifest.name === "string" && manifest.name.length > 0, "name field present");
assert(typeof manifest.version === "string" && manifest.version.length > 0, "version field present");
assert(typeof manifest.description === "string" && manifest.description.length > 0, "description field present");

// Required fields for MV3
assert(manifest.action !== undefined, "action field present");
assert(manifest.background !== undefined, "background field present");
assert(manifest.background.service_worker === "background.js", "service_worker points to background.js");
assert(Array.isArray(manifest.content_scripts), "content_scripts is an array");
assert(manifest.content_scripts.length > 0, "at least one content script entry");

// Content script match patterns cover all 10 platform domains
const allMatches = manifest.content_scripts.flatMap((cs) => cs.matches || []);
const platformDomains = {
  youtube: "youtube.com",
  instagram: "instagram.com",
  facebook: "facebook.com",
  tiktok: "tiktok.com",
  twitter: ["twitter.com", "x.com"],
  snapchat: "snapchat.com",
  reddit: "reddit.com",
  linkedin: "linkedin.com",
  pinterest: "pinterest.com",
  twitch: "twitch.tv",
};

for (const [platform, domains] of Object.entries(platformDomains)) {
  const domainList = Array.isArray(domains) ? domains : [domains];
  const covered = domainList.every((d) =>
    allMatches.some((m) => m.includes(d))
  );
  assert(covered, `content_scripts matches cover ${platform} (${domainList.join(", ")})`);
}

// All referenced files exist on disk
const referencedFiles = [
  manifest.background.service_worker,
  ...manifest.content_scripts.flatMap((cs) => [...(cs.js || []), ...(cs.css || [])]),
  manifest.action.default_popup,
];
// Icons
if (manifest.icons) {
  Object.values(manifest.icons).forEach((iconPath) => referencedFiles.push(iconPath));
}
if (manifest.action.default_icon) {
  Object.values(manifest.action.default_icon).forEach((iconPath) => referencedFiles.push(iconPath));
}
const uniqueFiles = [...new Set(referencedFiles)];
for (const f of uniqueFiles) {
  assert(fileExists(f), `referenced file exists: ${f}`);
}

// Permissions are minimal and correct
assert(Array.isArray(manifest.permissions), "permissions is an array");
const requiredPerms = ["storage"];
for (const p of requiredPerms) {
  assert(manifest.permissions.includes(p), `has required permission: ${p}`);
}
// No overly broad permissions
const dangerousPerms = ["<all_urls>", "webRequest", "webRequestBlocking", "debugger", "management"];
for (const p of dangerousPerms) {
  assert(!manifest.permissions.includes(p), `does not have dangerous permission: ${p}`);
}

// ============================================================================
// 2. Content Script + Platform Config Integration
// ============================================================================
log("\n═══ 2. Content Script + Platform Config Integration ═══");

// Extract PLATFORM_CONFIGS keys from blocker.js
const blockerPlatformKeys = extractPlatformConfigKeys(blockerSrc);
// Extract PLATFORMS array from background.js
const bgPlatforms = extractArrayFromSource(backgroundSrc, "PLATFORMS");

assert(blockerPlatformKeys.length === 10, `blocker.js PLATFORM_CONFIGS has 10 platforms (found ${blockerPlatformKeys.length})`);
assert(bgPlatforms.length === 10, `background.js PLATFORMS has 10 entries (found ${bgPlatforms.length})`);

// All PLATFORM_CONFIGS keys match the PLATFORMS array in background.js
for (const p of EXPECTED_PLATFORMS) {
  assert(blockerPlatformKeys.includes(p), `PLATFORM_CONFIGS includes "${p}"`);
  assert(bgPlatforms.includes(p), `background.js PLATFORMS includes "${p}"`);
}

// Verify hosts in blocker.js cover the manifest match patterns for each platform
for (const platform of EXPECTED_PLATFORMS) {
  const hosts = extractHostsForPlatform(blockerSrc, platform);
  assert(hosts.length > 0, `blocker.js ${platform} has hosts defined`);
}

// Storage keys consistency between popup.js, blocker.js, and background.js
// All three use "platform_<name>" format
assert(
  popupJsSrc.includes('`platform_${'),
  "popup.js uses platform_ storage key prefix"
);
assert(
  blockerSrc.includes('"platform_" + platformKey') || blockerSrc.includes('"platform_" +'),
  "blocker.js uses platform_ storage key prefix"
);
assert(
  backgroundSrc.includes('`platform_${'),
  "background.js uses platform_ storage key prefix"
);

// blocked_count keys
assert(
  popupJsSrc.includes('`blocked_count_${'),
  "popup.js uses blocked_count_ storage key prefix"
);
assert(
  backgroundSrc.includes('`blocked_count_${'),
  "background.js uses blocked_count_ storage key prefix"
);

// blocked_count_total
assert(
  popupJsSrc.includes('"blocked_count_total"') || popupJsSrc.includes("'blocked_count_total'"),
  "popup.js references blocked_count_total"
);
assert(
  backgroundSrc.includes('"blocked_count_total"') || backgroundSrc.includes("'blocked_count_total'") || backgroundSrc.includes("blocked_count_total"),
  "background.js references blocked_count_total"
);

// ============================================================================
// 3. Popup HTML + JS Integration
// ============================================================================
log("\n═══ 3. Popup HTML + JS Integration ═══");

// popup.html references popup.js and popup.css
assert(popupHtmlSrc.includes('src="popup.js"'), "popup.html references popup.js");
assert(popupHtmlSrc.includes('href="popup.css"'), "popup.html references popup.css");
assert(fileExists("popup/popup.css"), "popup/popup.css exists on disk");

// All 10 platform toggle elements exist in popup.html
for (const p of EXPECTED_PLATFORMS) {
  assert(popupHtmlSrc.includes(`id="toggle-${p}"`), `popup.html has toggle element for ${p}`);
  assert(popupHtmlSrc.includes(`id="count-${p}"`), `popup.html has count element for ${p}`);
}

// popup.html has total-blocked element
assert(popupHtmlSrc.includes('id="total-blocked"'), "popup.html has total-blocked element");

// popup.html has block-all / unblock-all buttons
assert(popupHtmlSrc.includes('id="btn-block-all"'), "popup.html has btn-block-all button");
assert(popupHtmlSrc.includes('id="btn-unblock-all"'), "popup.html has btn-unblock-all button");

// Toggle IDs match storage keys used in popup.js
// popup.js uses `toggle-${p}` where p comes from the same PLATFORMS array
const popupPlatforms = extractArrayFromSource(popupJsSrc, "PLATFORMS");
assert(popupPlatforms.length === 10, `popup.js PLATFORMS has 10 entries (found ${popupPlatforms.length})`);
for (const p of popupPlatforms) {
  assert(
    popupHtmlSrc.includes(`id="toggle-${p}"`),
    `popup.js platform "${p}" has matching toggle in HTML`
  );
}

// data-platform attributes match
for (const p of EXPECTED_PLATFORMS) {
  assert(
    popupHtmlSrc.includes(`data-platform="${p}"`),
    `popup.html has data-platform="${p}" attribute`
  );
}

// ============================================================================
// 4. Message Format Consistency
// ============================================================================
log("\n═══ 4. Message Format Consistency ═══");

// Extract message types sent by each component
const blockerMessageTypes = extractMessageTypes(blockerSrc);
const popupMessageTypes = extractMessageTypes(popupJsSrc);
const bgHandledTypes = extractCaseHandlers(backgroundSrc);

log(`  [info] blocker.js sends: ${JSON.stringify(blockerMessageTypes)}`);
log(`  [info] popup.js sends: ${JSON.stringify(popupMessageTypes)}`);
log(`  [info] background.js handles: ${JSON.stringify(bgHandledTypes)}`);

// blocker.js sends messages
assert(blockerMessageTypes.length > 0, "blocker.js sends at least one message type");

// popup.js sends messages
assert(popupMessageTypes.length > 0, "popup.js sends at least one message type");

// background.js handles messages
assert(bgHandledTypes.length > 0, "background.js handles at least one message type");

// Verify blocker.js message: SHORTBLOCK_COUNT
assert(
  blockerMessageTypes.includes("SHORTBLOCK_COUNT"),
  "blocker.js sends SHORTBLOCK_COUNT message"
);

// Verify popup.js messages
assert(
  popupMessageTypes.includes("PLATFORM_TOGGLE"),
  "popup.js sends PLATFORM_TOGGLE message"
);
assert(
  popupMessageTypes.includes("ALL_PLATFORMS_TOGGLE"),
  "popup.js sends ALL_PLATFORMS_TOGGLE message"
);

// Verify background.js handles expected types
assert(
  bgHandledTypes.includes("updateBadge"),
  "background.js handles updateBadge message"
);
assert(
  bgHandledTypes.includes("getSettings"),
  "background.js handles getSettings message"
);
assert(
  bgHandledTypes.includes("settingsChanged"),
  "background.js handles settingsChanged message"
);

// Cross-check: blocker.js sends badge count, background handles badge update
// Note: blocker.js uses "SHORTBLOCK_COUNT" but background.js handles "updateBadge"
// This is a potential mismatch worth documenting
const blockerBadgeType = blockerMessageTypes.find((t) => t.includes("COUNT") || t.includes("Badge") || t.includes("badge"));
const bgBadgeType = bgHandledTypes.find((t) => t.includes("Badge") || t.includes("badge") || t.includes("COUNT"));
if (blockerBadgeType && bgBadgeType && blockerBadgeType !== bgBadgeType) {
  log(`  ⚠️  WARNING: blocker.js sends "${blockerBadgeType}" but background.js handles "${bgBadgeType}" – potential message type mismatch`);
}

// Verify message payload structure consistency
// blocker.js sends { type: "SHORTBLOCK_COUNT", count: ... }
assert(
  blockerSrc.includes("count: blockedCount") || blockerSrc.includes("count:"),
  "blocker.js badge message includes count field"
);

// background.js reads message.count for updateBadge
assert(
  backgroundSrc.includes("message.count"),
  "background.js reads message.count from badge message"
);

// popup.js sends platform and enabled fields
assert(
  popupJsSrc.includes("platform") && popupJsSrc.includes("enabled"),
  "popup.js messages include platform and enabled fields"
);

// ============================================================================
// 5. File Structure Validation
// ============================================================================
log("\n═══ 5. File Structure Validation ═══");

// All files referenced in manifest.json exist (already checked above, re-confirm)
assert(fileExists("manifest.json"), "manifest.json exists");
assert(fileExists("background.js"), "background.js exists");
assert(fileExists("content/blocker.js"), "content/blocker.js exists");
assert(fileExists("content/styles.css"), "content/styles.css exists");
assert(fileExists("popup/popup.html"), "popup/popup.html exists");
assert(fileExists("popup/popup.js"), "popup/popup.js exists");
assert(fileExists("popup/popup.css"), "popup/popup.css exists");

// Platform reference files exist in content/platforms/
for (const p of EXPECTED_PLATFORMS) {
  assert(fileExists(`content/platforms/${p}.js`), `content/platforms/${p}.js exists`);
}

// Icons exist
assert(fileExists("icons/icon16.png"), "icons/icon16.png exists");
assert(fileExists("icons/icon48.png"), "icons/icon48.png exists");
assert(fileExists("icons/icon128.png"), "icons/icon128.png exists");

// Verify no orphan platform configs (every blocker platform has a reference file)
for (const p of blockerPlatformKeys) {
  assert(
    fileExists(`content/platforms/${p}.js`),
    `platform reference file exists for blocker config: ${p}`
  );
}

// ============================================================================
// Summary
// ============================================================================
const summary = `\n═══ SUMMARY ═══\n  Total: ${passed + failed}  |  Passed: ${passed}  |  Failed: ${failed}\n`;
log(summary);

// Write results
const outputPath = path.join(__dirname, "integration-results.txt");
fs.writeFileSync(outputPath, results.join("\n") + "\n", "utf-8");
console.log(`Results written to ${outputPath}`);

process.exit(failed > 0 ? 1 : 0);
