// ShortBlock – MV3 Background Service Worker

const PLATFORMS = [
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

const platformKey = (id) => `platform_${id}`;
const FOCUS_MODE_ACTIVE_KEY = "focus_mode_active";
const FOCUS_MODE_UNTIL_KEY = "focus_mode_until";
const FOCUS_MODE_DURATION_KEY = "focus_mode_duration_minutes";
const FOCUS_MODE_ALARM_NAME = "focusModeEnd";

function storageGet(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(keys, (data) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(data);
    });
  });
}

function storageSet(values) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.set(values, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve();
    });
  });
}

function clearAlarm(name) {
  return new Promise((resolve) => {
    chrome.alarms.clear(name, () => resolve());
  });
}

async function clearFocusModeState() {
  await clearAlarm(FOCUS_MODE_ALARM_NAME);
  await storageSet({
    [FOCUS_MODE_ACTIVE_KEY]: false,
    [FOCUS_MODE_UNTIL_KEY]: 0,
    [FOCUS_MODE_DURATION_KEY]: 0,
  });
}

async function getNormalizedFocusModeState() {
  const data = await storageGet({
    [FOCUS_MODE_ACTIVE_KEY]: false,
    [FOCUS_MODE_UNTIL_KEY]: 0,
    [FOCUS_MODE_DURATION_KEY]: 0,
  });
  const active = Boolean(data[FOCUS_MODE_ACTIVE_KEY]);
  const until = Number(data[FOCUS_MODE_UNTIL_KEY]) || 0;
  const now = Date.now();

  if (!active || !until || until <= now) {
    if (active || until || Number(data[FOCUS_MODE_DURATION_KEY]) > 0) {
      await clearFocusModeState();
    }
    return { active: false, until: null, remainingMs: 0 };
  }

  return {
    active: true,
    until,
    remainingMs: until - now,
  };
}

async function ensureFocusModeAlarm() {
  const state = await getNormalizedFocusModeState();
  await clearAlarm(FOCUS_MODE_ALARM_NAME);
  if (state.active && state.until) {
    chrome.alarms.create(FOCUS_MODE_ALARM_NAME, { when: state.until });
  }
}

async function startFocusMode(minutesRaw) {
  const minutes = Number(minutesRaw);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    return { success: false, error: "invalid_minutes" };
  }

  const until = Date.now() + minutes * 60 * 1000;
  const update = {
    [FOCUS_MODE_ACTIVE_KEY]: true,
    [FOCUS_MODE_UNTIL_KEY]: until,
    [FOCUS_MODE_DURATION_KEY]: minutes,
  };

  for (const p of PLATFORMS) {
    update[platformKey(p)] = true;
  }

  await storageSet(update);
  await clearAlarm(FOCUS_MODE_ALARM_NAME);
  chrome.alarms.create(FOCUS_MODE_ALARM_NAME, { when: until });

  return {
    success: true,
    active: true,
    until,
    remainingMs: Math.max(0, until - Date.now()),
  };
}

async function handleSettingsChanged(platform, enabled) {
  if (!PLATFORMS.includes(platform)) {
    return { success: false, error: "invalid_platform" };
  }

  if (enabled === false) {
    const focusState = await getNormalizedFocusModeState();
    if (focusState.active) {
      await storageSet({ [platformKey(platform)]: true });
      return { success: false, locked: true, ...focusState };
    }
  }

  return { success: true };
}

// ---------------------------------------------------------------------------
// 1. Install / Update handler
// ---------------------------------------------------------------------------
chrome.runtime.onInstalled.addListener((details) => {
  const defaults = {
    blocked_count_total: 0,
    [FOCUS_MODE_ACTIVE_KEY]: false,
    [FOCUS_MODE_UNTIL_KEY]: 0,
    [FOCUS_MODE_DURATION_KEY]: 0,
  };
  for (const p of PLATFORMS) {
    defaults[platformKey(p)] = true;
    defaults[`blocked_count_${p}`] = 0;
  }

  chrome.storage.sync.get(Object.keys(defaults), (existing) => {
    if (chrome.runtime.lastError) {
      console.warn("[ShortBlock] Failed to load default settings:", chrome.runtime.lastError.message);
      return;
    }

    const toSet = {};
    for (const [key, value] of Object.entries(defaults)) {
      if (existing[key] === undefined) {
        toSet[key] = value;
      }
    }

    if (Object.keys(toSet).length > 0) {
      chrome.storage.sync.set(toSet, () => {
        if (chrome.runtime.lastError) {
          console.warn("[ShortBlock] Failed to save default settings:", chrome.runtime.lastError.message);
        }
      });
    }
  });

  ensureFocusModeAlarm().catch((error) => {
    console.warn("[ShortBlock] Failed to initialize focus mode alarm:", error.message);
  });

  if (details.reason === "install") {
    console.log("[ShortBlock] Extension installed – welcome!");
  } else if (details.reason === "update") {
    console.log(`[ShortBlock] Updated to v${chrome.runtime.getManifest().version}`);
  }
});

chrome.runtime.onStartup.addListener(() => {
  ensureFocusModeAlarm().catch((error) => {
    console.warn("[ShortBlock] Failed to restore focus mode alarm:", error.message);
  });
});

// ---------------------------------------------------------------------------
// 2. Badge helpers
// ---------------------------------------------------------------------------
function formatCount(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

async function updateBadge(count, tabId) {
  try {
    const text = count > 0 ? formatCount(count) : "";
    const target = tabId ? { tabId } : {};
    await chrome.action.setBadgeText({ text, ...target });
    await chrome.action.setBadgeBackgroundColor({ color: "#e94560", ...target });
  } catch {
    // Tab may have been closed – ignore
  }
}

// ---------------------------------------------------------------------------
// 3. Message handling
// ---------------------------------------------------------------------------
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  switch (message.type) {
    case "updateBadge": {
      const tabId = sender.tab?.id;
      const count = Number(message.count) || 0;
      updateBadge(count, tabId);
      sendResponse({ success: true });
      return false;
    }

    case "startFocusMode": {
      startFocusMode(message.minutes)
        .then(sendResponse)
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;
    }

    case "getFocusModeState": {
      getNormalizedFocusModeState()
        .then((state) => sendResponse({ success: true, ...state }))
        .catch((error) => sendResponse({ success: false, error: error.message, active: false, until: null, remainingMs: 0 }));
      return true;
    }

    case "settingsChanged": {
      handleSettingsChanged(message.platform, message.enabled)
        .then(sendResponse)
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;
    }

    default:
      return false;
  }
});

// ---------------------------------------------------------------------------
// 4. Focus mode enforcement
// ---------------------------------------------------------------------------
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return;

  const keysToRestore = [];
  for (const [key, value] of Object.entries(changes)) {
    if (!key.startsWith("platform_")) continue;
    if (value.newValue === false) {
      keysToRestore.push(key);
    }
  }

  if (keysToRestore.length === 0) return;

  getNormalizedFocusModeState()
    .then((focusState) => {
      if (!focusState.active) return;
      const update = {};
      keysToRestore.forEach((key) => {
        update[key] = true;
      });
      return storageSet(update);
    })
    .catch((error) => {
      console.warn("[ShortBlock] Failed to enforce focus mode lock:", error.message);
    });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm?.name !== FOCUS_MODE_ALARM_NAME) return;
  clearFocusModeState().catch((error) => {
    console.warn("[ShortBlock] Failed to clear focus mode:", error.message);
  });
});

ensureFocusModeAlarm().catch((error) => {
  console.warn("[ShortBlock] Failed to sync focus mode on boot:", error.message);
});

// ---------------------------------------------------------------------------
// 5. Tab management – reset badge on navigation
// ---------------------------------------------------------------------------
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading" && changeInfo.url) {
    updateBadge(0, tabId);
  }
});
