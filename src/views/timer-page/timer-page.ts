import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import "../../components/active-step-banner/brew-active-step-banner";
import "../../components/bottom-nav/brew-bottom-nav";
import "../../components/button/brew-button";
import "../../components/collapsible-banner/brew-collapsible-banner";
import "../../components/device-connect-action/brew-device-connect-action";
import "../../components/extraction-chart/brew-extraction-chart";
import "../../components/icon-button/brew-icon-button";
import "../../components/saved-brew-picker-sheet/brew-saved-brew-picker-sheet";
import "../../components/stat-tile/brew-stat-tile";
import "../../components/timer-controls/brew-timer-controls";
import "../../components/timer-dial/brew-timer-dial";
import "../../components/timer-recipe-panel/brew-timer-recipe-panel";
import "../../components/top-bar/brew-top-bar";
import {
  ARROW_BACK_ICON_SVG,
  CLOSE_ICON,
  PAUSE_ICON,
  PLAY_ICON,
  REFRESH_ICON,
  SETTINGS_ICON_SVG,
  STOP_ICON,
} from "../../shared/icons/icons";
import type { ISavedBrew } from "../../shared/interfaces/brew.interface";
import type { IPrimedRecipe } from "../../shared/interfaces/timer.interface";
import { getBrewTypeFeatures } from "../../shared/stores/brew-type-features.store";
import { savedBrewsSignal } from "../../shared/stores/brew.store";
import {
  anyScaleConnectedSignal,
  connectFelicitaScale,
  connectMonitor,
  connectScale,
  devicesBannerDismissedSignal,
  disconnectFelicitaScale,
  disconnectMonitor,
  disconnectScale,
  dismissDevicesBanner,
  felicitaConnectedSignal,
  felicitaConnectionStateSignal,
  monitorConnectionStateSignal,
  neverShowDevicesBannerAgain,
  scaleConnectionStateSignal,
  tareActiveScale,
} from "../../shared/stores/device-connection.store";
import type { IMyBrewRecipe } from "../../shared/data/my-recipes.data";
import {
  activePourRecipeSignal,
  activePourSetupSignal,
  applyCurrentWeightAsDoseAndTare,
  effectivePourRecipeSignal,
  exitPourSession,
  openFinishSheet,
  openSetupSheetForRecipe,
  pourActualDoseSignal,
  pourElapsedSecondsSignal,
  pourPhaseSignal,
  pourSamplesSignal,
  resetPourSession,
  setPourActualDose,
  startPourTimerManual,
  tareAndArmPour,
} from "../../shared/stores/pour-studio.store";
import {
  type GuidedTimerMode,
  clearPrimedRecipe,
  guidedModeSignal,
  primedRecipeSignal,
  primeTimerForSavedBrew,
  resetTimer,
  setGuidedMode,
  setGuidedTargetSeconds,
  stopSession,
  timerRunningSignal,
  timerSecondsSignal,
  toggleTimer,
} from "../../shared/stores/timer.store";
import {
  latestMonitorReadingSignal,
  latestScaleReadingSignal,
} from "../../shared/stores/telemetry.store";
import {
  requestScrollToTimerSettingsSection,
  showActiveStepBannerSignal,
} from "../../shared/stores/timer-settings.store";
import { responsiveScreenStyles } from "../../shared/styles/responsive.styles";
import { isWebBluetoothSupported } from "../../shared/utilities/web-bluetooth.utility";
import { TimerPageStyles } from "./timer-page.styles";

/** How long the "go to Settings to connect devices" notice stays up after "Never show again". */
const SETTINGS_NOTICE_DURATION_MS = 5000;

@customElement("timer-page")
export class TimerPage extends SignalWatcher(LitElement) {
  static styles = [TimerPageStyles, responsiveScreenStyles];

  @state() private _pickerOpen = false;
  @state() private _showSettingsNotice = false;
  @state() private _editingDose = false;
  @state() private _doseInputText = "";

  private _settingsNoticeTimeout: ReturnType<typeof setTimeout> | undefined;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._settingsNoticeTimeout);
  }

  private _onTargetMinutesChange(value: string): void {
    const minutes = Number.parseFloat(value);
    if (Number.isNaN(minutes) || minutes < 0) return;
    setGuidedTargetSeconds(minutes * 60);
  }

  private _openPicker = (): void => {
    this._pickerOpen = true;
  };

  private _onSavedBrewSelect(event: CustomEvent<ISavedBrew>): void {
    primeTimerForSavedBrew(event.detail);
    this._pickerOpen = false;
  }

  private _onNeverShowBanner = (): void => {
    neverShowDevicesBannerAgain();
    this._showSettingsNotice = true;
    clearTimeout(this._settingsNoticeTimeout);
    this._settingsNoticeTimeout = setTimeout(() => {
      this._showSettingsNotice = false;
    }, SETTINGS_NOTICE_DURATION_MS);
  };

  private _dismissSettingsNotice = (): void => {
    clearTimeout(this._settingsNoticeTimeout);
    this._showSettingsNotice = false;
  };

  /**
   * A compact, dismissible offer to pair whichever devices aren't connected yet - a device
   * already connected shows its icon in the top bar instead (every screen's `brew-top-bar`
   * now owns this globally) rather than staying listed here, and once both are connected
   * there's nothing left to offer so the banner disappears on its own. Devices are optional,
   * so someone who doesn't own either can dismiss this for the rest of the session instead of
   * it permanently pushing the dial/controls down. Also hidden for a primed recipe whose brew
   * type's `telemetryMode` is "off" (e.g. Aeropress) - pairing a device would be pointless when
   * nothing from it can be displayed or recorded for that brew type.
   */
  private _renderDevicesBanner(brewType: string | null): HTMLTemplateResult | typeof nothing {
    if (!isWebBluetoothSupported()) return nothing;
    if (brewType && getBrewTypeFeatures(brewType).telemetryMode === "off") return nothing;

    const scaleState = scaleConnectionStateSignal.value;
    const felicitaState = felicitaConnectionStateSignal.value;
    const monitorState = monitorConnectionStateSignal.value;
    const anyScaleConnected = scaleState === "connected" || felicitaState === "connected";
    const bothConnected = anyScaleConnected && monitorState === "connected";
    // Rendered (via `brew-collapsible-banner`'s `open`) rather than removed outright even
    // while closed, so dismissing it - or both devices finishing connecting - plays the exit
    // animation instead of the banner just vanishing mid-render.
    const bannerOpen = !devicesBannerDismissedSignal.value && !bothConnected;

    return html`
      <brew-collapsible-banner ?open="${bannerOpen}">
        <div class="devices-banner">
          <div class="devices-banner-header">
            <span class="devices-banner-title">Connect your devices</span>
            <brew-icon-button
              .svgIcon="${CLOSE_ICON}"
              size="14"
              style="--icon-button-size: 24px"
              aria-label="Dismiss"
              @icon-click="${dismissDevicesBanner}"
            ></brew-icon-button>
          </div>
          ${
            !anyScaleConnected
              ? html`
                  <div class="devices-banner-row">
                    <span class="devices-banner-row-label">Felicita Arc</span>
                    <brew-device-connect-action
                      state="${felicitaState}"
                      @connect-click="${connectFelicitaScale}"
                      @disconnect-click="${disconnectFelicitaScale}"
                    ></brew-device-connect-action>
                  </div>
                  <div class="devices-banner-row">
                    <span class="devices-banner-row-label">Bookoo Scale</span>
                    <brew-device-connect-action
                      state="${scaleState}"
                      @connect-click="${connectScale}"
                      @disconnect-click="${disconnectScale}"
                    ></brew-device-connect-action>
                  </div>
                `
              : nothing
          }
          ${
            monitorState !== "connected"
              ? html`
                  <div class="devices-banner-row">
                    <span class="devices-banner-row-label">Espresso Monitor</span>
                    <brew-device-connect-action
                      state="${monitorState}"
                      @connect-click="${connectMonitor}"
                      @disconnect-click="${disconnectMonitor}"
                    ></brew-device-connect-action>
                  </div>
                `
              : nothing
          }
          <div class="devices-banner-footer">
            <brew-button variant="text" @button-click="${this._onNeverShowBanner}"
              >Never show again</brew-button
            >
          </div>
        </div>
      </brew-collapsible-banner>
    `;
  }

  /**
   * Brief, dismissable pointer to Settings once someone picks "Never show again" above - the
   * banner's connect affordance is gone, so this is the one-time hint for where it moved. Gated
   * the same way as `_renderDevicesBanner` for the same reason.
   */
  private _renderSettingsNotice(brewType: string | null): HTMLTemplateResult | typeof nothing {
    if (!isWebBluetoothSupported()) return nothing;
    if (brewType && getBrewTypeFeatures(brewType).telemetryMode === "off") return nothing;

    return html`
      <brew-collapsible-banner ?open="${this._showSettingsNotice}">
        <div class="devices-banner">
          <div class="devices-banner-header">
            <span class="devices-banner-title">To access connected devices, go to Settings</span>
            <brew-icon-button
              .svgIcon="${CLOSE_ICON}"
              size="14"
              style="--icon-button-size: 24px"
              aria-label="Dismiss"
              @icon-click="${this._dismissSettingsNotice}"
            ></brew-icon-button>
          </div>
          <brew-button variant="text" href="/more/settings/general">Go to Settings</brew-button>
        </div>
      </brew-collapsible-banner>
    `;
  }

  /**
   * Gated on Web Bluetooth support and, when a recipe is primed, its brew type's
   * `telemetryMode` - some methods (starting with Aeropress) can't actually support device
   * telemetry, so their gauges are hidden regardless of what's connected. No primed recipe (the
   * generic stopwatch case) has no brew type to restrict on, so only the bluetooth check applies.
   */
  private _renderTelemetryRow(brewType: string | null): HTMLTemplateResult | typeof nothing {
    if (!isWebBluetoothSupported()) return nothing;
    if (brewType && getBrewTypeFeatures(brewType).telemetryMode !== "full") return nothing;

    const weight = latestScaleReadingSignal.value?.weightGrams.toFixed(1) ?? "--";
    const flowRate =
      latestScaleReadingSignal.value?.flowRateGramsPerSecond.toFixed(1) ?? "--";
    const pressure = latestMonitorReadingSignal.value?.pressureBar.toFixed(1) ?? "--";
    const scaleConnected =
      scaleConnectionStateSignal.value === "connected" ||
      felicitaConnectionStateSignal.value === "connected";

    return html`
      <div class="telemetry-row" translate="no">
        <brew-stat-tile value="${weight}" label="Weight (g)"></brew-stat-tile>
        ${
          scaleConnected && monitorConnectionStateSignal.value !== "connected"
            ? html`<brew-stat-tile value="${flowRate}" label="Flow (g/s)"></brew-stat-tile>`
            : html`<brew-stat-tile value="${pressure}" label="Pressure (bar)"></brew-stat-tile>`
        }
      </div>
      ${
        scaleConnected
          ? html`
              <div style="display: flex; justify-content: center; margin-top: 4px;">
                <brew-button variant="outlined" @button-click="${tareActiveScale}">
                  Tare (영점)
                </brew-button>
              </div>
            `
          : nothing
      }
    `;
  }

  /**
   * Gated on Web Bluetooth support only - `brew-extraction-chart` picks its own empty state
   * from there (an invitation to connect a device, then "Waiting for data…" once one has, per
   * `anyDeviceConnectedThisSessionSignal`), so a supported browser always sees this card even
   * before ever connecting anything, rather than the chart's whole spot being absent. Also
   * gated on the primed recipe's brew type's `telemetryMode` not being "off" (see
   * `_renderTelemetryRow`'s doc comment) - no primed recipe skips that check.
   */
  private _renderExtractionChart(brewType: string | null): HTMLTemplateResult | typeof nothing {
    if (!isWebBluetoothSupported()) return nothing;
    if (brewType && getBrewTypeFeatures(brewType).telemetryMode === "off") return nothing;

    return html`<brew-extraction-chart></brew-extraction-chart>`;
  }

  /**
   * The dial plus its baked-in controls: a reset button floating to the
   * dial's left, an optional "clear brew" button floating to its right (only
   * once a recipe is primed), and a play/pause-or-stop/seal fab overlapping
   * the dial's bottom rim - all absent while `isIdle`, when
   * `brew-timer-controls` owns the "start now / choose a saved brew" prompt
   * instead. `sealing` mirrors the old `TimerControls` "active" branch: a
   * running timer with a scale or monitor connected swaps the fab to
   * Stop/Seal (ends and saves the shot) instead of Play/Pause.
   */
  private _renderDialCluster(
    isIdle: boolean,
    running: boolean,
    recipe: IPrimedRecipe | null,
    dialTemplate: HTMLTemplateResult,
  ): HTMLTemplateResult {
    const sealing =
      running &&
      (scaleConnectionStateSignal.value === "connected" ||
        felicitaConnectionStateSignal.value === "connected" ||
        monitorConnectionStateSignal.value === "connected");

    return html`
      <div class="dial-cluster">
        ${
          !isIdle
            ? html`
                <brew-icon-button
                  class="dial-side-btn dial-reset-btn"
                  .svgIcon="${REFRESH_ICON}"
                  aria-label="Reset"
                  @icon-click="${resetTimer}"
                ></brew-icon-button>
              `
            : nothing
        }
        ${dialTemplate}
        ${
          !isIdle
            ? recipe !== null
              ? html`
                  <brew-icon-button
                    class="dial-side-btn dial-clear-btn"
                    .svgIcon="${CLOSE_ICON}"
                    aria-label="Clear brew"
                    @icon-click="${clearPrimedRecipe}"
                  ></brew-icon-button>
                `
              : html`<span class="dial-side-spacer"></span>`
            : nothing
        }
        ${
          !isIdle
            ? sealing
              ? html`
                  <brew-icon-button
                    class="dial-fab"
                    variant="fab"
                    size="28"
                    .svgIcon="${STOP_ICON}"
                    aria-label="Stop and seal"
                    @icon-click="${stopSession}"
                  ></brew-icon-button>
                `
              : html`
                  <brew-icon-button
                    class="dial-fab"
                    variant="fab"
                    size="28"
                    .svgIcon="${running ? PAUSE_ICON : PLAY_ICON}"
                    aria-label="${running ? "Pause" : "Start"}"
                    @icon-click="${toggleTimer}"
                  ></brew-icon-button>
                `
            : nothing
        }
      </div>
      ${
        !isIdle
          ? html`
              <p class="dial-hint">
                ${
                  sealing
                    ? "Recording · Stop/Seal ends & saves this shot."
                    : running
                      ? "Brewing in progress…"
                      : "Tap play to start your pour-over timer."
                }
              </p>
            `
          : nothing
      }
    `;
  }

  private _formatMmSs(seconds: number): string {
    const safe = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
  }

  private _renderPourChart(recipe: IMyBrewRecipe): HTMLTemplateResult {
    const samples = pourSamplesSignal.value;
    const width = 360;
    const height = 112;
    const maxW = Math.max(recipe.water, ...samples.map((s) => s.w), 50) * 1.1;
    const maxT = Math.max(recipe.totalTime, ...samples.map((s) => s.t), 30);

    if (samples.length < 2) {
      return html`
        <svg class="pour-chart-svg" viewBox="0 0 ${width} ${height}">
          <line
            x1="0"
            y1="${height - 8}"
            x2="${width}"
            y2="${height - 8}"
            stroke="#EAECF0"
            stroke-width="1"
          ></line>
          <text
            x="${width / 2}"
            y="${height / 2}"
            text-anchor="middle"
            fill="#9CA3AF"
            font-size="12"
          >
            영점 후 물을 부으면 실시간 그래프가 표시됩니다
          </text>
        </svg>
      `;
    }

    const weightPoints = samples
      .map((s) => {
        const x = (s.t / maxT) * width;
        const y = height - 8 - (Math.max(0, s.w) / maxW) * (height - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const flowPoints = samples
      .map((s) => {
        const x = (s.t / maxT) * width;
        const y = height - 8 - (Math.min(15, Math.max(0, s.f)) / 15) * (height - 18);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    return html`
      <svg class="pour-chart-svg" viewBox="0 0 ${width} ${height}">
        <line
          x1="0"
          y1="${height - 8}"
          x2="${width}"
          y2="${height - 8}"
          stroke="#EAECF0"
          stroke-width="1"
        ></line>
        <polyline
          fill="none"
          stroke="#10B981"
          stroke-width="2"
          stroke-opacity="0.7"
          points="${flowPoints}"
        ></polyline>
        <polyline
          fill="none"
          stroke="#111827"
          stroke-width="2.5"
          stroke-linejoin="round"
          stroke-linecap="round"
          points="${weightPoints}"
        ></polyline>
      </svg>
    `;
  }

  private _applyDoseOverride(baseDose: number): void {
    const parsed = Number.parseFloat(this._doseInputText);
    if (Number.isFinite(parsed) && parsed > 0) {
      setPourActualDose(Math.abs(parsed - baseDose) < 0.05 ? null : parsed);
    }
    this._editingDose = false;
  }

  private _renderPourStudioHud(
    recipe: IMyBrewRecipe,
    baseRecipe: IMyBrewRecipe,
  ): HTMLTemplateResult {
    const setup = activePourSetupSignal.value;
    const isScaled = pourActualDoseSignal.value !== null;
    const phase = pourPhaseSignal.value;
    const elapsedSec = pourElapsedSecondsSignal.value;
    const latest = latestScaleReadingSignal.value;
    const weight = latest?.weightGrams ?? 0;
    const flow = Math.max(0, latest?.flowRateGramsPerSecond ?? 0);
    const connected = anyScaleConnectedSignal.value;
    const scaleName = felicitaConnectedSignal.value ? "Felicita" : "Scale";

    let activeIdx = 0;
    for (let i = 0; i < recipe.steps.length; i++) {
      if (elapsedSec >= recipe.steps[i].time) activeIdx = i;
    }
    const step = recipe.steps[activeIdx];
    const next = activeIdx + 1 < recipe.steps.length ? recipe.steps[activeIdx + 1] : null;
    const remaining =
      step.duration > 0 ? Math.max(0, step.time + step.duration - elapsedSec) : null;
    const isActiveOrStopped = phase === "running" || phase === "stopped";
    const isOvertime = isActiveOrStopped && elapsedSec >= recipe.totalTime;
    const overtimeSec = Math.max(0, elapsedSec - recipe.totalTime);
    const isUpcomingAlert =
      phase === "running" &&
      !isOvertime &&
      next !== null &&
      remaining !== null &&
      remaining >= 1 &&
      remaining <= 5;
    const isBrewStarted = isActiveOrStopped || elapsedSec > 0;
    const canApplyDose =
      (!isActiveOrStopped || (phase === "running" && elapsedSec <= 10 && weight <= 50)) &&
      weight >= 1.0 &&
      weight <= 200;

    let stepCardClass = "step-card";
    let stepBadge = "대기";
    let stepMain = `${step.label}${step.delta > 0 ? ` · +${step.delta}g → ${step.target}g` : ""}`;
    let stepSub = "물을 부어 자동 시작하거나 [시작] 버튼으로 수동 시작";

    if (phase === "settling") {
      stepCardClass = "step-card";
      stepBadge = "안정화 중";
      stepMain = `첫 단계: ${step.label}${step.delta > 0 ? ` (+${step.delta}g)` : ""}`;
      stepSub = "저울이 0g으로 안정되면 자동 시작 대기 상태로 전환됩니다";
    } else if (phase === "armed") {
      stepCardClass = "step-card armed";
      stepBadge = "자동 시작 대기";
      stepMain = `첫 단계: ${step.label}${step.delta > 0 ? ` (+${step.delta}g)` : ""}`;
      stepSub = "물을 부으면 자동 시작 · 또는 [시작] 버튼 누르기";
    } else if (isOvertime) {
      stepCardClass = "step-card overtime";
      stepBadge = `+${this._formatMmSs(overtimeSec)}`;
      stepMain = `${step.label}${step.delta > 0 ? ` · +${step.delta}g → ${step.target}g` : ""}`;
      stepSub = "목표 시간 초과 · 추출을 마치면 [완료 · 저장]을 누르세요";
    } else if (isUpcomingAlert && next) {
      const nextDelta = next.delta > 0 ? ` (+${next.delta}g → ${next.target}g)` : "";
      stepCardClass = "step-card upcoming-alert";
      stepBadge = `${remaining}초 후`;
      stepMain = `다음: ${next.label}${nextDelta}`;
      stepSub = next.note;
    } else if (isActiveOrStopped) {
      stepCardClass = "step-card running";
      stepBadge = remaining !== null ? `남은 ${this._formatMmSs(remaining)}` : "완료 단계";
      stepMain = `${step.label}${step.delta > 0 ? ` · +${step.delta}g → ${step.target}g` : ""}`;
      stepSub = step.note;
    }

    const timedSteps = recipe.steps.filter((s) => s.duration > 0);
    const totalTimedDur = timedSteps.reduce((acc, s) => acc + s.duration, 0) || 1;
    const segments = timedSteps.map((s, idx) => {
      const flex = ((s.duration / totalTimedDur) * 100).toFixed(2);
      let fillPct = 0;
      let fillCls = "";
      let labelCls = "";
      if (isActiveOrStopped && elapsedSec >= s.time + s.duration) {
        fillPct = 100;
        fillCls = "done";
        labelCls = "done";
      } else if (isActiveOrStopped && idx === activeIdx) {
        fillPct = Math.min(100, Math.max(0, ((elapsedSec - s.time) / s.duration) * 100));
        fillCls = isUpcomingAlert ? "alert" : "active";
        labelCls = isUpcomingAlert ? "alert" : "active";
      }
      return { flex, fillPct, fillCls, label: s.label, labelCls };
    });

    const pct = Math.min(100, Math.max(0, (weight / step.target) * 100));
    const reached = weight >= step.target - 0.5;

    return html`
      <div class="pour-screen">
        <header class="pour-topbar">
          <div class="pour-header-row">
            <button
              type="button"
              class="pour-icon-btn"
              aria-label="뒤로"
              @click="${exitPourSession}"
            >
              ←
            </button>
            <span class="pour-header-title">${recipe.title}</span>
            ${
              connected
                ? html`
                    <button
                      type="button"
                      class="pour-ble-pill connected"
                      translate="no"
                      @click="${disconnectFelicitaScale}"
                    >
                      <span class="pour-dot"></span>
                      <span>${scaleName}</span>
                    </button>
                  `
                : nothing
            }
            <button
              type="button"
              class="pour-setup-btn"
              @click="${() => openSetupSheetForRecipe(baseRecipe)}"
            >
              세팅
            </button>
          </div>
          ${
            !connected
              ? html`
                  <button
                    type="button"
                    class="scale-alert-banner"
                    @click="${connectFelicitaScale}"
                  >
                    <span class="scale-alert-left">
                      <span class="scale-alert-dot"></span>
                      <span>저울 미연결</span>
                    </span>
                    <span class="scale-alert-cta">탭하여 연결</span>
                  </button>
                `
              : nothing
          }
          <div class="pour-dose-temp" translate="no">
            <button
              type="button"
              class="pour-emphasis pour-dose-btn ${isScaled ? "scaled" : ""}"
              @click="${() => {
                this._editingDose = !this._editingDose;
                this._doseInputText = String(recipe.dose);
              }}"
            >
              <span class="pour-emphasis-label">
                ${isScaled ? "원두 · 비율 반영" : "원두 (탭 수정)"}
              </span>
              <span class="pour-emphasis-val">${recipe.dose}g</span>
            </button>
            <div class="pour-emphasis">
              <span class="pour-emphasis-label">물온도</span>
              <span class="pour-emphasis-val">${setup?.waterTemp ?? recipe.defaultTemp}°C</span>
            </div>
          </div>
          ${
            this._editingDose
              ? html`
                  <div class="dose-editor-bar" translate="no">
                    <span class="dose-editor-label">실제 원두(g)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="200"
                      class="dose-editor-input"
                      .value="${this._doseInputText}"
                      @input="${(e: Event) => {
                        this._doseInputText = (e.target as HTMLInputElement).value;
                      }}"
                      @keydown="${(e: KeyboardEvent) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          this._applyDoseOverride(baseRecipe.dose);
                        }
                      }}"
                    />
                    <button
                      type="button"
                      class="dose-editor-btn primary"
                      @click="${() => this._applyDoseOverride(baseRecipe.dose)}"
                    >
                      적용
                    </button>
                    ${
                      isScaled
                        ? html`
                            <button
                              type="button"
                              class="dose-editor-btn"
                              @click="${() => {
                                setPourActualDose(null);
                                this._editingDose = false;
                              }}"
                            >
                              기준(${baseRecipe.dose}g)
                            </button>
                          `
                        : nothing
                    }
                    <button
                      type="button"
                      class="dose-editor-btn"
                      @click="${() => {
                        this._editingDose = false;
                      }}"
                    >
                      닫기
                    </button>
                  </div>
                `
              : nothing
          }
        </header>

        <div class="pour-content">
          <div class="${stepCardClass}" translate="no">
            <div class="step-card-top">
              <span class="step-main">${stepMain}</span>
              <span class="step-badge">${stepBadge}</span>
            </div>
            <span class="step-sub">${stepSub}</span>
            <div class="seg-timeline">
              ${segments.map(
                (seg) => html`
                  <div class="seg" style="flex: ${seg.flex}">
                    <div
                      class="seg-fill ${seg.fillCls}"
                      style="width: ${seg.fillPct.toFixed(1)}%"
                    ></div>
                  </div>
                `,
              )}
            </div>
            <div class="seg-labels">
              ${segments.map(
                (seg) => html`
                  <div class="seg-label ${seg.labelCls}" style="flex: ${seg.flex}">
                    ${seg.label}
                  </div>
                `,
              )}
            </div>
          </div>

          <div class="unified-hud" translate="no">
            <div class="hud-metrics-top">
              <div class="hud-weight-wrap">
                <span class="hud-weight">${weight.toFixed(1)}</span>
                <span class="hud-target">/ ${step.target}g</span>
              </div>
              <div class="hud-flow-block">
                <span class="hud-flow-label">유량</span>
                <div class="hud-flow-value-row">
                  <span class="hud-flow-val">${flow.toFixed(1)}</span>
                  <span class="hud-flow-unit">g/s</span>
                </div>
              </div>
            </div>
            <div class="pour-progress-track">
              <div
                class="pour-progress-fill ${reached ? "done" : ""}"
                style="width: ${pct.toFixed(1)}%"
              ></div>
            </div>
            <div class="pour-time-sub">
              <span>경과 ${this._formatMmSs(elapsedSec)} / ${this._formatMmSs(recipe.totalTime)}</span>
              <span>
                ${
                  isOvertime
                    ? "완료 · 저장 대기"
                    : next
                      ? `다음 단계 ${this._formatMmSs(next.time)}`
                      : `목표 ${this._formatMmSs(recipe.totalTime)}`
                }
              </span>
            </div>
            <div class="pour-chart-wrap">
              <div class="pour-chart-legend">
                <span><i class="pour-legend-line" style="background: #111827"></i>무게</span>
                <span><i class="pour-legend-line" style="background: #10B981"></i>유량</span>
              </div>
              ${this._renderPourChart(recipe)}
            </div>
          </div>

          <div class="pour-controls">
            <button type="button" class="pour-ctrl-btn" @click="${tareAndArmPour}">
              ${phase === "armed" ? "영점✓" : phase === "settling" ? "안정화..." : "영점"}
            </button>
            <button
              type="button"
              class="pour-ctrl-btn ${canApplyDose ? "dose-ready" : ""}"
              ?disabled="${!canApplyDose}"
              @click="${applyCurrentWeightAsDoseAndTare}"
            >
              ${canApplyDose ? `원두 ${weight.toFixed(1)}g` : "원두 영점"}
            </button>
            ${
              isBrewStarted
                ? html`
                    <button
                      type="button"
                      class="pour-ctrl-btn emerald"
                      @click="${openFinishSheet}"
                    >
                      완료 · 저장
                    </button>
                  `
                : html`
                    <button
                      type="button"
                      class="pour-ctrl-btn primary"
                      @click="${startPourTimerManual}"
                    >
                      시작
                    </button>
                  `
            }
            <button type="button" class="pour-ctrl-btn ghost" @click="${resetPourSession}">
              리셋
            </button>
          </div>

          <div class="pour-timeline-card">
            <div class="pour-timeline-head">
              <span>단계 타임라인</span>
              <span class="pour-timeline-sub">
                총 ${recipe.water}g · ${this._formatMmSs(recipe.totalTime)}
              </span>
            </div>
            ${recipe.steps.map((s, idx) => {
              const cls = idx < activeIdx ? "done" : idx === activeIdx ? "active" : "";
              const mark = idx < activeIdx ? "✓ " : idx === activeIdx ? "▶ " : "";
              return html`
                <div class="pour-timeline-row ${cls}">
                  <span class="pour-timeline-time">${this._formatMmSs(s.time)}</span>
                  <div class="pour-timeline-main">
                    <span class="pour-timeline-label">
                      ${mark}${s.label}${s.delta > 0 ? ` (+${s.delta}g)` : ""}
                    </span>
                    ${s.note ? html`<span class="pour-timeline-note">${s.note}</span>` : nothing}
                  </div>
                  <span class="pour-timeline-weight">${s.target}g</span>
                </div>
              `;
            })}
          </div>
        </div>
      </div>
    `;
  }

  render(): HTMLTemplateResult {
    const basePourRecipe = activePourRecipeSignal.value;
    const effectivePourRecipe = effectivePourRecipeSignal.value;
    if (basePourRecipe && effectivePourRecipe) {
      return this._renderPourStudioHud(effectivePourRecipe, basePourRecipe);
    }

    const running = timerRunningSignal.value;
    const recipe = primedRecipeSignal.value;
    const mode: GuidedTimerMode = guidedModeSignal.value;
    const targetSeconds = recipe?.targetSeconds ?? null;
    const isCountdown = recipe !== null && mode === "countdown" && targetSeconds !== null;
    const dialSeconds = isCountdown
      ? Math.max(0, (targetSeconds as number) - timerSecondsSignal.value)
      : timerSecondsSignal.value;
    // A defined brew guide (matched via `BREW_GUIDE`, not just any saved custom type) gets its name in the title - a plain/unmatched stopwatch keeps the generic one.
    const title = recipe?.brewType ? `${recipe.brewType} Timer` : "Pour-over Timer";
    // Never primed and never started - the base screen's "start now or pick a brew" choice. Once either happens (running, or a recipe is primed) this stays false for the rest of this stopwatch/brew.
    const isIdle = recipe === null && !running && timerSecondsSignal.value === 0;
    const hasSavedBrews = savedBrewsSignal.value.length > 0;
    // Reflects the guided timer's own progress, not device-connection state - shown whether or not a scale/monitor is connected.
    const guidedSteps = recipe?.steps ?? null;
    const showActiveStepBanner =
      guidedSteps !== null && guidedSteps.length > 0 && running && showActiveStepBannerSignal.value;

    return html`
      <div class="screen">
        <brew-top-bar title="${title}" .icon="${ARROW_BACK_ICON_SVG}" href="/more">
          <brew-icon-button
            slot="trailing"
            .svgIcon="${SETTINGS_ICON_SVG}"
            href="/more/settings/general"
            aria-label="Timer settings"
            @click="${requestScrollToTimerSettingsSection}"
          ></brew-icon-button>
        </brew-top-bar>

        <div class="content">
          ${
            showActiveStepBanner
              ? html`<brew-active-step-banner
                  .steps="${guidedSteps}"
                  elapsed-seconds="${timerSecondsSignal.value}"
                ></brew-active-step-banner>`
              : nothing
          }
          ${this._renderDevicesBanner(recipe?.brewType ?? null)}
          ${this._renderSettingsNotice(recipe?.brewType ?? null)}
          ${this._renderDialCluster(
            isIdle,
            running,
            recipe,
            html`
              <brew-timer-dial
                ?countdown="${isCountdown}"
                ?idle="${isIdle}"
                seconds="${dialSeconds}"
              ></brew-timer-dial>
            `,
          )}
          ${
            recipe
              ? html`
                  <brew-timer-recipe-panel
                    .recipe="${recipe}"
                    mode="${mode}"
                    elapsed-seconds="${timerSecondsSignal.value}"
                    @mode-change="${(e: CustomEvent<GuidedTimerMode>) => setGuidedMode(e.detail)}"
                    @target-change="${(e: CustomEvent<string>) =>
                      this._onTargetMinutesChange(e.detail)}"
                  ></brew-timer-recipe-panel>
                `
              : nothing
          }
          ${this._renderTelemetryRow(recipe?.brewType ?? null)}
          ${this._renderExtractionChart(recipe?.brewType ?? null)}
          ${
            isIdle
              ? html`
                  <brew-timer-controls
                    ?has-saved-brews="${hasSavedBrews}"
                    @start-click="${toggleTimer}"
                    @choose-saved-click="${this._openPicker}"
                  ></brew-timer-controls>
                `
              : nothing
          }
        </div>

        <brew-bottom-nav active="more"></brew-bottom-nav>
        <brew-saved-brew-picker-sheet
          ?open="${this._pickerOpen}"
          @saved-brew-select="${(e: CustomEvent<ISavedBrew>) => this._onSavedBrewSelect(e)}"
          @sheet-scrim-click="${() => {
            this._pickerOpen = false;
          }}"
        ></brew-saved-brew-picker-sheet>
      </div>
    `;
  }
}
