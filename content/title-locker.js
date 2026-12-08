(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});

  /**
   * Enforces a persistent custom document.title against SPA title updates.
   */
  function lock(desiredTitle) {
    if (!desiredTitle) {
      return { unlock() {} };
    }

    const enforceTitle = () => {
      if (document.title !== desiredTitle) {
        document.title = desiredTitle;
      }
    };

    enforceTitle();

    const targetNode = document.head || document.documentElement;
    const observer = new MutationObserver(enforceTitle);

    observer.observe(targetNode, {
      childList: true,
      subtree: true,
      characterData: true
    });

    return Object.freeze({
      unlock() {
        observer.disconnect();
      }
    });
  }

  namespace.TitleLocker = Object.freeze({
    lock
  });
})(globalThis);