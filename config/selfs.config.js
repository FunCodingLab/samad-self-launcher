(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});

  /**
   * Preconfigured Samad cafeterias to open concurrently.
   *
   * Fields:
   * - selfName: Label shown in the Samad selection modal.
   * - tabTitle: Persistent custom title for the Chrome tab.
   * - matchMode: "exact" (recommended) or "contains".
   * - enabled: Set to false to skip without removing the entry.
   */
  const SELF_PRESETS = Object.freeze([
    Object.freeze({
      selfName: "غذاخوری آزاد(برادران، ویونا)",
      tabTitle: "ویونا غذای روز",
      matchMode: "exact",
      enabled: true
    }),
    Object.freeze({
      selfName: "مکمل رستوران آزاد1(دهکده خلاقیت ویونا)",
      tabTitle: "ویونا",
      matchMode: "exact",
      enabled: true
    }),
    Object.freeze({
      selfName: "کلین فود (cleanfood)",
      tabTitle: "کلین فود",
      matchMode: "exact",
      enabled: true
    }),
    Object.freeze({
      selfName: "unifood",
      tabTitle: "یونی فود",
      matchMode: "contains",
      enabled: true
    }),
    Object.freeze({
      selfName: "غذاخوری برادران مرکزی",
      tabTitle: "مرکزی",
      matchMode: "exact",
      enabled: true
    }),
    Object.freeze({
      selfName: "خوابگاه مجیدیه",
      tabTitle: "مجیدیه",
      matchMode: "exact",
      enabled: true
    }),
    Object.freeze({
      selfName: "خوابگاه کوی بسیج برادران",
      tabTitle: "خوابگاه داخل",
      matchMode: "exact",
      enabled: true
    })
  ]);

  /**
   * Week offset values:
   *  0 = Current week
   *  1 = Next week (default)
   *  2 = Two weeks ahead
   * -1 = Previous week
   */
  const LAUNCHER_OPTIONS = Object.freeze({
    defaultWeekOffset: 1,
    activateFirstTab: true,
    closePreviousManagedTabs: false,
    domTimeoutMs: 25000,
    debug: false
  });

  const WEEK_MENU_OPTIONS = Object.freeze([
    Object.freeze({
      id: "launch_week_next",
      title: "Open for Next Week (+1) [Default]",
      weekOffset: 1
    }),
    Object.freeze({
      id: "launch_week_current",
      title: "Open for Current Week (0)",
      weekOffset: 0
    }),
    Object.freeze({
      id: "launch_week_plus_2",
      title: "Open for +2 Weeks (+2)",
      weekOffset: 2
    }),
    Object.freeze({
      id: "launch_week_prev",
      title: "Open for Previous Week (-1)",
      weekOffset: -1
    })
  ]);

  namespace.Config = Object.freeze({
    SELF_PRESETS,
    LAUNCHER_OPTIONS,
    WEEK_MENU_OPTIONS
  });
})(globalThis);