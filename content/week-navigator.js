(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});
  const { Constants, DomObserver, TextNormalizer } = namespace;
  const { SELECTORS, SVG_PATHS } = Constants;

  function isLoading() {
    return Boolean(document.querySelector(SELECTORS.LOADING_INDICATOR));
  }

  function isModalOpen() {
    return Boolean(document.querySelector(SELECTORS.SELF_LIST_CONTAINER));
  }

  function getWeekHeaderSignature() {
    const header = document.querySelector(SELECTORS.WEEK_DAYS_HEADER);
    if (header) {
      const normalized = TextNormalizer.normalize(header.textContent);
      if (normalized) {
        return normalized;
      }
    }

    const dayNodes = Array.from(document.querySelectorAll(SELECTORS.WEEK_DAY_NAME));
    if (dayNodes.length === 0) {
      return "";
    }

    return TextNormalizer.normalize(dayNodes.map((node) => node.textContent).join(" "));
  }

  /**
   * Resolves next/previous week buttons in RTL layout.
   * In RTL, left chevron (<) advances to the next week and right chevron (>) moves to the previous week.
   */
  function findNavButton(direction) {
    const buttons = Array.from(document.querySelectorAll(SELECTORS.WEEK_NAV_COMPACT_BTN));
    if (buttons.length < 2) {
      return null;
    }

    const expectedPath = direction === "next" ? SVG_PATHS.CHEVRON_LEFT : SVG_PATHS.CHEVRON_RIGHT;
    const bySvgPath = buttons.find((btn) => {
      const pathEl = btn.querySelector("path");
      return pathEl && pathEl.getAttribute("d") === expectedPath;
    });

    if (bySvgPath) {
      return bySvgPath;
    }

    return direction === "next" ? buttons[buttons.length - 1] : buttons[0];
  }

  async function navigateByOffset(weekOffset, timeoutMs, log) {
    if (!Number.isInteger(weekOffset) || weekOffset === 0) {
      return;
    }

    // Wait until initial self schedule finishes loading before shifting weeks.
    let currentSignature = await DomObserver.waitForCondition(
      () => {
        if (isModalOpen() || isLoading()) {
          return null;
        }
        const signature = getWeekHeaderSignature();
        const hasNavButtons = document.querySelectorAll(SELECTORS.WEEK_NAV_COMPACT_BTN).length >= 2;
        return signature && hasNavButtons ? signature : null;
      },
      timeoutMs,
      "initial week schedule load"
    );

    const direction = weekOffset > 0 ? "next" : "prev";
    const steps = Math.abs(weekOffset);

    log(`Navigating ${steps} week(s) in direction "${direction}". Initial header:`, currentSignature);

    for (let step = 0; step < steps; step += 1) {
      const button = findNavButton(direction);
      if (!button) {
        throw new Error(`Week navigation button (${direction}) not found.`);
      }

      const previousSignature = currentSignature;
      button.click();

      currentSignature = await DomObserver.waitForCondition(
        () => {
          if (isLoading()) {
            return null;
          }
          const nextSignature = getWeekHeaderSignature();
          if (nextSignature && nextSignature !== previousSignature) {
            return nextSignature;
          }
          return null;
        },
        timeoutMs,
        `week transition step ${step + 1}/${steps}`
      );

      log(`Completed week step ${step + 1}/${steps}. New header:`, currentSignature);
    }
  }

  namespace.WeekNavigator = Object.freeze({
    navigateByOffset
  });
})(globalThis);