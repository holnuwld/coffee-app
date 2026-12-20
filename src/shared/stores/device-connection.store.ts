import { computed, signal } from "@lit-labs/preact-signals";
import { BookooMonitorConnection } from "../ble/bookoo-monitor";
import { BookooScaleConnection } from "../ble/bookoo-scale";
import { FelicitaScaleConnection } from "../ble/felicita-scale";
import type { BookooConnectionState } from "../interfaces/bookoo-ble.interface";
import { isWebBluetoothSupported } from "../utilities/web-bluetooth.utility";
import { recordMonitorReading, recordScaleReading } from "./telemetry.store";

export interface IFelicitaDebugState {
  deviceName: string;
  stage: string;
  services: string[];
  lastHex: string;
  lastAscii: string;
  byteLength: number;
  packetCount: number;
  decodedCount: number;
  lastError: string;
  logs: string[];
}

export const createInitialFelicitaDebugState = (): IFelicitaDebugState => ({
  deviceName: "",
  stage: "idle",
  services: [],
  lastHex: "",
  lastAscii: "",
  byteLength: 0,
  packetCount: 0,
  decodedCount: 0,
  lastError: "",
  logs: [],
});

const appendDebugLog = (prev: IFelicitaDebugState, entry: string): string[] =>
  [...prev.logs, entry].slice(-8);

export const scaleConnectionStateSignal = signal<BookooConnectionState>("disconnected");
export const felicitaConnectionStateSignal = signal<BookooConnectionState>("disconnected");
export const felicitaDebugSignal = signal<IFelicitaDebugState>(createInitialFelicitaDebugState());
export const monitorConnectionStateSignal = signal<BookooConnectionState>("disconnected");

export const scaleConnectedSignal = computed(
  () => scaleConnectionStateSignal.value === "connected",
);
export const felicitaConnectedSignal = computed(
  () => felicitaConnectionStateSignal.value === "connected",
);
export const anyScaleConnectedSignal = computed(
  () => scaleConnectedSignal.value || felicitaConnectedSignal.value,
);
export const monitorConnectedSignal = computed(
  () => monitorConnectionStateSignal.value === "connected",
);

/**
 * True once either device has connected at least once this tab session -
 * unlike `scaleConnectedSignal`/`monitorConnectedSignal`, this never flips
 * back to false on disconnect, so UI gated on it (e.g. the extraction chart)
 * stays visible showing the frozen final curve after a mid-/post-session
 * disconnect instead of disappearing. Only a full reload clears it.
 */
export const anyDeviceConnectedThisSessionSignal = signal(false);

const DEVICES_BANNER_DISMISSED_KEY = "brewme-devices-banner-dismissed-forever";

const readBannerPermanentlyDismissed = (): boolean =>
  localStorage.getItem(DEVICES_BANNER_DISMISSED_KEY) === "true";

/**
 * Whether the Timer page's "connect your devices" banner is hidden - devices are optional, so
 * once someone dismisses it we shouldn't keep pushing the dial/controls down on every visit.
 * Seeded from `localStorage` so a "Never show again" dismissal survives reload; the banner's
 * own quick-dismiss (X) only flips this in memory for the rest of the tab session and doesn't
 * touch storage, since pairing itself is per-session anyway (this app doesn't persist/
 * auto-reconnect a previously paired device).
 */
export const devicesBannerDismissedSignal = signal(readBannerPermanentlyDismissed());

/** Session-only dismiss (the banner's close button) - hides it for this tab, returns on reload. */
export const dismissDevicesBanner = (): void => {
  devicesBannerDismissedSignal.value = true;
};

/** Permanent dismiss ("Never show again") - persists across reloads via localStorage. */
export const neverShowDevicesBannerAgain = (): void => {
  localStorage.setItem(DEVICES_BANNER_DISMISSED_KEY, "true");
  devicesBannerDismissedSignal.value = true;
};

let scaleConnection: BookooScaleConnection | null = null;
let felicitaConnection: FelicitaScaleConnection | null = null;
let monitorConnection: BookooMonitorConnection | null = null;

/**
 * `BookooScaleConnection`/`FelicitaScaleConnection`/`BookooMonitorConnection.connect()` has no cancellation awareness -
 * if a user hits "Cancel" mid-connect (calling `disconnect()` while `connect()` is still
 * in flight), the outstanding promise can still resolve afterwards and call
 * `setState("connected")`, silently reconnecting behind the cancel. These flags, set when
 * `disconnect()` is called during "connecting" and cleared at the start of the next `connect()`,
 * let the `onStateChange` listener below immediately tear a late "connected" back down instead
 * of ever exposing it to the UI.
 */
let scaleCancelRequested = false;
let felicitaCancelRequested = false;
let felicitaManuallyDisconnected = false;
let felicitaAutoReconnectInitialized = false;
let monitorCancelRequested = false;

/** Constructed lazily (not at module load) so this store stays inert on unsupported browsers and in tests. */
const getScaleConnection = (): BookooScaleConnection => {
  if (!scaleConnection) {
    scaleConnection = new BookooScaleConnection();
    scaleConnection.onStateChange((state) => {
      if (state === "connected" && scaleCancelRequested) {
        scaleCancelRequested = false;
        scaleConnection?.disconnect();
        return;
      }
      scaleConnectionStateSignal.value = state;
      if (state === "connected") anyDeviceConnectedThisSessionSignal.value = true;
    });
    scaleConnection.onReading(recordScaleReading);
  }
  return scaleConnection;
};

const getFelicitaConnection = (): FelicitaScaleConnection => {
  if (!felicitaConnection) {
    felicitaConnection = new FelicitaScaleConnection();
    felicitaConnection.onStateChange((state) => {
      if (state === "connected" && felicitaCancelRequested) {
        felicitaCancelRequested = false;
        felicitaConnection?.disconnect();
        return;
      }
      felicitaConnectionStateSignal.value = state;
      const prev = felicitaDebugSignal.value;
      if (state === "connecting") {
        felicitaDebugSignal.value = {
          ...prev,
          stage: "connecting",
          packetCount: 0,
          decodedCount: 0,
          lastHex: "",
          lastAscii: "",
          byteLength: 0,
          services: [],
          lastError: "",
          logs: appendDebugLog(prev, "state: connecting"),
        };
      } else if (state === "connected") {
        anyDeviceConnectedThisSessionSignal.value = true;
        felicitaDebugSignal.value = {
          ...prev,
          deviceName: felicitaConnection?.getDeviceName() ?? prev.deviceName,
          stage: "connected",
          logs: appendDebugLog(prev, "state: connected"),
        };
      } else {
        felicitaDebugSignal.value = {
          ...prev,
          stage: "disconnected",
          logs: appendDebugLog(prev, "state: disconnected"),
        };
      }
    });
    felicitaConnection.onDebugEvent((event) => {
      const prev = felicitaDebugSignal.value;
      felicitaDebugSignal.value = {
        ...prev,
        deviceName: felicitaConnection?.getDeviceName() || prev.deviceName,
        stage: event.stage,
        services: event.services ?? prev.services,
        logs: appendDebugLog(prev, event.stage),
      };
    });
    felicitaConnection.onReading(recordScaleReading);
    felicitaConnection.onRawNotification((info) => {
      const prev = felicitaDebugSignal.value;
      felicitaDebugSignal.value = {
        ...prev,
        deviceName: info.deviceName,
        lastHex: info.hex,
        lastAscii: info.ascii,
        byteLength: info.byteLength,
        packetCount: prev.packetCount + 1,
        decodedCount: prev.decodedCount + (info.decoded ? 1 : 0),
      };
    });
  }
  return felicitaConnection;
};

const getMonitorConnection = (): BookooMonitorConnection => {
  if (!monitorConnection) {
    monitorConnection = new BookooMonitorConnection();
    monitorConnection.onStateChange((state) => {
      if (state === "connected" && monitorCancelRequested) {
        monitorCancelRequested = false;
        monitorConnection?.disconnect();
        return;
      }
      monitorConnectionStateSignal.value = state;
      if (state === "connected") anyDeviceConnectedThisSessionSignal.value = true;
    });
    monitorConnection.onReading(recordMonitorReading);
  }
  return monitorConnection;
};

export const connectScale = async (): Promise<void> => {
  if (!isWebBluetoothSupported()) return;
  scaleCancelRequested = false;
  try {
    await getScaleConnection().connect();
  } catch (error) {
    // A user cancelling the native device chooser (or any connect failure) already reverts
    // state to "disconnected" via the connection's own teardown - only genuine failures are
    // worth surfacing here.
    if (!(error instanceof DOMException && error.name === "NotFoundError")) {
      console.error("Failed to connect Bookoo Scale:", error);
    }
  }
};

export const disconnectScale = async (): Promise<void> => {
  if (scaleConnectionStateSignal.value === "connecting") scaleCancelRequested = true;
  scaleConnection?.disconnect();
};

const connectFelicitaWithOptions = async (acceptAllDevices: boolean): Promise<void> => {
  if (!isWebBluetoothSupported()) return;
  felicitaCancelRequested = false;
  felicitaManuallyDisconnected = false;
  try {
    await getFelicitaConnection().connect(acceptAllDevices ? { acceptAllDevices: true } : undefined);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "NotFoundError")) {
      const message = error instanceof Error ? error.message : String(error);
      const prev = felicitaDebugSignal.value;
      felicitaDebugSignal.value = {
        ...prev,
        lastError: message,
        logs: appendDebugLog(prev, `error: ${message}`),
      };
      console.error("Failed to connect Felicita Arc:", error);
    }
  }
};

export const connectFelicitaScale = async (): Promise<void> => {
  await connectFelicitaWithOptions(false);
};

export const connectFelicitaAllDevices = async (): Promise<void> => {
  await connectFelicitaWithOptions(true);
};

export const autoReconnectFelicitaScale = async (): Promise<boolean> => {
  if (
    !isWebBluetoothSupported() ||
    felicitaManuallyDisconnected ||
    anyScaleConnectedSignal.value ||
    felicitaConnectionStateSignal.value !== "disconnected"
  ) {
    return false;
  }
  felicitaCancelRequested = false;
  return getFelicitaConnection().autoReconnect();
};

export const initFelicitaAutoReconnect = (): void => {
  if (felicitaAutoReconnectInitialized || typeof document === "undefined") return;
  felicitaAutoReconnectInitialized = true;
  void autoReconnectFelicitaScale();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void autoReconnectFelicitaScale();
    }
  });
};

export const disconnectFelicitaScale = async (): Promise<void> => {
  felicitaManuallyDisconnected = true;
  if (felicitaConnectionStateSignal.value === "connecting") felicitaCancelRequested = true;
  felicitaConnection?.disconnect();
};

/** Sends a tare command to whichever scale is currently connected (Felicita Arc or Bookoo). */
export const tareActiveScale = async (): Promise<void> => {
  if (felicitaConnectedSignal.value) {
    await felicitaConnection?.tare();
    return;
  }
  if (scaleConnectedSignal.value) {
    await scaleConnection?.tare();
  }
};

export const connectMonitor = async (): Promise<void> => {
  if (!isWebBluetoothSupported()) return;
  monitorCancelRequested = false;
  try {
    await getMonitorConnection().connect();
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "NotFoundError")) {
      console.error("Failed to connect Bookoo Espresso Monitor:", error);
    }
  }
};

export const disconnectMonitor = async (): Promise<void> => {
  if (monitorConnectionStateSignal.value === "connecting") monitorCancelRequested = true;
  monitorConnection?.disconnect();
};
