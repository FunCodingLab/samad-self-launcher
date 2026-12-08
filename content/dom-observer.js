(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});

  /**
   * Event-driven DOM wait helper backed by MutationObserver.
   * Resolves immediately when predicateFn returns a truthy value.
   */
  function waitForCondition(predicateFn, timeoutMs, description = "DOM condition") {
    return new Promise((resolve, reject) => {
      const initialResult = predicateFn();
      if (initialResult) {
        resolve(initialResult);
        return;
      }

      let settled = false;
      let observer = null;
      let timerId = null;

      const cleanup = () => {
        if (observer) {
          observer.disconnect();
          observer = null;
        }
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
      };

      const check = () => {
        if (settled) {
          return;
        }
        const result = predicateFn();
        if (result) {
          settled = true;
          cleanup();
          resolve(result);
        }
      };

      observer = new MutationObserver(check);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true
      });

      timerId = setTimeout(() => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        reject(new Error(`Timed out after ${timeoutMs}ms waiting for: ${description}`));
      }, timeoutMs);
    });
  }

  namespace.DomObserver = Object.freeze({
    waitForCondition
  });
})(globalThis);