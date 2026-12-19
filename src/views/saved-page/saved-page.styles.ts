import { css } from "lit";

export const SavedPageStyles = css`
  :host {
    display: block;
    height: 100%;
  }

  .screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--brew-page-background);
  }

  .content {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 12px 16px 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .empty-card {
    background: var(--brew-color-surface);
    border: 1px dashed var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 28px 16px;
    text-align: center;
    color: var(--brew-color-on-surface-variant);
    font-size: 13px;
    line-height: 1.5;
  }

  .log-card {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 14px 15px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .log-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }

  .log-title {
    font-size: 15px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
  }

  .log-meta {
    margin-top: 2px;
    font-size: 13px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
    font-variant-numeric: tabular-nums;
  }

  .log-bean {
    font-weight: 500;
    color: var(--brew-color-on-surface-variant);
  }

  .log-date {
    font-size: 11px;
    color: var(--brew-color-on-surface-variant);
    white-space: nowrap;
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

  .grind-next-badge {
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 6px;
  }

  .grind-next-badge.finer {
    background: #eff6ff;
    color: #1d4ed8;
  }

  .grind-next-badge.keep {
    background: var(--brew-color-tertiary-container);
    color: var(--brew-color-on-tertiary-container);
  }

  .grind-next-badge.coarser {
    background: #fffbeb;
    color: #92400e;
  }

  .taste-tag {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    padding: 2px 8px;
    border-radius: 999px;
  }

  .review-text {
    font-size: 13px;
    color: var(--brew-color-on-surface);
    background: var(--brew-page-background);
    padding: 9px 11px;
    border-radius: 10px;
    white-space: pre-wrap;
  }

  .log-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 6px;
    border-top: 1px solid var(--brew-color-outline-variant);
  }

  .stars {
    display: inline-flex;
    gap: 2px;
    font-size: 14px;
    color: #e5e7eb;
  }

  .stars .filled {
    color: #d97706;
  }

  .footer-btns {
    display: flex;
    gap: 6px;
  }

  .btn-sm {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 8px;
    padding: 6px 10px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .btn-primary-sm {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .btn-danger-sm {
    background: var(--brew-color-error-container);
    border-color: transparent;
    color: var(--brew-color-error);
  }

  .editor {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--brew-color-outline-variant);
  }

  .editor-label {
    font-size: 12px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
  }

  .time-editor {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .time-input {
    width: 48px;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 8px;
    padding: 6px 4px;
    text-align: center;
    font-family: inherit;
    font-size: 15px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    font-variant-numeric: tabular-nums;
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
    border-radius: 9px;
    padding: 8px 4px;
    font-family: inherit;
    font-size: 11px;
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
    border-radius: 9px;
    padding: 5px 9px;
    font-family: inherit;
    font-size: 11px;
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
    border-radius: 9px;
    width: 38px;
    height: 34px;
    font-size: 16px;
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
    min-height: 68px;
    resize: vertical;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 10px;
    padding: 8px 10px;
    font-family: inherit;
    font-size: 13px;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    box-sizing: border-box;
  }

  .legacy-details {
    margin-top: 8px;
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 14px;
    overflow: hidden;
  }

  .legacy-summary {
    padding: 12px 14px;
    font-size: 13px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
    cursor: pointer;
    list-style: none;
  }

  .legacy-list {
    padding: 0 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
`;
