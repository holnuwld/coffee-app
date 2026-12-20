import { css } from "lit";

export const TimerPageStyles = css`
  :host {
    display: block;
    height: 100%;
  }

  .screen {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    /* "safe" falls back to start-alignment once content (e.g. a long guided
     * recipe's Brew Steps card) overflows the viewport - plain "center"
     * keeps the flex line centered even then, pushing part of it (usually
     * the dial, being first) above the scrollable area with no way to
     * scroll up into it. */
    justify-content: safe center;
    gap: 28px;
    padding: 20px;
  }

  /* .content centers its children by default (align-items: center above),
   * but the sticky active-step banner needs to span the full row - and to
   * stay pinned via "top: 0" against .content's own scrollport rather than
   * sliding along with everything else - so it's stretched full width here
   * rather than in the component's own :host (which only knows its own
   * box, not this flex row's alignment). */
  brew-active-step-banner {
    align-self: stretch;
    width: 100%;
  }

  .devices-banner {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    box-sizing: border-box;
    padding: 10px 14px;
    border-radius: 16px;
    background: var(--brew-color-surface-container-low);
  }

  .devices-banner-header {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
  }

  .devices-banner-title {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--brew-color-on-surface);
  }

  .devices-banner-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 2px 0;
  }

  .devices-banner-row-label {
    font-size: 13px;
    color: var(--brew-color-on-surface-variant);
  }

  .devices-banner-footer {
    display: flex;
    justify-content: flex-end;
    margin-top: -4px;
  }

  .telemetry-row {
    display: flex;
    gap: 12px;
    width: 100%;
  }

  /* The dial plus its baked-in reset/clear/play-pause-or-seal controls -
   * see brew-timer-dial's own :host for why it can't shrink below 220px.
   * The side buttons float in the open space either side of the dial and
   * the fab overlaps its bottom rim (see .dial-fab below), so this reads
   * as one control cluster rather than a dial with a separate row beneath
   * it. */
  .dial-cluster {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    width: 100%;
  }

  .dial-side-btn {
    flex-shrink: 0;
  }

  /* Keeps the dial itself centered when only the reset button (left) is
   * showing and there's no "clear brew" button (right) yet to balance it -
   * an invisible stand-in the same size as a standard icon button. */
  .dial-side-spacer {
    flex-shrink: 0;
    width: var(--icon-button-size, 40px);
    height: var(--icon-button-size, 40px);
  }

  .dial-fab {
    position: absolute;
    left: 50%;
    bottom: 0;
    transform: translate(-50%, 35%);
    z-index: 1;
  }

  .dial-hint {
    font-size: 13px;
    color: var(--brew-color-on-surface-variant);
    text-align: center;
    margin: 0;
    /* The fab hangs ~25px below the dial's own bottom edge (see .dial-fab) -
     * a little extra clearance on top of .content's usual 28px gap so the
     * hint text doesn't read as crowded underneath it. */
    margin-top: 14px;
  }
  /* Pour Studio One-Screen HUD (Galaxy S25 optimized) */
  .pour-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--brew-page-background);
  }

  .pour-topbar {
    background: var(--brew-color-surface);
    border-bottom: 1px solid var(--brew-color-outline-variant);
    padding: 14px 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pour-header-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
  }

  @media (max-width: 839px) {
    .pour-header-row {
      padding-right: 50px;
    }
  }

  .pour-icon-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    width: 32px;
    height: 32px;
    border-radius: 9px;
    font-size: 16px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .pour-header-title {
    flex: 1;
    min-width: 0;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--brew-color-on-surface);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pour-ble-pill {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface-variant);
    border-radius: 999px;
    padding: 5px 9px;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
  }

  .pour-ble-pill.connected {
    background: var(--brew-color-tertiary-container);
    border-color: #a7f3d0;
    color: var(--brew-color-on-tertiary-container);
  }

  .pour-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }

  .pour-setup-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 8px;
    padding: 5px 9px;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }

  .scale-alert-banner {
    appearance: none;
    width: 100%;
    border: none;
    background: #dc2626;
    color: #ffffff;
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-family: inherit;
    cursor: pointer;
    box-shadow: 0 2px 10px rgba(220, 38, 38, 0.28);
  }

  .scale-alert-banner:active {
    background: #b91c1c;
  }

  .scale-alert-left {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: -0.01em;
  }

  .scale-alert-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #fee2e2;
    box-shadow: 0 0 0 0 rgba(254, 226, 226, 0.85);
    animation: scale-alert-dot-pulse 1.4s ease-in-out infinite;
  }

  @keyframes scale-alert-dot-pulse {
    0%,
    100% {
      box-shadow: 0 0 0 0 rgba(254, 226, 226, 0.8);
    }
    50% {
      box-shadow: 0 0 0 6px rgba(254, 226, 226, 0);
    }
  }

  .scale-alert-cta {
    background: rgba(255, 255, 255, 0.2);
    border: 1px solid rgba(255, 255, 255, 0.45);
    color: #ffffff;
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 800;
    white-space: nowrap;
  }

  .pour-dose-temp {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .pour-emphasis {
    background: var(--brew-page-background);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 12px;
    padding: 7px 12px;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    font-variant-numeric: tabular-nums;
  }

  .pour-emphasis-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .pour-emphasis-val {
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
  }

  .pour-dose-btn {
    appearance: none;
    width: 100%;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
  }

  .pour-dose-btn.scaled {
    background: var(--brew-color-tertiary-container);
    border-color: #a7f3d0;
  }

  .pour-dose-btn.scaled .pour-emphasis-label {
    color: var(--brew-color-on-tertiary-container);
  }

  .dose-editor-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    background: var(--brew-color-surface-container);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 10px;
  }

  .dose-editor-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
    white-space: nowrap;
  }

  .dose-editor-input {
    width: 64px;
    box-sizing: border-box;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 7px;
    padding: 4px 6px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    font-variant-numeric: tabular-nums;
  }

  .dose-editor-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 7px;
    padding: 5px 8px;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .dose-editor-btn.primary {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .pour-content {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 10px 14px 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .step-card {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 16px;
    padding: 11px 14px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .step-card.armed {
    background: #fffbeb;
    border-color: #fcd34d;
  }

  .step-card.running {
    border-color: #d0d5dd;
  }

  .step-card.overtime {
    background: #fef2f2;
    border-color: #fecaca;
    border-left: 4px solid #dc2626;
  }

  .step-card.upcoming-alert {
    background: #111827;
    border-color: #111827;
    color: #ffffff;
    animation: pour-alert-pulse 1s ease-in-out infinite;
  }

  @keyframes pour-alert-pulse {
    0%,
    100% {
      box-shadow: 0 0 0 0 rgba(217, 119, 6, 0.35);
    }
    50% {
      box-shadow: 0 0 0 5px rgba(217, 119, 6, 0.14);
    }
  }

  .step-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .step-main {
    font-size: 15px;
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .step-badge {
    font-size: 13px;
    font-weight: 800;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface-variant);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .step-card.armed .step-badge {
    background: #fde68a;
    color: #92400e;
  }

  .step-card.running .step-badge {
    background: var(--brew-color-tertiary-container);
    color: var(--brew-color-on-tertiary-container);
  }

  .step-card.upcoming-alert .step-badge {
    background: #d97706;
    color: #ffffff;
  }

  .step-card.overtime .step-badge {
    background: #dc2626;
    color: #ffffff;
    border-radius: 8px;
    padding: 3px 9px;
    font-size: 12px;
    font-weight: 800;
  }

  .step-card.overtime .step-sub {
    color: #991b1b;
  }

  .seg-timeline {
    display: flex;
    gap: 4px;
    margin-top: 4px;
  }

  .seg {
    height: 9px;
    border-radius: 5px;
    background: #e5e7eb;
    overflow: hidden;
  }

  .seg-fill {
    height: 100%;
    border-radius: 5px;
    transition: width 0.2s linear, background-color 0.2s ease;
  }

  .seg-fill.done {
    background: #059669;
  }

  .seg-fill.active {
    background: #2563eb;
  }

  .seg-fill.alert {
    background: #d97706;
  }

  .seg-labels {
    display: flex;
    gap: 4px;
    margin-top: 2px;
    font-size: 10px;
    font-weight: 700;
    color: var(--brew-color-outline);
    font-variant-numeric: tabular-nums;
  }

  .seg-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
  }

  .seg-label.done {
    color: var(--brew-color-on-surface-variant);
  }

  .seg-label.active {
    color: #2563eb;
  }

  .seg-label.alert {
    color: #d97706;
  }

  .step-card.upcoming-alert .seg {
    background: rgba(255, 255, 255, 0.2);
  }

  .step-card.upcoming-alert .seg-label {
    color: rgba(255, 255, 255, 0.65);
  }

  .step-card.upcoming-alert .seg-label.alert {
    color: #fcd34d;
  }

  .step-sub {
    font-size: 12px;
    color: var(--brew-color-on-surface-variant);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .step-card.armed .step-sub {
    color: #92400e;
  }

  .step-card.upcoming-alert .step-sub {
    color: #fde68a;
    font-weight: 600;
  }

  .unified-hud {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 14px 14px 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .hud-metrics-top {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 10px;
    font-variant-numeric: tabular-nums;
  }

  .hud-weight-wrap {
    display: flex;
    align-items: baseline;
    gap: 4px;
    white-space: nowrap;
    min-width: 0;
  }

  .hud-weight {
    font-size: clamp(36px, 10.5vw, 45px);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 0.95;
    color: #2563eb;
  }

  .hud-target {
    font-size: clamp(24px, 7vw, 30px);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1;
    color: var(--brew-color-on-surface);
  }

  .hud-flow-block {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    flex-shrink: 0;
    white-space: nowrap;
  }

  .hud-flow-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
  }

  .hud-flow-value-row {
    display: flex;
    align-items: baseline;
    gap: 3px;
  }

  .hud-flow-val {
    font-size: clamp(24px, 6.8vw, 29px);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 0.98;
    color: var(--brew-color-tertiary);
  }

  .hud-flow-unit {
    font-size: 13px;
    font-weight: 700;
    color: var(--brew-color-tertiary);
  }

  .pour-time-sub {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-outline);
    font-variant-numeric: tabular-nums;
  }

  .pour-progress-track {
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background: var(--brew-color-surface-container);
    overflow: hidden;
  }

  .pour-progress-fill {
    height: 100%;
    background: var(--brew-color-primary);
    border-radius: 999px;
    transition: width 0.12s linear, background-color 0.2s ease;
  }

  .pour-progress-fill.done {
    background: var(--brew-color-tertiary);
  }

  .pour-chart-wrap {
    padding-top: 8px;
    border-top: 1px solid var(--brew-color-outline-variant);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .pour-chart-legend {
    display: flex;
    gap: 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .pour-legend-line {
    display: inline-block;
    width: 8px;
    height: 3px;
    border-radius: 2px;
    vertical-align: middle;
    margin-right: 4px;
  }

  .pour-chart-svg {
    width: 100%;
    height: 112px;
    display: block;
  }

  .pour-controls {
    display: grid;
    grid-template-columns: 0.78fr 1.12fr 1.35fr 0.75fr;
    gap: 6px;
  }

  .pour-ctrl-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 12px;
    padding: 12px 6px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
  }

  .pour-ctrl-btn.primary {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .pour-ctrl-btn.emerald {
    background: var(--brew-color-tertiary);
    border-color: var(--brew-color-tertiary);
    color: #ffffff;
  }

  .pour-ctrl-btn.dose-ready {
    background: var(--brew-color-tertiary-container);
    border-color: #a7f3d0;
    color: var(--brew-color-on-tertiary-container);
  }

  .pour-ctrl-btn.ghost {
    background: var(--brew-color-surface-container);
    border-color: transparent;
  }

  .pour-ctrl-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .pour-timeline-card {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .pour-timeline-head {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 4px;
  }

  .pour-timeline-sub {
    font-size: 12px;
    font-weight: 500;
    color: var(--brew-color-on-surface-variant);
  }

  .pour-timeline-row {
    display: grid;
    grid-template-columns: 44px 1fr auto;
    align-items: start;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 10px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .pour-timeline-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .pour-timeline-label {
    font-size: 13px;
    font-weight: 700;
    color: inherit;
  }

  .pour-timeline-note {
    font-size: 11px;
    font-weight: 500;
    line-height: 1.35;
    color: var(--brew-color-on-surface-variant);
  }

  .pour-timeline-row.done .pour-timeline-note {
    color: var(--brew-color-outline);
  }

  .pour-timeline-weight {
    font-size: 13px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    white-space: nowrap;
  }

  .pour-timeline-row.done .pour-timeline-weight {
    color: var(--brew-color-outline);
  }

  .pour-timeline-row.active {
    background: var(--brew-color-surface-container);
    font-weight: 700;
  }

  .pour-timeline-row.done {
    color: var(--brew-color-outline);
  }

  .pour-timeline-time {
    font-size: 12px;
    color: var(--brew-color-on-surface-variant);
    font-weight: 600;
  }

  .pour-timeline-weight {
    font-weight: 700;
  }
`;
