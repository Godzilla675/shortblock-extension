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

const FOCUS_MODE_DURATION_KEY = "focus_mode_duration_minutes";
const DEFAULT_FOCUS_MINUTES = 25;

const platformKey = (id) => `platform_${id}`;
const countKey = (id) => `blocked_count_${id}`;

let focusModeState = { active: false, until: null, remainingMs: 0 };
let focusCountdownInterval = null;

let focusMinutesInput = null;
let focusStartButton = null;
let focusStatusEl = null;

function formatNumber(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        console.warn("[ShortBlock] Message failed:", chrome.runtime.lastError.message);
        resolve({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { success: false });
    });
  });
}

function isFocusModeLocked() {
  return Boolean(focusModeState.active && focusModeState.until && focusModeState.until > Date.now());
}

function setFocusStatus(text, isActive = false) {
  if (!focusStatusEl) return;
  focusStatusEl.textContent = text;
  focusStatusEl.classList.toggle("is-active", isActive);
}

function stopFocusCountdown() {
  if (focusCountdownInterval) {
    clearInterval(focusCountdownInterval);
    focusCountdownInterval = null;
  }
}

function updateFocusCountdownText() {
  if (!isFocusModeLocked()) return false;
  const remaining = Math.max(0, focusModeState.until - Date.now());
  setFocusStatus(`Focus mode active · ${formatCountdown(remaining)} remaining`, true);
  return remaining > 0;
}

async function refreshFocusModeState() {
  const response = await sendMessage({ type: "getFocusModeState" });

  if (response && response.success && response.active && Number(response.until) > Date.now()) {
    focusModeState = {
      active: true,
      until: Number(response.until),
      remainingMs: Math.max(0, Number(response.remainingMs) || 0),
    };
  } else {
    focusModeState = { active: false, until: null, remainingMs: 0 };
  }

  applyFocusModeLockUI();
}

function startFocusCountdown() {
  stopFocusCountdown();
  if (!isFocusModeLocked()) return;

  updateFocusCountdownText();
  focusCountdownInterval = setInterval(() => {
    if (!updateFocusCountdownText()) {
      stopFocusCountdown();
      refreshFocusModeState().catch(() => {});
    }
  }, 1000);
}

function applyFocusModeLockUI() {
  const locked = isFocusModeLocked();

  PLATFORMS.forEach((p) => {
    const toggle = document.getElementById(`toggle-${p}`);
    if (toggle) toggle.disabled = locked;
  });

  const blockAllBtn = document.getElementById("btn-block-all");
  const unblockAllBtn = document.getElementById("btn-unblock-all");
  if (blockAllBtn) blockAllBtn.disabled = locked;
  if (unblockAllBtn) unblockAllBtn.disabled = locked;

  if (focusMinutesInput) focusMinutesInput.disabled = locked;
  if (focusStartButton) {
    focusStartButton.disabled = locked;
    focusStartButton.textContent = locked ? "Active" : "Start";
  }

  if (locked) {
    startFocusCountdown();
  } else {
    stopFocusCountdown();
    setFocusStatus("Focus mode is off.");
  }
}

function showLockMessage() {
  if (!isFocusModeLocked()) return;
  const remaining = Math.max(0, focusModeState.until - Date.now());
  setFocusStatus(`Focus mode lock active · ${formatCountdown(remaining)} remaining`, true);
}

function normalizeFocusMinutes(value) {
  const minutes = Number(value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    return DEFAULT_FOCUS_MINUTES;
  }
  return minutes;
}

function loadSettings() {
  const keys = {};
  PLATFORMS.forEach((p) => {
    keys[platformKey(p)] = true;
    keys[countKey(p)] = 0;
  });
  keys["blocked_count_total"] = 0;
  keys[FOCUS_MODE_DURATION_KEY] = DEFAULT_FOCUS_MINUTES;

  return new Promise((resolve) => {
    chrome.storage.sync.get(keys, (data) => {
      if (chrome.runtime.lastError) {
        console.warn("[ShortBlock] Failed to load settings:", chrome.runtime.lastError.message);
        resolve();
        return;
      }

      PLATFORMS.forEach((p) => {
        const toggle = document.getElementById(`toggle-${p}`);
        if (toggle) toggle.checked = Boolean(data[platformKey(p)]);

        const countEl = document.getElementById(`count-${p}`);
        if (countEl) countEl.textContent = `${formatNumber(data[countKey(p)])} blocked`;
      });

      const totalEl = document.getElementById("total-blocked");
      if (totalEl) totalEl.textContent = formatNumber(data["blocked_count_total"]);

      if (focusMinutesInput) {
        focusMinutesInput.value = String(normalizeFocusMinutes(data[FOCUS_MODE_DURATION_KEY]));
      }

      resolve();
    });
  });
}

async function savePlatform(platform, enabled) {
  if (enabled === false && isFocusModeLocked()) {
    const toggle = document.getElementById(`toggle-${platform}`);
    if (toggle) toggle.checked = true;
    showLockMessage();
    return;
  }

  const response = await sendMessage({
    type: "settingsChanged",
    platform,
    enabled,
  });

  if (response?.locked) {
    const toggle = document.getElementById(`toggle-${platform}`);
    if (toggle) toggle.checked = true;
    focusModeState = {
      active: true,
      until: Number(response.until) || focusModeState.until,
      remainingMs: Math.max(0, Number(response.remainingMs) || 0),
    };
    applyFocusModeLockUI();
    showLockMessage();
    return;
  }

  if (response?.success) {
    chrome.storage.sync.set({ [platformKey(platform)]: enabled }, () => {
      if (chrome.runtime.lastError) {
        console.warn("[ShortBlock] Failed to save setting:", chrome.runtime.lastError.message);
      }
    });
  }
}

async function setAll(enabled) {
  if (enabled === false && isFocusModeLocked()) {
    PLATFORMS.forEach((p) => {
      const toggle = document.getElementById(`toggle-${p}`);
      if (toggle) toggle.checked = true;
    });
    showLockMessage();
    return;
  }

  const update = {};
  PLATFORMS.forEach((p) => {
    update[platformKey(p)] = enabled;
    if (enabled === true) {
      const toggle = document.getElementById(`toggle-${p}`);
      if (toggle) toggle.checked = true;
    }
  });

  const responses = await Promise.all(
    PLATFORMS.map((p) => sendMessage({ type: "settingsChanged", platform: p, enabled }))
  );

  const lockResponse = responses.find((r) => r?.locked);
  if (lockResponse) {
    focusModeState = {
      active: true,
      until: Number(lockResponse.until) || focusModeState.until,
      remainingMs: Math.max(0, Number(lockResponse.remainingMs) || 0),
    };
    applyFocusModeLockUI();
    PLATFORMS.forEach((p) => {
      const toggle = document.getElementById(`toggle-${p}`);
      if (toggle) toggle.checked = true;
    });
    showLockMessage();
    return;
  }

  PLATFORMS.forEach((p) => {
    const toggle = document.getElementById(`toggle-${p}`);
    if (toggle) toggle.checked = enabled;
  });

  chrome.storage.sync.set(update, () => {
    if (chrome.runtime.lastError) {
      console.warn("[ShortBlock] Failed to save settings:", chrome.runtime.lastError.message);
    }
  });
}

async function startFocusMode() {
  const minutes = Number(focusMinutesInput?.value);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    setFocusStatus("Enter whole minutes from 1 to 180.");
    return;
  }

  const response = await sendMessage({ type: "startFocusMode", minutes });
  if (!response?.success) {
    setFocusStatus("Could not start focus mode.");
    return;
  }

  focusModeState = {
    active: true,
    until: Number(response.until) || Date.now(),
    remainingMs: Math.max(0, Number(response.remainingMs) || 0),
  };
  applyFocusModeLockUI();
}

// -- Listen for storage changes (real-time updates) --------
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;

  let refreshFocusState = false;

  PLATFORMS.forEach((p) => {
    const ck = countKey(p);
    if (changes[ck]) {
      const countEl = document.getElementById(`count-${p}`);
      if (countEl) countEl.textContent = `${formatNumber(changes[ck].newValue)} blocked`;
    }

    const pk = platformKey(p);
    if (changes[pk]) {
      const toggle = document.getElementById(`toggle-${p}`);
      if (toggle) toggle.checked = Boolean(changes[pk].newValue);
    }
  });

  if (changes["blocked_count_total"]) {
    const totalEl = document.getElementById("total-blocked");
    if (totalEl) totalEl.textContent = formatNumber(changes["blocked_count_total"].newValue);
  }

  if (changes[FOCUS_MODE_DURATION_KEY] && focusMinutesInput && !isFocusModeLocked()) {
    focusMinutesInput.value = String(normalizeFocusMinutes(changes[FOCUS_MODE_DURATION_KEY].newValue));
  }

  if (changes["focus_mode_active"] || changes["focus_mode_until"]) {
    refreshFocusState = true;
  }

  if (refreshFocusState) {
    refreshFocusModeState().catch(() => {});
  }
});

// -- Init -------------------------------------------------
document.addEventListener("DOMContentLoaded", async () => {
  try {
  focusMinutesInput = document.getElementById("focus-minutes");
  focusStartButton = document.getElementById("btn-start-focus");
  focusStatusEl = document.getElementById("focus-status");

  await loadSettings();
  await refreshFocusModeState();

  PLATFORMS.forEach((p) => {
    const toggle = document.getElementById(`toggle-${p}`);
    if (toggle) {
      toggle.addEventListener("change", () => {
        savePlatform(p, toggle.checked).catch(() => {});
      });
    }
  });

  const blockAllButton = document.getElementById("btn-block-all");
  if (blockAllButton) {
    blockAllButton.addEventListener("click", () => setAll(true).catch(() => {}));
  }

  const unblockAllButton = document.getElementById("btn-unblock-all");
  if (unblockAllButton) {
    unblockAllButton.addEventListener("click", () => setAll(false).catch(() => {}));
  }

  if (focusStartButton) {
    focusStartButton.addEventListener("click", () => startFocusMode().catch(() => {}));
  }
  } catch (err) {
    console.warn("[ShortBlock] Popup init error:", err);
  }
});

window.addEventListener("unload", stopFocusCountdown);
