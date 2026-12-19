import { css } from "lit";

export const PourSetupSheetStyles = css`
  :host {
    display: contents;
  }

  brew-bottom-sheet {
    --sheet-padding: 14px 16px calc(14px + env(safe-area-inset-bottom, 0px));
    --sheet-gap: 0px;
    --sheet-max-height: 94dvh;
    --sheet-overflow: hidden;
  }

  .sheet-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
    max-height: calc(94dvh - 28px - env(safe-area-inset-bottom, 0px));
  }

  .sheet-fields {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .header {
    flex-shrink: 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .title {
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .subtitle {
    margin-top: 2px;
    font-size: 12px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .close-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    width: 30px;
    height: 30px;
    border-radius: 9px;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    flex-shrink: 0;
  }

  .field-group {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .field-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .field-label-stack {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .field-label {
    font-size: 12px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
  }

  .field-hint {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .pill-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .pill {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface-variant);
    border-radius: 9px;
    padding: 5px 10px;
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

  .pill-add {
    border-style: dashed;
    background: transparent;
    color: var(--brew-color-on-surface-variant);
  }

  .temp-presets {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 5px;
  }

  .temp-presets .pill {
    padding: 5px 0;
    text-align: center;
  }

  .inline-add {
    display: flex;
    gap: 6px;
  }

  .text-input,
  .select-input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 10px;
    padding: 7px 10px;
    font-family: inherit;
    font-size: 13px;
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

  .stepper-inline,
  .stepper-box {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--brew-color-surface-container);
    padding: 5px 8px;
    border-radius: 10px;
  }

  .step-btn {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface);
    width: 30px;
    height: 30px;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
  }

  .stepper-value {
    flex: 1;
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 6px;
    min-width: 48px;
    text-align: center;
    font-size: 15px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    font-variant-numeric: tabular-nums;
  }

  .stepper-sub {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .range-slider {
    width: 100%;
    height: 20px;
    margin: 0;
    accent-color: var(--brew-color-primary);
    cursor: pointer;
  }

  .cta-btn {
    flex-shrink: 0;
    appearance: none;
    border: none;
    width: 100%;
    padding: 12px 16px;
    border-radius: 12px;
    background: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
    font-family: inherit;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
  }
`;
