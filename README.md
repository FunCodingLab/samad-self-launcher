# Samad Multi-Self Launcher

A lightweight, zero-dependency Chrome Extension (Manifest V3) that opens all of your preferred cafeterias ("Selfs") on **Samad** (`samad.app`) simultaneously in separate tabs, automatically selects each cafeteria inside the web app, navigates to your chosen week (next week by default), and permanently locks a custom title onto each tab.

## Table of Contents

1. [Why This Extension Exists](#why-this-extension-exists)

2. [Features](#features)

3. [Project Structure](#project-structure)

4. [Installation Guide (Ubuntu / Linux / Desktop Chrome)](#installation-guide-ubuntu--linux--desktop-chrome)

5. [Usage & Keyboard Shortcuts](#usage--keyboard-shortcuts)

6. [Configuration Guide](#configuration-guide)

7. [How Chrome Extensions Work (Simple Architecture Overview)](#how-chrome-extensions-work-simple-architecture-overview)

8. [File-by-File Breakdown](#file-by-file-breakdown)

9. [Troubleshooting](#troubleshooting)

## Why This Extension Exists

Samad is a Single Page Application (SPA). Selecting a cafeteria does not change the URL, which means you cannot simply bookmark different cafeterias and open them all at once. In addition, Samad dynamically overwrites the browser tab title, making it hard to tell tabs apart without manually renaming them every time.

This extension solves both problems in a single click while reusing your existing logged-in Chrome session.

## Features

* **One-Click Multi-Tab Launch:** Opens all enabled cafeterias in parallel inside your active Chrome window.

* **Persistent Tab Titles:** Uses a `MutationObserver` to lock your custom title on each tab so Samad cannot overwrite it.

* **Flexible Week Selection:** Opens **Next Week (`+1`)** by default, with a right-click context menu and shortcut to open for the **Current Week (`0`)**, **+2 Weeks (`+2`)**, or **Previous Week (`-1`)**.

* **Event-Driven Automation:** Waits for actual DOM updates instead of fragile hardcoded delays (`setTimeout`), ensuring reliability even on slow connections.

* **Smart Persian/Arabic Text Normalization:** Handles Arabic vs. Persian characters (`ي`/`ی`, `ك`/`ک`), zero-width non-joiners (half-spaces), Persian/Arabic numerals, and spacing around parentheses.

* **Pure Vanilla JS:** No Node.js, npm, or build tools required.

## Project Structure

```
samad-self-launcher/
├── manifest.json               # Extension blueprint, permissions, shortcuts, and entry points
├── README.md                   # Project documentation
├── config/
│   └── selfs.config.js         # User configuration (cafeterias, tab titles, default week)
├── shared/
│   ├── constants.js            # Shared selectors, keys, and message identifiers
│   └── text-normalizer.js      # Persian/Arabic text normalization & matching utilities
├── background/
│   └── service-worker.js       # Background controller for tab creation, menus, and state
└── content/
    ├── dom-observer.js         # Event-driven DOM waiting utility
    ├── title-locker.js         # Keeps custom tab titles locked permanently
    ├── week-navigator.js       # Shifts the meal schedule to the requested week
    └── self-selector.js        # Main page orchestrator that selects the target cafeteria

```

## Installation Guide (Ubuntu / Linux / Desktop Chrome)

1. **Place the project folder in a permanent location** (do not delete or move this folder after loading it into Chrome):

   ```
   mkdir -p ~/tools/samad-self-launcher
   
   ```

   Ensure all folders (`config/`, `shared/`, `background/`, `content/`) and `manifest.json` are inside `~/tools/samad-self-launcher`.

2. **Log in to Samad first:** Open `https://samad.app` in Chrome and sign in to your account so your session is active.

3. **Open Chrome Extensions Page:** Navigate to `chrome://extensions` in your Chrome address bar.

4. **Enable Developer Mode:** Toggle the **Developer mode** switch in the top-right corner of the page.

5. **Load the Extension:** Click **Load unpacked** (top-left) and select your `samad-self-launcher` folder.

6. **Pin the Extension (Recommended):** Click the puzzle-piece icon (Extensions) in Chrome's top toolbar and click the **Pin** icon next to **Samad Multi-Self Launcher** for one-click access.

> **Important:** Whenever you edit `config/selfs.config.js` or any code file, go back to `chrome://extensions` and click the **Reload** (circular arrow) button on the extension card to apply your changes.

## Usage & Keyboard Shortcuts

* **Left-click the extension icon:** Opens all configured cafeterias for **Next Week (`+1`)** (or whatever `defaultWeekOffset` is set to).

* **Right-click the extension icon:** Opens a quick menu to launch tabs for:

  * `Open for Next Week (+1) [Default]`

  * `Open for Current Week (0)`

  * `Open for +2 Weeks (+2)`

  * `Open for Previous Week (-1)`

* **Keyboard Shortcuts:**

  * `Alt + Shift + S` — Launch all configured cafeterias for the default week.

  * `Alt + Shift + C` — Launch all configured cafeterias for the current week.

  * *(You can customize these shortcuts anytime at `chrome://extensions/shortcuts`.)*

## Configuration Guide

All user settings live in a single file: **`config/selfs.config.js`**.

### 1. Configuring Cafeterias (`SELF_PRESETS`)

Each item in `SELF_PRESETS` represents one browser tab to open:

```
{
  selfName: "غذاخوری آزاد(برادران، ویونا)",
  tabTitle: "ویونا غذای روز",
  matchMode: "exact",
  enabled: true
}

```

| Property | Type | Description | 
| ----- | ----- | ----- | 
| `selfName` | `string` | The cafeteria name as displayed in Samad's selection modal. | 
| `tabTitle` | `string` | The custom title you want displayed on the Chrome tab. | 
| `matchMode` | `"exact" | "contains"` | Use `"exact"` when the full name is known (prevents accidental partial matches, e.g., distinguishing between two cafeterias containing "ویونا"). Use `"contains"` to match a unique substring. | 
| `enabled` | `boolean` | Set to `true` to open this cafeteria, or `false` to temporarily disable it without deleting the entry. | 

### 2. Configuring General Options (`LAUNCHER_OPTIONS`)

```
const LAUNCHER_OPTIONS = Object.freeze({
  defaultWeekOffset: 1,
  activateFirstTab: true,
  closePreviousManagedTabs: false,
  domTimeoutMs: 25000,
  debug: false
});

```

| Option | Default | Description | 
| ----- | ----- | ----- | 
| `defaultWeekOffset` | `1` | Week shift applied on a normal left-click (`0` = current week, `1` = next week, `2` = two weeks ahead, `-1` = previous week). | 
| `activateFirstTab` | `true` | Automatically focuses the first opened cafeteria tab. | 
| `closePreviousManagedTabs` | `false` | If `true`, closes tabs opened by a previous run of this extension before opening new ones. | 
| `domTimeoutMs` | `25000` | Maximum time (in milliseconds) to wait for Samad's UI to load before aborting. | 
| `debug` | `false` | Set to `true` to print step-by-step logs in DevTools Console (`[SamadLauncher:SW]` and `[SamadLauncher:CS]`). | 

## How Chrome Extensions Work (Simple Architecture Overview)

A modern Chrome Extension (Manifest V3) is split into **two isolated worlds** that communicate through messages:

```
+-------------------------------------------------------------------+
|  1. BACKGROUND WORLD (background/service-worker.js)               |
|  - Controls browser-level actions: creating tabs, context menus,  |
|    keyboard shortcuts, and session storage.                       |
|  - CANNOT directly read or click HTML elements on web pages.      |
+-------------------------------------------------------------------+
         |                                         ^
         | (1) Creates tabs & stores task          | (3) Asks: "What is my task?"
         |     in chrome.storage.session           |     via chrome.runtime.sendMessage
         v                                         |
+-------------------------------------------------------------------+
|  2. PAGE WORLD (content/*.js injected into samad.app/food/reserve)|
|  - Runs directly inside each opened Samad tab.                    |
|  - CAN read/click HTML buttons and change document.title.         |
|  - CANNOT create new browser tabs on its own.                     |
+-------------------------------------------------------------------+

```

### Step-by-Step Execution Flow

1. **Trigger:** You click the extension icon (or press a shortcut).

2. **Safe Tab Creation (Zero Race Condition):** The Background Service Worker first creates blank tabs (`about:blank`) in order and saves each tab's assignment (`selfName`, `tabTitle`, `weekOffset`) in `chrome.storage.session` keyed by `tabId`. Only *after* saving the assignments does it navigate all tabs simultaneously to `https://samad.app/food/reserve`.

3. **Handshake:** As each Samad page loads, the Content Script (`self-selector.js`) asks the Background Service Worker: *"Do I have an assigned task for my tab ID?"* (Manually opened Samad tabs receive `null` and remain completely untouched.)

4. **Title Locking:** `title-locker.js` immediately sets `document.title` to your custom `tabTitle` and watches `<head>` for any attempt by Samad to revert it.

5. **Cafeteria Selection:** `self-selector.js` waits for the selection modal (`.app-self-list`) to appear, finds the matching `.self-list-item`, and clicks it.

6. **Week Navigation:** `week-navigator.js` waits for the weekly schedule table to finish loading, then clicks the next/previous week button `|weekOffset|` times while verifying that the header dates actually update after each click.

## File-by-File Breakdown

### `manifest.json`

The entry point required by Chrome for every extension. It declares:

* **Permissions:** `tabs` (open/update/close tabs), `storage` (store per-tab instructions in `chrome.storage.session`), and `contextMenus` (right-click week selector).

* **Background Service Worker:** Points Chrome to `background/service-worker.js`.

* **Content Scripts:** Tells Chrome which scripts to inject whenever a URL matches `https://samad.app/food/reserve*`, and in what order.

* **Commands:** Registers `Alt+Shift+S` and `Alt+Shift+C`.

### `config/selfs.config.js`

The single source of truth for user preferences. Separated from application logic so you can add, remove, reorder, or rename cafeterias without touching any functional code.

### `shared/constants.js`

Centralizes all CSS selectors, SVG path signatures, storage key prefixes, and internal message names. If Samad ever updates its HTML classes in the future, you only need to update selectors here.

### `shared/text-normalizer.js`

Provides `normalize()` and `matches()` functions. Because Persian web apps often mix Arabic characters (`ي`, `ك`), Persian characters (`ی`, `ک`), half-spaces (`\u200C`), and Persian/English digits, normalizing both the config string and the webpage text prevents silent matching failures.

### `background/service-worker.js`

The browser-level orchestrator containing three clean responsibilities:

* `TaskRepository`: CRUD wrapper around `chrome.storage.session` to map `tabId -> task`.

* `ContextMenuManager`: Builds the right-click menu on the extension icon.

* `TabLauncher`: Handles concurrent tab creation, prevents accidental double-launches (`isLaunching` lock), cleans up closed tabs, and responds to `GET_TASK` requests from content scripts.

### `content/dom-observer.js`

Provides `waitForCondition(predicateFn, timeoutMs)`. Instead of guessing load times with `setTimeout`, it attaches a `MutationObserver` to `document.documentElement` and evaluates `predicateFn` whenever the DOM mutates, resolving the exact millisecond the target element appears.

### `content/title-locker.js`

Provides `lock(desiredTitle)`. Sets `document.title` and attaches a `MutationObserver` to `document.head` so that whenever Samad's React code updates the `<title>` tag (e.g., to `سماد | غذاخوری برادران مرکزی`), it is immediately restored to your custom title.

### `content/week-navigator.js`

Provides `navigateByOffset(weekOffset, timeoutMs)`. Waits until the loading spinner disappears and `.week-days-header` is rendered, locates the next/previous week buttons (`.week-nav-btn-compact`), clicks the appropriate button step-by-step, and verifies that the displayed week dates change after every step.

### `content/self-selector.js`

The content-script entry point that coordinates the workflow inside a tab:

1. Fetches the tab's task from the Service Worker.

2. Starts `TitleLocker`.

3. Executes `selectSelf()` (handles both the auto-opened modal on fresh tabs and the top-bar dropdown button if the page preloads a default cafeteria).

4. Delegates week shifting to `WeekNavigator`.

## Troubleshooting

* **Nothing happens when clicking the icon:**

  * Make sure you are already logged in to `https://samad.app`.

  * Go to `chrome://extensions` and verify there are no error badges on **Samad Multi-Self Launcher**.

* **A specific cafeteria is not selected:**

  * Set `debug: true` in `config/selfs.config.js`, reload the extension in `chrome://extensions`, open DevTools (`F12` -> **Console**) on the tab that failed, and check the `[SamadLauncher:CS]` logs.

  * Verify that `selfName` matches the text inside Samad's modal or switch `matchMode` to `"contains"` with a unique keyword.

* **Custom tab title reverts after page load:**

  * Ensure you did not open the tab manually—the extension only locks titles on tabs launched via its icon, context menu, or shortcuts.