import { css } from "lit";

export const MorePageStyles = css`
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
    padding: 8px 16px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  .summary-card {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 14px 10px;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    font-variant-numeric: tabular-nums;
  }

  .summary-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .summary-val {
    font-size: 20px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .summary-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .backup-card {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 18px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .card-title {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .card-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--brew-color-on-surface-variant);
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .btn {
    appearance: none;
    width: 100%;
    border: 1px solid transparent;
    border-radius: 12px;
    padding: 13px 16px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }

  .btn-primary {
    background: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .btn-secondary {
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-color: var(--brew-color-outline-variant);
  }

  .confirm-box {
    background: var(--brew-page-background);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 12px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .confirm-text {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--brew-color-on-surface);
  }

  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .btn-sm {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 9px;
    padding: 8px 14px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }

  .btn-confirm {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .status-text {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--brew-color-tertiary);
  }

  .status-text.error {
    color: var(--brew-color-error);
  }
`;
