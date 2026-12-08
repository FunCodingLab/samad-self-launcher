(function (root) {
  "use strict";

  const namespace = (root.SamadLauncher = root.SamadLauncher || {});

  const Constants = Object.freeze({
    TARGET_URL: "https://samad.app/food/reserve",
    STORAGE_KEY_PREFIX: "samad_launcher_tab_",
    PLACEHOLDER_SELF_TEXT: "سلف مورد نظر خود را انتخاب کنید",
    COMMANDS: Object.freeze({
      LAUNCH_CURRENT_WEEK: "launch_current_week"
    }),
    MESSAGE_TYPES: Object.freeze({
      GET_TASK: "SAMAD_LAUNCHER_GET_TASK"
    }),
    SELECTORS: Object.freeze({
      SELF_LIST_CONTAINER: ".app-self-list",
      SELF_LIST_ITEM: ".app-self-list .self-list-item",
      SELF_ITEM_LABEL: "span",
      SELF_TRIGGER_BUTTON: ".page-container-title-bar .cursor-pointer.border-b3",
      SELF_TRIGGER_LABEL: "span.flex-fill",
      PROGRAM_ITEM: ".reserve-programs-content .program-reserve-item",
      LOADING_INDICATOR: ".reserve-programs-content .anticon-loading, .reserve-programs-content .anticon-spin",
      WEEK_DAYS_HEADER: ".week-days-header",
      WEEK_DAY_NAME: ".reserve-programs-content .week-day-name",
      WEEK_NAV_WRAPPER: ".week-nav-buttons-wrapper",
      WEEK_NAV_COMPACT_BTN: ".week-nav-buttons-wrapper .week-nav-btn-compact",
      WEEK_NAV_CURRENT_BTN: ".week-nav-buttons-wrapper .week-nav-btn-current"
    }),
    SVG_PATHS: Object.freeze({
      CHEVRON_LEFT: "m15 18-6-6 6-6",
      CHEVRON_RIGHT: "m9 18 6-6-6-6"
    })
  });

  namespace.Constants = Constants;
})(globalThis);