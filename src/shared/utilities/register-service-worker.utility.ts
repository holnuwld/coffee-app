import { signal } from "@lit-labs/preact-signals";
import { registerSW } from "virtual:pwa-register";

type ServiceWorkerUpdater = (reloadPage?: boolean) => Promise<void>;

let updateServiceWorker: ServiceWorkerUpdater | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
let visibilityListenerAttached = false;
let lastUpdateCheckMs = 0;

const UPDATE_CHECK_THROTTLE_MS = 30_000;

/** True once a new service worker has installed and is waiting to activate. Drives `brew-update-prompt`. */
export const needsRefreshSignal = signal(false);

/**
 * True once the app shell's asset inventory is confirmed cached and the app
 * is genuinely usable offline. `install-prompt.store.ts` gates
 * `canShowInstallPromptSignal` on this so people aren't invited to install a
 * PWA that can't yet back up its "works offline" pitch. Seeded from
 * `navigator.serviceWorker.controller` for returning visits, where
 * precaching already completed in a prior session and Workbox's
 * `onOfflineReady` (below) - which only fires once, the first time this
 * build's precache finishes - won't fire again this load. Intentionally
 * stays false (and so keeps the install prompt hidden) if registration
 * never succeeds - see `onRegisterError` below - since a broken
 * registration means the app genuinely isn't installable/offline-capable
 * yet.
 */
export const isOfflineReadySignal = signal(Boolean(navigator.serviceWorker?.controller));

/**
 * Registers the Workbox service worker that `vite-plugin-pwa` generates at
 * build time (and, via `devOptions.enabled` in `vite.config.ts`, in
 * `npm run dev` too). `registerType: "prompt"` in the plugin config means a
 * new version installs but waits rather than swapping itself in silently -
 * `onNeedRefresh` flips `needsRefreshSignal`, which `brew-update-prompt`
 * (mounted in `app-shell.ts`) watches to show a "new version available"
 * banner.
 */
export const registerServiceWorker = (): void => {
  updateServiceWorker = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      swRegistration = registration ?? null;
    },
    onNeedRefresh() {
      needsRefreshSignal.value = true;
    },
    onOfflineReady() {
      isOfflineReadySignal.value = true;
      console.info("[Brewing Station] Ready to work offline.");
    },
    onRegisterError(error) {
      console.error("[Brewing Station] Service worker registration failed.", error);
    },
  });

  if (!visibilityListenerAttached && typeof document !== "undefined") {
    visibilityListenerAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || !swRegistration) return;
      const now = Date.now();
      if (now - lastUpdateCheckMs < UPDATE_CHECK_THROTTLE_MS) return;
      lastUpdateCheckMs = now;
      swRegistration.update().catch(() => {});
    });
  }
};

/**
 * Activates the waiting service worker `brew-update-prompt` detected and
 * reloads once it takes control. Only meaningful while `needsRefreshSignal`
 * is true.
 */
export const applyUpdate = async (): Promise<void> => {
  if (updateServiceWorker) {
    await updateServiceWorker(true);
  }
  needsRefreshSignal.value = false;
};

/** Dismisses the banner without updating - the prompt reappears on the next visit if the update's still pending. */
export const dismissUpdatePrompt = (): void => {
  needsRefreshSignal.value = false;
};

/**
 * Forces an immediate update for installed PWAs by unregistering stale service
 * workers and clearing Cache Storage (never touches IndexedDB or localStorage),
 * then reloading so the latest build is fetched right away.
 * Returns `false` when offline so caches are never cleared without network access.
 */
export const refreshApp = async (): Promise<boolean> => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return false;
  }
  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
    if (typeof window !== "undefined" && "caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Fall through to reload even if cache cleanup fails partially.
  }
  window.location.reload();
  return true;
};
