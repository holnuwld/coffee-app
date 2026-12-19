import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { state } from "lit/decorators.js";
import "../bottom-sheet/brew-bottom-sheet";
import "../button/brew-button";
import "../device-connect-rows/brew-device-connect-rows";
import {
  closeDeviceConnectSheet,
  deviceConnectSheetOpenSignal,
} from "../../shared/stores/device-connect-sheet.store";
import {
  anyScaleConnectedSignal,
  connectFelicitaAllDevices,
  felicitaConnectionStateSignal,
  felicitaDebugSignal,
  tareActiveScale,
} from "../../shared/stores/device-connection.store";
import { latestScaleReadingSignal } from "../../shared/stores/telemetry.store";
import { navigateTo } from "../../shared/utilities/navigation.utility";
import { DeviceConnectSheetStyles } from "./device-connect-sheet.styles";

const BLE_DEBUG_BUILD = "v2-debug";

/**
 * # Device Connect Sheet
 * A globally-rendered bottom sheet (mobile) / centered modal (≥840px) for
 * connecting or disconnecting BLE devices from anywhere in the app, opened
 * by tapping the device-status control in `brew-top-bar`. Reads and drives
 * `device-connect-sheet.store` directly, same pattern as `brew-post-save-sheet`
 * and its `post-save-sheet.store`.
 * @element brew-device-connect-sheet
 */
export class DeviceConnectSheet extends SignalWatcher(LitElement) {
  static styles = [DeviceConnectSheetStyles];

  @state() private _copied = false;
  private _copiedTimer: ReturnType<typeof setTimeout> | undefined;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._copiedTimer);
  }

  private _openTimer = (): void => {
    closeDeviceConnectSheet();
    navigateTo("/timer");
  };

  private _copyDebugLog = async (): Promise<void> => {
    const debug = felicitaDebugSignal.value;
    const lines = [
      `BLE Debug (${BLE_DEBUG_BUILD}) · state: ${felicitaConnectionStateSignal.value}`,
      `Device: ${debug.deviceName || "(none)"} · Stage: ${debug.stage}`,
      `Rx: ${debug.packetCount} (ok: ${debug.decodedCount})`,
      ...(debug.services.length > 0 ? [`Services: ${debug.services.join(", ")}`] : []),
      ...(debug.lastHex
        ? [`Raw (${debug.byteLength}B): ${debug.lastHex}`, `ASCII: ${debug.lastAscii}`]
        : []),
      ...(debug.lastError ? [`Error: ${debug.lastError}`] : []),
      ...(debug.logs.length > 0 ? [`Logs: ${debug.logs.join(" | ")}`] : []),
    ];
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      this._copied = true;
      clearTimeout(this._copiedTimer);
      this._copiedTimer = setTimeout(() => {
        this._copied = false;
      }, 2000);
    } catch {
      this._copied = false;
    }
  };

  render(): HTMLTemplateResult {
    const scaleConnected = anyScaleConnectedSignal.value;
    const latest = latestScaleReadingSignal.value;
    const debug = felicitaDebugSignal.value;
    const weight = latest ? latest.weightGrams.toFixed(1) : "--";
    const flow = latest ? latest.flowRateGramsPerSecond.toFixed(1) : "--";

    return html`
      <brew-bottom-sheet
        ?open="${deviceConnectSheetOpenSignal.value}"
        label="Connect your devices"
        @sheet-scrim-click="${closeDeviceConnectSheet}"
      >
        <div class="header">
          <span class="header-title">Connect your devices</span>
          <p class="header-hint">
            Pair a Felicita Arc, Bookoo Scale, or Espresso Monitor to see live weight, flow, and pressure while you brew.
          </p>
        </div>
        <brew-device-connect-rows></brew-device-connect-rows>
        ${
          scaleConnected
            ? html`
                <div class="live-panel" translate="no">
                  <div class="live-metrics">
                    <div class="live-metric">
                      <span class="live-label">Weight</span>
                      <span class="live-value">${weight} g</span>
                    </div>
                    <div class="live-metric">
                      <span class="live-label">Flow</span>
                      <span class="live-value">${flow} g/s</span>
                    </div>
                  </div>
                  <div class="live-actions">
                    <brew-button variant="outlined" @button-click="${tareActiveScale}">
                      Tare (영점)
                    </brew-button>
                    <brew-button variant="filled" @button-click="${this._openTimer}">
                      Open Timer
                    </brew-button>
                  </div>
                </div>
              `
            : nothing
        }
        <details class="debug-details">
          <summary class="debug-summary">BLE 디버그 보기 (${BLE_DEBUG_BUILD})</summary>
          <div class="debug-box" translate="no">
            <div class="debug-header">
              BLE Debug (${BLE_DEBUG_BUILD}) · state: ${felicitaConnectionStateSignal.value}
            </div>
            <div>Device: ${debug.deviceName || "(none)"} · Stage: ${debug.stage}</div>
            <div>Rx: ${debug.packetCount} (ok: ${debug.decodedCount})</div>
            ${
              debug.services.length > 0
                ? html`<div>Services: ${debug.services.join(", ")}</div>`
                : nothing
            }
            ${
              debug.lastHex
                ? html`
                    <div>Raw (${debug.byteLength}B): ${debug.lastHex}</div>
                    <div>ASCII: ${debug.lastAscii}</div>
                  `
                : nothing
            }
            ${debug.lastError ? html`<div class="debug-error">Error: ${debug.lastError}</div>` : nothing}
            ${
              debug.logs.length > 0
                ? html`<div class="debug-logs">${debug.logs.join(" | ")}</div>`
                : nothing
            }
            <div class="debug-actions">
              <brew-button variant="text" @button-click="${connectFelicitaAllDevices}">
                Scan All BLE
              </brew-button>
              <brew-button variant="text" @button-click="${this._copyDebugLog}">
                ${this._copied ? "Copied!" : "Copy Log"}
              </brew-button>
            </div>
          </div>
        </details>
      </brew-bottom-sheet>
    `;
  }
}
