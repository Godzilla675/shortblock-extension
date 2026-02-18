# 🛡️ ShortBlock

**Take back your attention.** ShortBlock is a Chromium browser extension that blocks short-form video content (Shorts, Reels, Clips, etc.) across all major social media platforms.

## ✨ Features

- **Block short-form videos** — hides Shorts, Reels, Clips, and other addictive short-form content from feeds, sidebars, search results, and navigation menus.
- **Full-page blocking** — navigating directly to a short-form URL (e.g. `youtube.com/shorts/...`) shows a polished "Content Blocked" overlay instead.
- **Per-platform toggles** — enable or disable blocking for each platform independently.
- **Block All / Unblock All** — one-click bulk control from the popup.
- **Live blocked count** — badge counter and per-platform stats show how much content has been blocked.
- **Smooth animations** — elements fade out gracefully instead of disappearing abruptly, preventing layout shifts.
- **SPA-aware** — detects client-side navigation on single-page apps so dynamically loaded content is always caught.
- **Zero permissions abuse** — only requests `storage`, `tabs`, and `alarms` (used only to end Focus Mode timers reliably). No data collection, no analytics.

## 🌐 Supported Platforms

| Platform       | Content Blocked                    |
|----------------|------------------------------------|
| YouTube        | Shorts                             |
| Instagram      | Reels                              |
| Facebook       | Reels, Watch                       |
| TikTok         | Entire site (all short-form)       |
| Twitter / X    | Immersive video viewer             |
| Snapchat       | Spotlight, Discover                |
| Reddit         | Watch (vertical video feed)        |
| LinkedIn       | Short-form video, Video tab        |
| Pinterest      | Watch, Idea Pins                   |
| Twitch         | Clips                              |

ShortBlock currently supports 10 major platforms on Chromium browsers, with strongest coverage on public feeds and common navigation paths.

## 📦 Install or Reload (Chromium)

1. Clone or download this repository.
2. Open your browser extensions page:
   - Chrome: **`chrome://extensions/`**
   - Edge: **`edge://extensions/`**
   - Brave: **`brave://extensions/`**
   - Opera: **`opera://extensions/`**
   - Vivaldi: **`vivaldi://extensions/`**
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `shortblock-extension` folder.
5. The 🛡️ ShortBlock icon will appear in your browser toolbar.
6. After code or selector updates, click **Reload** on the ShortBlock card, then refresh open social tabs.

## 🚀 How to Use

1. Click the **ShortBlock** icon in the toolbar to open the popup.
2. Each supported platform has a **toggle switch** — turn blocking on or off per platform.
3. Use **Block All** to enable blocking on every platform at once.
4. Use **Unblock All** to disable all blocking.
5. The **badge counter** on the icon shows how many elements have been blocked on the current tab.
6. Per-platform blocked counts are displayed in the popup.
7. In **Focus Mode**, enter a duration (1–180 minutes) and click **Start** to begin the timer lock.
8. While the timer is active, platform toggles and **Block All / Unblock All** stay locked on.
9. When the timer expires, the lock auto-clears and controls are enabled again.

## ⚠️ Known Limitations (Expected)

- Social platforms change DOM structure often; selectors can temporarily miss or overmatch content until updated.
- Logged-in, logged-out, and A/B-tested layouts can behave differently, so blocking coverage may vary by account or region.
- ShortBlock hides elements locally in your browser; it does not change your account settings or platform recommendations.

## 🛠️ Troubleshooting

- **Overblocking on one site**: open the popup and disable that platform (or click **Unblock All**), then refresh the tab.
- **Stale extension cache/old behavior**: open the extensions page, click **Reload** for ShortBlock, then hard refresh the tab (`Ctrl+Shift+R`).
- **YouTube recommendations still hidden after reload**: if the extension was stale before you reloaded it, hard refresh YouTube one more time (`Ctrl+Shift+R`) or open a new Home tab so updated selectors apply.
- **Settings seem stuck**: toggle the platform off/on once, then reload the page to force a fresh content-script run.

## 📸 Screenshots

<!-- Add screenshots here -->
<!-- ![Popup UI](screenshots/popup.png) -->
<!-- ![Blocked Overlay](screenshots/overlay.png) -->

## 🔧 Technical Details

- **Manifest Version 3** — uses a service worker for background tasks (no persistent background page).
- **MutationObserver** — watches for DOM changes with a 200ms debounce to catch dynamically loaded content without impacting performance.
- **SPA Navigation Hooks** — intercepts `history.pushState`, `history.replaceState`, and `popstate` events for client-side routing detection.
- **CSS-based hiding** — uses opacity/max-height transitions for smooth collapse animations instead of abrupt `display: none`.
- **chrome.storage.sync** — persists settings and blocked counts across browser sessions and synced devices.
- **Content Security** — wrapped in an IIFE to prevent global namespace pollution; all error paths handled gracefully.

### Architecture

```
shortblock-extension/
├── manifest.json              # MV3 manifest
├── background.js              # Service worker (badge, messaging, install)
├── content/
│   ├── blocker.js             # Core blocking engine (platform detection,
│   │                          #   DOM scanning, overlay, MutationObserver)
│   ├── styles.css             # Hidden-element & overlay styles
│   └── platforms/             # Per-platform selector research
│       ├── youtube.js
│       ├── instagram.js
│       ├── facebook.js
│       ├── tiktok.js
│       ├── twitter.js
│       ├── snapchat.js
│       ├── reddit.js
│       ├── linkedin.js
│       ├── pinterest.js
│       └── twitch.js
├── popup/
│   ├── popup.html             # Popup UI
│   ├── popup.js               # Popup logic (toggles, stats, messaging)
│   └── popup.css              # Popup styles
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── tests/
    ├── run-tests.js           # Test runner
    ├── test-blocker-logic.js  # Blocker unit tests
    ├── test-selectors.js      # Selector validation tests
    ├── test-background.js     # Background script tests
    ├── test-storage.js        # Storage integration tests
    ├── test-integration.js    # End-to-end tests
    └── test-helpers.js        # Test utilities
```

### Browser Compatibility

Requires **Chrome/Edge 105+** (or equivalent Chromium-based browser) due to CSS `:has()` selector usage. Compatible with:

- Google Chrome 105+
- Microsoft Edge 105+
- Brave 1.45+
- Opera 91+
- Vivaldi 5.5+

## ✅ Release Checklist (Pre-Publish)

- [ ] Extension loads without errors in Chrome plus at least one other Chromium browser.
- [ ] Per-platform toggles and **Block All / Unblock All** work and persist after browser restart.
- [ ] Direct short-form URLs (example: `youtube.com/shorts/...`) show the block overlay.
- [ ] Quick smoke check completed on all supported platforms.
- [ ] `cd tests && node run-tests.js` passes.
- [ ] `manifest.json` version and icons are correct before packaging/publish.

## 🤝 Contributing

Contributions are welcome! To get started:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes and run the tests: `cd tests && node run-tests.js`
4. Commit your changes: `git commit -m "Add my feature"`
5. Push to your fork: `git push origin feature/my-feature`
6. Open a Pull Request.

### Development Tips

- Platform selectors are defined in `content/blocker.js` inside `PLATFORM_CONFIGS`. Reference files in `content/platforms/` document the research behind each selector.
- The MutationObserver debounce is set to 200ms — adjust in `DEBOUNCE_MS` if needed.
- Test with `cd tests && node run-tests.js` to verify changes.

## 📄 License

MIT
