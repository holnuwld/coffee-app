import { css } from "lit";

export const PourFinishSheetStyles = css`
  :host {
    display: contents;
  }

  .sheet-body {
    display: flex;
    flex-direction: column;
    gap: 13px;
    padding-bottom: 6px;
  }

  .header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .title {
    font-size: 18px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .subtitle {
    margin-top: 2px;
    font-size: 12px;
    color: var(--brew-color-on-surface-variant);
  }

  .close-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    width: 32px;
    height: 32px;
    border-radius: 9px;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    flex-shrink: 0;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: 1.25fr 0.75fr;
    gap: 8px;
  }

  .stat-card {
    background: var(--brew-color-surface-container-low);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-variant-numeric: tabular-nums;
  }

  .stat-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
  }

  .stat-val {
    font-size: 22px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .weight-editor {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .weight-input {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 8px;
    padding: 5px 6px;
    text-align: right;
    font-family: inherit;
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    font-variant-numeric: tabular-nums;
  }

  .weight-unit {
    font-size: 14px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
    flex-shrink: 0;
  }

  .time-editor {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .time-input {
    width: 48px;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 8px;
    padding: 5px 4px;
    text-align: center;
    font-family: inherit;
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    font-variant-numeric: tabular-nums;
  }

  .time-colon {
    font-size: 16px;
    font-weight: 800;
    color: var(--brew-color-on-surface-variant);
  }

  .time-nudge-row {
    display: flex;
    gap: 6px;
  }

  .nudge-btn {
    appearance: none;
    flex: 1;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 7px;
    padding: 4px 6px;
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
  }

  .tag-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .tag {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
    background: var(--brew-color-surface-container);
    padding: 3px 8px;
    border-radius: 6px;
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field-label {
    font-size: 12px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
  }

  .grind-next-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .grind-next-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface-variant);
    border-radius: 10px;
    padding: 9px 6px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .grind-next-btn.selected-finer {
    background: #1d4ed8;
    border-color: #1d4ed8;
    color: #ffffff;
  }

  .grind-next-btn.selected-keep {
    background: #059669;
    border-color: #059669;
    color: #ffffff;
  }

  .grind-next-btn.selected-coarser {
    background: #d97706;
    border-color: #d97706;
    color: #ffffff;
  }

  .pill-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .pill {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface-variant);
    border-radius: 10px;
    padding: 6px 10px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .pill.selected {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .star-picker {
    display: flex;
    gap: 6px;
  }

  .star-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    border-radius: 10px;
    width: 40px;
    height: 36px;
    font-size: 18px;
    color: #d1d5db;
    cursor: pointer;
  }

  .star-btn.filled {
    color: #d97706;
    background: #fffbeb;
    border-color: #fde68a;
  }

  .textarea-input {
    width: 100%;
    min-height: 70px;
    resize: vertical;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 10px;
    padding: 9px 12px;
    font-family: inherit;
    font-size: 14px;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    box-sizing: border-box;
  }

  .actions-row {
    display: grid;
    grid-template-columns: 1fr 1.6fr;
    gap: 8px;
  }

  .btn-ghost {
    appearance: none;
    border: none;
    padding: 13px 14px;
    border-radius: 12px;
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface);
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }

  .btn-primary {
    appearance: none;
    border: none;
    padding: 13px 14px;
    border-radius: 12px;
    background: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }
`;
