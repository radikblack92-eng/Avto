import { init, postEvent } from "@telegram-apps/sdk";

let isInitialized = false;

export function initTelegram(): void {
  if (isInitialized) {
    return;
  }

  try {
    init();
    postEvent("web_app_setup_swipe_behavior", {
      allow_vertical_swipe: false,
    });
    postEvent("web_app_ready");
  } catch {
    // App still works in regular browser mode.
  }

  isInitialized = true;
}
