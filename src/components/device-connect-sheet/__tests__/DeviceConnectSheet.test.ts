import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeDeviceConnectSheet,
  deviceConnectSheetOpenSignal,
  openDeviceConnectSheet,
} from "../../../shared/stores/device-connect-sheet.store";
import {
  createInitialFelicitaDebugState,
  felicitaConnectionStateSignal,
  felicitaDebugSignal,
  scaleConnectionStateSignal,
} from "../../../shared/stores/device-connection.store";
import { latestScaleReadingSignal } from "../../../shared/stores/telemetry.store";
import "../brew-device-connect-sheet";
import type { DeviceConnectSheet } from "../DeviceConnectSheet";

describe("brew-device-connect-sheet", () => {
  let element: DeviceConnectSheet;

  beforeEach(async () => {
    deviceConnectSheetOpenSignal.value = false;
    felicitaConnectionStateSignal.value = "disconnected";
    scaleConnectionStateSignal.value = "disconnected";
    felicitaDebugSignal.value = createInitialFelicitaDebugState();
    latestScaleReadingSignal.value = null;

    element = document.createElement("brew-device-connect-sheet") as DeviceConnectSheet;
    document.body.appendChild(element);
    await element.updateComplete;
  });

  afterEach(() => {
    element.remove();
    deviceConnectSheetOpenSignal.value = false;
    felicitaConnectionStateSignal.value = "disconnected";
    scaleConnectionStateSignal.value = "disconnected";
    felicitaDebugSignal.value = createInitialFelicitaDebugState();
    latestScaleReadingSignal.value = null;
  });

  it("renders the bottom sheet closed by default", () => {
    const sheet = element.shadowRoot?.querySelector("brew-bottom-sheet");
    expect(sheet).not.toBeNull();
    expect(sheet?.hasAttribute("open")).toBe(false);
  });

  it("opens the bottom sheet when deviceConnectSheetOpenSignal is set", async () => {
    openDeviceConnectSheet();
    await element.updateComplete;

    const sheet = element.shadowRoot?.querySelector("brew-bottom-sheet");
    expect(sheet?.hasAttribute("open")).toBe(true);
  });

  it("closes when the signal flips back to false", async () => {
    openDeviceConnectSheet();
    await element.updateComplete;

    closeDeviceConnectSheet();
    await element.updateComplete;

    const sheet = element.shadowRoot?.querySelector("brew-bottom-sheet");
    expect(sheet?.hasAttribute("open")).toBe(false);
  });

  it("calls closeDeviceConnectSheet when the bottom sheet's scrim is clicked", async () => {
    openDeviceConnectSheet();
    await element.updateComplete;
    expect(deviceConnectSheetOpenSignal.value).toBe(true);

    const sheet = element.shadowRoot?.querySelector("brew-bottom-sheet");
    sheet?.dispatchEvent(new CustomEvent("sheet-scrim-click", { bubbles: true, composed: true }));
    await element.updateComplete;

    expect(deviceConnectSheetOpenSignal.value).toBe(false);
  });

  it("renders the device connect rows and always renders the BLE debug box", () => {
    expect(element.shadowRoot?.querySelector("brew-device-connect-rows")).not.toBeNull();
    const debugDetails = element.shadowRoot?.querySelector(".debug-details");
    expect(debugDetails).not.toBeNull();
    expect(debugDetails?.hasAttribute("open")).toBe(false);
    const debugBox = element.shadowRoot?.querySelector(".debug-box");
    expect(debugBox).not.toBeNull();
    expect(debugBox?.getAttribute("translate")).toBe("no");
    expect(debugBox?.textContent).toContain("BLE Debug (v2-debug)");
    expect(debugBox?.textContent).toContain("Scan All BLE");
    expect(debugBox?.textContent).toContain("Copy Log");
  });

  it("renders the live panel with weight and flow when Felicita Arc is connected", async () => {
    felicitaConnectionStateSignal.value = "connected";
    latestScaleReadingSignal.value = {
      timeMs: 1000,
      weightGrams: 18.4,
      flowRateGramsPerSecond: 2.3,
      batteryPercent: 80,
    };
    await element.updateComplete;

    const livePanel = element.shadowRoot?.querySelector(".live-panel");
    expect(livePanel).not.toBeNull();
    expect(livePanel?.getAttribute("translate")).toBe("no");
    expect(livePanel?.textContent).toContain("18.4 g");
    expect(livePanel?.textContent).toContain("2.3 g/s");
    expect(livePanel?.textContent).toContain("Tare (영점)");
    expect(livePanel?.textContent).toContain("Open Timer");
  });

  it("renders the debug box with services, raw hex, logs, and error details", async () => {
    felicitaDebugSignal.value = {
      deviceName: "elite",
      stage: "services discovered",
      services: ["0000ffe0-0000-1000-8000-00805f9b34fb"],
      lastHex: "01 02 2B 30",
      lastAscii: "..+0",
      byteLength: 4,
      packetCount: 3,
      decodedCount: 0,
      lastError: "GATT timeout",
      logs: ["requestDevice", "selected: elite"],
    };
    await element.updateComplete;

    const debugBox = element.shadowRoot?.querySelector(".debug-box");
    expect(debugBox).not.toBeNull();
    expect(debugBox?.getAttribute("translate")).toBe("no");
    expect(debugBox?.textContent).toContain("Device: elite");
    expect(debugBox?.textContent).toContain("Stage: services discovered");
    expect(debugBox?.textContent).toContain("Rx: 3 (ok: 0)");
    expect(debugBox?.textContent).toContain("Services: 0000ffe0-0000-1000-8000-00805f9b34fb");
    expect(debugBox?.textContent).toContain("Raw (4B): 01 02 2B 30");
    expect(debugBox?.textContent).toContain("ASCII: ..+0");
    expect(debugBox?.textContent).toContain("Error: GATT timeout");
    expect(debugBox?.textContent).toContain("requestDevice | selected: elite");
  });
});
