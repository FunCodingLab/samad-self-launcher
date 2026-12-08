"use strict";

importScripts("/shared/constants.js", "/config/selfs.config.js");

const { Constants, Config } = globalThis.SamadLauncher;
const { TARGET_URL, STORAGE_KEY_PREFIX, MESSAGE_TYPES, COMMANDS } = Constants;
const { SELF_PRESETS, LAUNCHER_OPTIONS, WEEK_MENU_OPTIONS } = Config;

function logDebug(...args) {
  if (LAUNCHER_OPTIONS.debug) {
    console.log("[SamadLauncher:SW]", ...args);
  }
}

const TaskRepository = Object.freeze({
  buildKey(tabId) {
    return `${STORAGE_KEY_PREFIX}${tabId}`;
  },

  async save(tabId, task) {
    await chrome.storage.session.set({
      [this.buildKey(tabId)]: task
    });
  },

  async get(tabId) {
    const key = this.buildKey(tabId);
    const result = await chrome.storage.session.get(key);
    return result[key] || null;
  },

  async remove(tabId) {
    await chrome.storage.session.remove(this.buildKey(tabId));
  },

  async getAllManagedTabIds() {
    const allEntries = await chrome.storage.session.get(null);
    return Object.keys(allEntries)
      .filter((key) => key.startsWith(STORAGE_KEY_PREFIX))
      .map((key) => Number(key.slice(STORAGE_KEY_PREFIX.length)))
      .filter((id) => Number.isInteger(id));
  }
});

const ContextMenuManager = Object.freeze({
  register() {
    chrome.contextMenus.removeAll(() => {
      for (const option of WEEK_MENU_OPTIONS) {
        chrome.contextMenus.create({
          id: option.id,
          title: option.title,
          contexts: ["action"]
        });
      }
    });
  },

  resolveWeekOffset(menuItemId) {
    const matched = WEEK_MENU_OPTIONS.find((option) => option.id === menuItemId);
    return matched ? matched.weekOffset : null;
  }
});

const TabLauncher = {
  isLaunching: false,

  async closeManagedTabs() {
    const tabIds = await TaskRepository.getAllManagedTabIds();
    if (tabIds.length === 0) {
      return;
    }

    await Promise.allSettled(
      tabIds.map(async (tabId) => {
        await TaskRepository.remove(tabId);
        await chrome.tabs.remove(tabId);
      })
    );
  },

  async launchAll(weekOffset = LAUNCHER_OPTIONS.defaultWeekOffset) {
    if (this.isLaunching) {
      logDebug("Launch already in progress; ignoring duplicate trigger.");
      return;
    }

    const activePresets = SELF_PRESETS.filter((preset) => preset.enabled !== false);
    if (activePresets.length === 0) {
      console.warn("[SamadLauncher:SW] No enabled presets found in config/selfs.config.js.");
      return;
    }

    const normalizedOffset = Number.isInteger(weekOffset)
      ? weekOffset
      : LAUNCHER_OPTIONS.defaultWeekOffset;

    this.isLaunching = true;

    try {
      if (LAUNCHER_OPTIONS.closePreviousManagedTabs) {
        await this.closeManagedTabs();
      }

      const currentWindow = await chrome.windows.getCurrent();
      const createdTabs = [];

      // Create tabs sequentially to guarantee deterministic tab ordering.
      for (let i = 0; i < activePresets.length; i += 1) {
        const preset = activePresets[i];
        const tab = await chrome.tabs.create({
          windowId: currentWindow.id,
          url: "about:blank",
          active: Boolean(LAUNCHER_OPTIONS.activateFirstTab && i === 0)
        });

        await TaskRepository.save(tab.id, {
          selfName: preset.selfName,
          tabTitle: preset.tabTitle,
          matchMode: preset.matchMode || "exact",
          weekOffset: normalizedOffset,
          domTimeoutMs: LAUNCHER_OPTIONS.domTimeoutMs,
          debug: LAUNCHER_OPTIONS.debug,
          createdAt: Date.now()
        });

        createdTabs.push(tab.id);
      }

      // Navigate all tabs concurrently after session state is persisted.
      await Promise.allSettled(
        createdTabs.map((tabId) => chrome.tabs.update(tabId, { url: TARGET_URL }))
      );

      logDebug("Launched tabs:", createdTabs, "weekOffset:", normalizedOffset);
    } catch (error) {
      console.error("[SamadLauncher:SW] Failed to launch tabs:", error);
    } finally {
      this.isLaunching = false;
    }
  }
};

chrome.runtime.onInstalled.addListener(() => {
  ContextMenuManager.register();
});

chrome.runtime.onStartup.addListener(() => {
  ContextMenuManager.register();
});

chrome.action.onClicked.addListener(() => {
  TabLauncher.launchAll(LAUNCHER_OPTIONS.defaultWeekOffset);
});

chrome.contextMenus.onClicked.addListener((info) => {
  const weekOffset = ContextMenuManager.resolveWeekOffset(info.menuItemId);
  if (weekOffset !== null) {
    TabLauncher.launchAll(weekOffset);
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === COMMANDS.LAUNCH_CURRENT_WEEK) {
    TabLauncher.launchAll(0);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  TaskRepository.remove(tabId).catch((error) => {
    logDebug("Cleanup error on tab removal:", error);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== MESSAGE_TYPES.GET_TASK) {
    return false;
  }

  const tabId = sender && sender.tab ? sender.tab.id : null;
  if (!Number.isInteger(tabId)) {
    sendResponse({ task: null });
    return false;
  }

  TaskRepository.get(tabId)
    .then((task) => {
      sendResponse({ task });
    })
    .catch((error) => {
      console.error("[SamadLauncher:SW] Failed to fetch tab task:", error);
      sendResponse({ task: null });
    });

  return true;
});