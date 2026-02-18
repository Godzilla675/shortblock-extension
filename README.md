# ShortBlock

Short-form video is designed to keep you scrolling. YouTube Shorts, Instagram Reels, TikTok, Reddit's video feed — they're all engineered to eat your time and melt your attention span. ShortBlock removes that content from your browser so you can actually focus on what you opened the tab to do in the first place.

It's a simple Chrome extension. Install it, and the brainrot disappears.

## What it does

- Hides Shorts, Reels, Clips, and other short-form video content from feeds, sidebars, and search results
- Blocks direct navigation to short-form URLs (like `youtube.com/shorts/...`) with a "Content Blocked" page
- Lets you toggle blocking per platform — keep YouTube blocked but leave Instagram alone, or vice versa
- Shows a counter of how many elements it's blocked so you can see how much garbage you're not seeing
- Has a Focus Mode timer (1–180 min) that locks everything on so you can't talk yourself out of it mid-session
- Doesn't collect any data, doesn't phone home, doesn't do anything creepy

## Supported platforms

| Platform    | What gets blocked                |
|-------------|----------------------------------|
| YouTube     | Shorts                           |
| Instagram   | Reels                            |
| Facebook    | Reels, Watch                     |
| TikTok      | The whole site                   |
| Twitter / X | Immersive video viewer           |
| Snapchat    | Spotlight, Discover              |
| Reddit      | Watch (vertical video feed)      |
| LinkedIn    | Short-form video, Video tab      |
| Pinterest   | Watch, Idea Pins                 |
| Twitch      | Clips                            |

## Install

### From source (all Chromium browsers)

1. Download or clone this repo:
   ```
   git clone https://github.com/Godzilla675/shortblock-extension.git
   ```
2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`
   - Vivaldi: `vivaldi://extensions`
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `shortblock-extension` folder you just downloaded.
5. Pin the ShortBlock icon in your toolbar and you're good to go.

### Updating

If you pull new changes or edit the code yourself, go back to the extensions page, hit **Reload** on the ShortBlock card, then refresh any social media tabs you have open.

## How to use

Click the ShortBlock icon in your toolbar. You'll see a toggle for each platform — flip them on or off as you like. There's also a Block All / Unblock All button if you want to go nuclear.

The badge on the icon shows how many elements have been blocked on your current tab.

For Focus Mode, set a timer and hit Start. While it's running, all blocking stays locked on and you can't disable it. When the timer ends, controls unlock automatically.

## Known limitations

- Social media sites change their layouts all the time. Selectors might temporarily miss some content or hide too much until they're updated.
- Different accounts, regions, and A/B tests can show different layouts, so coverage isn't always 100%.
- This only hides content in your browser — it doesn't change your account settings or recommendations.

## Troubleshooting

- **Hiding too much on a site?** Open the popup, toggle that platform off, and refresh the page.
- **Extension acting stale?** Go to the extensions page, click Reload on ShortBlock, then hard refresh the tab (Ctrl+Shift+R).
- **Settings feel stuck?** Toggle the platform off and back on, then reload the page.

## How it works

```mermaid
flowchart TD
    A[Browser loads a social media page] --> B[Content script injected]
    B --> C{Which platform?}
    C --> D[Load platform-specific selectors]
    D --> E[Scan DOM for short-form content]
    E --> F{Found anything?}
    F -- Yes --> G[Fade out & hide elements]
    G --> H[Update blocked count]
    H --> I[Send count to background script]
    I --> J[Badge updates on extension icon]
    F -- No --> K[Keep watching]

    L[MutationObserver] -- DOM changes --> E
    M[SPA navigation hook] -- Route change --> E

    N[User clicks extension icon] --> O[Popup opens]
    O --> P{Toggle platform on/off}
    P --> Q[Settings saved to chrome.storage.sync]
    Q --> R[Content script re-scans page]
    R --> E

    S[User navigates to shorts URL directly] --> T[Full-page block overlay shown]
```

## Technical stuff

Built on Manifest V3 with a service worker background script.Uses MutationObserver (200ms debounce) to catch dynamically loaded content, hooks into `pushState`/`replaceState`/`popstate` for SPA navigation, and uses CSS transitions to fade elements out smoothly instead of just yanking them from the page. Settings sync across devices via `chrome.storage.sync`.

Requires Chrome/Edge 105+ (or equivalent Chromium browser) for CSS `:has()` support.

### Project structure

```
shortblock-extension/
├── manifest.json          # Extension manifest (MV3)
├── background.js          # Service worker
├── content/
│   ├── blocker.js         # Core blocking engine
│   ├── styles.css         # Styles for hidden elements and overlays
│   └── platforms/         # Per-platform selector definitions
├── popup/
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── icons/
└── tests/
```

## Contributing

1. Fork the repo
2. Make a branch: `git checkout -b my-thing`
3. Make your changes, run `cd tests && node run-tests.js`
4. Open a PR

Platform selectors live in `content/blocker.js` under `PLATFORM_CONFIGS`. The files in `content/platforms/` document the research behind each set of selectors.

## License

MIT
