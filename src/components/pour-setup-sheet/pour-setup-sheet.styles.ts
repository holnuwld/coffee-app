import { css } from "lit";

export const PourSetupSheetStyles = css`
  :host {
    display: contents;
  }

  .sheet-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-bottom: 6px;
  }

  .header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .title {
    font-size: 19px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .subtitle {
    margin-top: 3px;
    font-size: 13px;
    font-weight: 600;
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

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .field-label {
    font-size: 13px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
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
    padding: 6px 11px;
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

  .inline-add {
    display: flex;
    gap: 6px;
  }

  .text-input,
  .select-input {
    width: 100%;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 10px;
    padding: 9px 12px;
    font-family: inherit;
    font-size: 14px;
    color: var(--brew-color-on-surface);
    background: var(--brew-color-surface);
    outline: none;
  }

  .text-input:focus,
  .select-input:focus {
    border-color: var(--brew-color-primary);
  }

  .add-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    border-radius: 10px;
    padding: 0 12px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .stepper-box {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--brew-color-surface-container);
    padding: 8px 12px;
    border-radius: 12px;
  }

  .step-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    width: 36px;
    height: 36px;
    border-radius: 10px;
    font-size: 18px;
    font-weight: 700;
    cursor: pointer;
  }

  .stepper-value {
    flex: 1;
    text-align: center;
    font-size: 18px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    font-variant-numeric: tabular-nums;
  }

  .stepper-sub {
    display: block;
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
    margin-top: 1px;
  }

  .range-slider {
    width: 100%;
    accent-color: var(--brew-color-primary);
    cursor: pointer;
  }

  .cta-btn {
    appearance: none;
    border: none;
    width: 100%;
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
    font-family: inherit;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
  }
`;
