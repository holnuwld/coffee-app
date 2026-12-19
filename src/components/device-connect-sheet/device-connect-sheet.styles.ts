import { css } from "lit";

export const DeviceConnectSheetStyles = css`
  :host {
    display: contents;
  }

  .header {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 8px;
  }

  .header-title {
    font-size: 20px;
    font-weight: 500;
    color: var(--brew-color-on-surface);
  }

  .header-hint {
    margin: 0;
    font-size: 13px;
    color: var(--brew-color-on-surface-variant);
    line-height: 1.5;
  }

  .live-panel {
    margin-top: 12px;
    padding: 12px;
    border-radius: 12px;
    background: var(--brew-color-surface-container);
    border: 1px solid var(--brew-color-outline-variant);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .live-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .live-metric {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .live-label {
    font-size: 11px;
    color: var(--brew-color-on-surface-variant);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .live-value {
    font-size: 18px;
    font-weight: 600;
    color: var(--brew-color-on-surface);
    font-variant-numeric: tabular-nums;
  }

  .live-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  .debug-details {
    margin-top: 10px;
  }

  .debug-summary {
    font-size: 12px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
    cursor: pointer;
    padding: 4px 2px;
    list-style: none;
  }

  .debug-box {
    margin-top: 6px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--brew-color-surface-container);
    border: 1px solid var(--brew-color-outline-variant);
    color: var(--brew-color-on-surface-variant);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    line-height: 1.45;
    word-break: break-all;
  }

  .debug-header {
    font-weight: 600;
    color: var(--brew-color-on-surface);
    margin-bottom: 2px;
  }

  .debug-logs {
    margin-top: 4px;
    opacity: 0.85;
  }

  .debug-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 6px;
    flex-wrap: wrap;
  }

  .debug-error {
    color: var(--brew-color-error);
    margin-top: 4px;
  }
`;
