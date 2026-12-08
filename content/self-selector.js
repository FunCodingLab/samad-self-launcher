(function (root) {
  "use strict";

  const { Constants, TextNormalizer, DomObserver, TitleLocker, WeekNavigator } = root.SamadLauncher;
  const { MESSAGE_TYPES, SELECTORS, PLACEHOLDER_SELF_TEXT } = Constants;

  function createLogger(enabled) {
    return (...args) => {
      if (enabled) {
        console.log("[SamadLauncher:CS]", ...args);
      }
    };
  }

  function fetchTabTask() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: MESSAGE_TYPES.GET_TASK }, (response) => {
        if (chrome.runtime.lastError) {
          resolve(null);
          return;
        }
        resolve(response && response.task ? response.task : null);
      });
    });
  }

  function extractSelfItemLabel(itemElement) {
    const labelSpan = itemElement.querySelector(SELECTORS.SELF_ITEM_LABEL);
    return labelSpan ? labelSpan.textContent : itemElement.textContent;
  }

  function findMatchingSelfItem(targetName, matchMode) {
    const items = Array.from(document.querySelectorAll(SELECTORS.SELF_LIST_ITEM));
    if (items.length === 0) {
      return null;
    }

    // Prefer exact normalized match before falling back to partial matching.
    const exactMatch = items.find((item) =>
      TextNormalizer.matches(extractSelfItemLabel(item), targetName, "exact")
    );
    if (exactMatch) {
      return exactMatch;
    }

    if (matchMode === "contains") {
      return (
        items.find((item) =>
          TextNormalizer.matches(extractSelfItemLabel(item), targetName, "contains")
        ) || null
      );
    }

    return null;
  }

  function getTriggerButton() {
    return document.querySelector(SELECTORS.SELF_TRIGGER_BUTTON);
  }

  function getSelectedSelfLabel() {
    const triggerButton = getTriggerButton();
    if (!triggerButton) {
      return "";
    }
    const labelEl = triggerButton.querySelector(SELECTORS.SELF_TRIGGER_LABEL);
    return labelEl ? labelEl.textContent : triggerButton.textContent;
  }

  function isModalOpen() {
    return Boolean(document.querySelector(SELECTORS.SELF_LIST_CONTAINER));
  }

  function isReservePageLoadedWithoutModal() {
    if (isModalOpen()) {
      return false;
    }
    const currentLabel = getSelectedSelfLabel();
    const hasPrograms = Boolean(document.querySelector(SELECTORS.PROGRAM_ITEM));
    const isPlaceholder = TextNormalizer.matches(currentLabel, PLACEHOLDER_SELF_TEXT, "exact");
    return hasPrograms || (Boolean(currentLabel) && !isPlaceholder);
  }

  async function selectSelf(task, log) {
    const timeoutMs = task.domTimeoutMs || 25000;

    // Wait for either the target item in the auto-opened modal OR a preloaded reserve page.
    const state = await DomObserver.waitForCondition(
      () => {
        const matchedItem = findMatchingSelfItem(task.selfName, task.matchMode);
        if (matchedItem) {
          return { type: "MODAL_ITEM", element: matchedItem };
        }
        if (isReservePageLoadedWithoutModal()) {
          return { type: "PAGE_PRELOADED" };
        }
        return null;
      },
      timeoutMs,
      `self item "${task.selfName}" or reserve view`
    );

    if (state.type === "MODAL_ITEM") {
      log("Found target self in initial modal:", task.selfName);
      state.element.click();
      return;
    }

    const currentSelf = getSelectedSelfLabel();
    if (TextNormalizer.matches(currentSelf, task.selfName, task.matchMode)) {
      log("Target self is already active:", currentSelf);
      return;
    }

    const triggerButton = getTriggerButton();
    if (!triggerButton) {
      throw new Error("Self selector trigger button not found.");
    }

    log("Opening self selection modal via trigger button.");
    triggerButton.click();

    const matchedItem = await DomObserver.waitForCondition(
      () => findMatchingSelfItem(task.selfName, task.matchMode),
      timeoutMs,
      `self item "${task.selfName}" after opening modal`
    );

    matchedItem.click();
    log("Clicked target self item:", task.selfName);
  }

  async function bootstrap() {
    const task = await fetchTabTask();
    if (!task) {
      return;
    }

    const log = createLogger(Boolean(task.debug));
    const timeoutMs = task.domTimeoutMs || 25000;
    log("Received task:", task);

    // Lock custom tab title immediately so it overrides dynamic SPA title updates.
    TitleLocker.lock(task.tabTitle);

    try {
      await selectSelf(task, log);
      await WeekNavigator.navigateByOffset(task.weekOffset, timeoutMs, log);
    } catch (error) {
      console.error("[SamadLauncher:CS] Execution failed:", error);
    }
  }

  bootstrap();
})(globalThis);