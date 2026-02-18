/**
 * ShortBlock Test Helpers
 * Minimal test framework + mock utilities for testing a Chromium MV3 extension.
 */

// ─── Minimal Test Framework ───────────────────────────────────────────────────

let _suiteCount = 0;
let _passCount = 0;
let _failCount = 0;
let _currentSuite = "";
const _failures = [];

function describe(name, fn) {
  _currentSuite = name;
  _suiteCount++;
  console.log(`\n  📦 ${name}`);
  fn();
}

function it(name, fn) {
  try {
    fn();
    _passCount++;
    console.log(`    ✅ ${name}`);
  } catch (err) {
    _failCount++;
    const msg = `    ❌ ${name}\n       ${err.message}`;
    console.log(msg);
    _failures.push({ suite: _currentSuite, test: name, error: err.message });
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

assert.equal = (actual, expected, msg) => {
  if (actual !== expected)
    throw new Error(msg || `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};

assert.deepEqual = (actual, expected, msg) => {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(msg || `Expected ${b}, got ${a}`);
};

assert.ok = (val, msg) => {
  if (!val) throw new Error(msg || `Expected truthy, got ${JSON.stringify(val)}`);
};

assert.throws = (fn, msg) => {
  let threw = false;
  try { fn(); } catch { threw = true; }
  if (!threw) throw new Error(msg || "Expected function to throw");
};

assert.notOk = (val, msg) => {
  if (val) throw new Error(msg || `Expected falsy, got ${JSON.stringify(val)}`);
};

assert.includes = (arr, item, msg) => {
  if (!arr.includes(item))
    throw new Error(msg || `Expected array to include ${JSON.stringify(item)}`);
};

assert.greaterThan = (a, b, msg) => {
  if (!(a > b)) throw new Error(msg || `Expected ${a} > ${b}`);
};

assert.match = (str, regex, msg) => {
  if (!regex.test(str)) throw new Error(msg || `Expected "${str}" to match ${regex}`);
};

function getResults() {
  return { suites: _suiteCount, passed: _passCount, failed: _failCount, failures: _failures };
}

function resetResults() {
  _suiteCount = 0;
  _passCount = 0;
  _failCount = 0;
  _failures.length = 0;
}

// ─── Chrome API Mocks ────────────────────────────────────────────────────────

function createChromeStorageMock() {
  let store = {};
  return {
    _store: store,
    _listeners: [],
    sync: {
      get(keysOrDefaults, callback) {
        const result = {};
        if (Array.isArray(keysOrDefaults)) {
          for (const k of keysOrDefaults) {
            if (k in store) result[k] = store[k];
          }
        } else if (typeof keysOrDefaults === "object") {
          for (const [k, def] of Object.entries(keysOrDefaults)) {
            result[k] = k in store ? store[k] : def;
          }
        }
        if (callback) callback(result);
        return result;
      },
      set(items, callback) {
        const changes = {};
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: store[k], newValue: v };
          store[k] = v;
        }
        // Fire onChanged listeners
        for (const listener of store._parentMock?._listeners || []) {
          listener(changes, "sync");
        }
        if (callback) callback();
      },
      remove(keys, callback) {
        const arr = Array.isArray(keys) ? keys : [keys];
        for (const k of arr) delete store[k];
        if (callback) callback();
      },
      clear(callback) {
        for (const k of Object.keys(store)) {
          if (!k.startsWith("_")) delete store[k];
        }
        if (callback) callback();
      },
    },
    onChanged: {
      addListener(fn) {
        store._parentMock = store._parentMock || { _listeners: [] };
        store._parentMock._listeners.push(fn);
      },
      removeListener(fn) {
        if (store._parentMock) {
          store._parentMock._listeners = store._parentMock._listeners.filter((l) => l !== fn);
        }
      },
    },
    _reset() {
      const listeners = store._parentMock?._listeners || [];
      store = {};
      store._parentMock = { _listeners: listeners };
      this._store = store;
      this.sync._resetStore && this.sync._resetStore();
      // Re-bind the closure
      const s = store;
      this.sync.get = function (keysOrDefaults, callback) {
        const result = {};
        if (Array.isArray(keysOrDefaults)) {
          for (const k of keysOrDefaults) {
            if (k in s) result[k] = s[k];
          }
        } else if (typeof keysOrDefaults === "object") {
          for (const [k, def] of Object.entries(keysOrDefaults)) {
            result[k] = k in s ? s[k] : def;
          }
        }
        if (callback) callback(result);
        return result;
      };
      this.sync.set = function (items, callback) {
        const changes = {};
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: s[k], newValue: v };
          s[k] = v;
        }
        for (const listener of s._parentMock?._listeners || []) {
          listener(changes, "sync");
        }
        if (callback) callback();
      };
    },
  };
}

function createChromeRuntimeMock() {
  const listeners = { onInstalled: [], onMessage: [] };
  let lastMessage = null;
  return {
    _listeners: listeners,
    _lastMessage: () => lastMessage,
    onInstalled: {
      addListener(fn) { listeners.onInstalled.push(fn); },
    },
    onMessage: {
      addListener(fn) { listeners.onMessage.push(fn); },
    },
    sendMessage(msg, callback) {
      lastMessage = msg;
      if (callback) callback({ success: true });
    },
    getManifest() {
      return { version: "1.0.0" };
    },
  };
}

function createChromeTabsMock() {
  const listeners = { onUpdated: [] };
  let tabs = [];
  return {
    _listeners: listeners,
    _setTabs(t) { tabs = t; },
    onUpdated: {
      addListener(fn) { listeners.onUpdated.push(fn); },
    },
    query(filter, callback) {
      if (callback) callback(tabs);
      return Promise.resolve(tabs);
    },
    sendMessage(tabId, msg) {
      return Promise.resolve();
    },
  };
}

function createChromeActionMock() {
  let badgeText = "";
  let badgeColor = "";
  return {
    _getBadgeText: () => badgeText,
    _getBadgeColor: () => badgeColor,
    setBadgeText(opts) {
      badgeText = opts.text;
      return Promise.resolve();
    },
    setBadgeBackgroundColor(opts) {
      badgeColor = opts.color;
      return Promise.resolve();
    },
  };
}

function createFullChromeMock() {
  return {
    storage: createChromeStorageMock(),
    runtime: createChromeRuntimeMock(),
    tabs: createChromeTabsMock(),
    action: createChromeActionMock(),
  };
}

// ─── Minimal DOM Mock ─────────────────────────────────────────────────────────

function createDOMMock() {
  const elements = new Map();
  let idCounter = 0;

  class MockElement {
    constructor(tag) {
      this._tag = tag;
      this._id = "";
      this._classes = new Set();
      this._attrs = {};
      this._children = [];
      this._listeners = {};
      this._innerHTML = "";
      this._textContent = "";
      this._parent = null;
      this._uid = ++idCounter;
    }

    get id() { return this._id; }
    set id(v) { this._id = v; }

    get innerHTML() { return this._innerHTML; }
    set innerHTML(v) { this._innerHTML = v; }

    get textContent() { return this._textContent; }
    set textContent(v) { this._textContent = v; }

    get classList() {
      const self = this;
      return {
        add(c) { self._classes.add(c); },
        remove(c) { self._classes.delete(c); },
        contains(c) { return self._classes.has(c); },
        toggle(c) {
          if (self._classes.has(c)) { self._classes.delete(c); return false; }
          self._classes.add(c); return true;
        },
      };
    }

    getAttribute(name) { return this._attrs[name] ?? null; }
    setAttribute(name, value) { this._attrs[name] = value; }
    removeAttribute(name) { delete this._attrs[name]; }
    hasAttribute(name) { return name in this._attrs; }

    addEventListener(type, fn) {
      if (!this._listeners[type]) this._listeners[type] = [];
      this._listeners[type].push(fn);
    }

    appendChild(child) {
      this._children.push(child);
      child._parent = this;
      return child;
    }

    remove() {
      if (this._parent) {
        this._parent._children = this._parent._children.filter((c) => c !== this);
      }
    }

    querySelectorAll(_selector) { return []; }
    querySelector(_selector) { return null; }
  }

  const byId = {};

  const document = {
    _elements: byId,
    createElement(tag) {
      return new MockElement(tag);
    },
    getElementById(id) {
      return byId[id] || null;
    },
    querySelectorAll(_selector) { return []; },
    querySelector(_selector) { return null; },
    addEventListener(type, fn) {},
    documentElement: new MockElement("html"),
    body: new MockElement("body"),
    _registerElement(id, el) {
      el._id = id;
      byId[id] = el;
    },
  };

  return { document, MockElement };
}

// ─── Extract PLATFORM_CONFIGS from blocker.js ─────────────────────────────────

function extractPlatformConfigs(blockerSource) {
  // Extract the PLATFORM_CONFIGS object by finding it and evaluating in sandbox
  const startMarker = "const PLATFORM_CONFIGS = {";
  const startIdx = blockerSource.indexOf(startMarker);
  if (startIdx === -1) throw new Error("Could not find PLATFORM_CONFIGS in source");

  // Find the matching closing brace
  let depth = 0;
  let i = blockerSource.indexOf("{", startIdx);
  const start = i;
  for (; i < blockerSource.length; i++) {
    if (blockerSource[i] === "{") depth++;
    else if (blockerSource[i] === "}") {
      depth--;
      if (depth === 0) break;
    }
  }

  const configStr = blockerSource.substring(start, i + 1);
  // Evaluate in a safe context
  const fn = new Function(`return ${configStr}`);
  return fn();
}

// ─── Extract functions from blocker.js IIFE ───────────────────────────────────

function createBlockerSandbox(blockerSource, overrides = {}) {
  const { document: mockDoc, MockElement } = createDOMMock();
  const chromeMock = createFullChromeMock();

  // Create a sandbox with all needed globals
  const sandbox = {
    document: overrides.document || mockDoc,
    chrome: overrides.chrome || chromeMock,
    location: overrides.location || { hostname: "www.youtube.com", pathname: "/", href: "https://www.youtube.com/", origin: "https://www.youtube.com" },
    history: overrides.history || { pushState: () => {}, replaceState: () => {}, length: 2, back: () => {} },
    window: overrides.window || { addEventListener: () => {} },
    console: { log: () => {}, warn: () => {}, error: () => {} },
    setTimeout: overrides.setTimeout || setTimeout,
    clearTimeout: overrides.clearTimeout || clearTimeout,
    MutationObserver: overrides.MutationObserver || class {
      constructor(cb) { this._cb = cb; }
      observe() {}
      disconnect() {}
    },
  };

  return { sandbox, chromeMock, mockDoc, MockElement };
}

// ─── CSS Selector Validation ──────────────────────────────────────────────────

function isValidCSSSelector(selector) {
  // Basic validation: check for common CSS selector patterns
  // This catches obvious errors without needing a full DOM
  if (typeof selector !== "string" || selector.trim() === "") return false;

  // Check for balanced brackets
  const brackets = { "[": "]", "(": ")" };
  const stack = [];
  let inQuote = false;
  let quoteChar = "";

  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (inQuote) {
      if (ch === quoteChar && selector[i - 1] !== "\\") inQuote = false;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = true;
      quoteChar = ch;
      continue;
    }
    if (ch in brackets) {
      stack.push(brackets[ch]);
    } else if (ch === "]" || ch === ")") {
      if (stack.length === 0 || stack[stack.length - 1] !== ch) return false;
      stack.pop();
    }
  }

  if (stack.length !== 0) return false;
  if (inQuote) return false;

  // Reject empty selectors or ones that are just whitespace
  if (selector.replace(/\s/g, "") === "") return false;

  return true;
}

module.exports = {
  describe,
  it,
  assert,
  getResults,
  resetResults,
  createChromeStorageMock,
  createChromeRuntimeMock,
  createChromeTabsMock,
  createChromeActionMock,
  createFullChromeMock,
  createDOMMock,
  extractPlatformConfigs,
  createBlockerSandbox,
  isValidCSSSelector,
};
