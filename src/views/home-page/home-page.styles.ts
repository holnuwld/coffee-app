import { css } from "lit";

export const HomePageStyles = css`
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

  .scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: flex;
    flex-direction: column;
    padding-bottom: 12px;
  }

  .header {
    padding: 16px 16px 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 40px;
  }

  .brand-title {
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--brew-color-on-surface);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  @media (max-width: 839px) {
    .header-actions {
      margin-right: 48px;
    }
  }

  .scale-bar {
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 14px;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .scale-bar.connected {
    background: var(--brew-color-tertiary-container);
    border-color: #a7f3d0;
  }

  .scale-status {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--brew-color-outline);
    flex-shrink: 0;
  }

  .scale-bar.connected .status-dot {
    background: var(--brew-color-tertiary);
    box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.18);
  }

  .scale-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .scale-name {
    font-size: 12px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .scale-readout {
    font-size: 12px;
    color: var(--brew-color-on-surface-variant);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .scale-bar.connected .scale-readout {
    color: var(--brew-color-on-tertiary-container);
    font-weight: 700;
  }

  .scale-actions {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }

  .btn {
    appearance: none;
    border: 1px solid transparent;
    border-radius: 9px;
    padding: 7px 11px;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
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

  .btn-ghost {
    background: var(--brew-color-surface-container);
    color: var(--brew-color-on-surface);
  }

  .recipes-section {
    padding: 4px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .section-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }

  .section-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--brew-color-on-surface);
  }

  .section-sub {
    font-size: 12px;
    color: var(--brew-color-on-surface-variant);
  }

  .chip-row {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .chip-row::-webkit-scrollbar {
    display: none;
  }

  .chip {
    appearance: none;
    border: 1px solid var(--brew-color-outline-variant);
    background: var(--brew-color-surface);
    color: var(--brew-color-on-surface-variant);
    border-radius: 999px;
    padding: 6px 13px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .chip.active {
    background: var(--brew-color-primary);
    border-color: var(--brew-color-primary);
    color: var(--brew-color-on-primary);
  }

  .recipe-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .recipe-card {
    appearance: none;
    width: 100%;
    text-align: left;
    font-family: inherit;
    background: var(--brew-color-surface);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 18px;
    padding: 15px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    cursor: pointer;
  }

  .recipe-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .recipe-title {
    font-size: 17px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }

  .dripper-badge {
    font-size: 11px;
    font-weight: 700;
    color: var(--brew-color-on-surface-variant);
    background: var(--brew-color-surface-container);
    padding: 3px 9px;
    border-radius: 7px;
    flex-shrink: 0;
  }

  .recipe-key-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    font-variant-numeric: tabular-nums;
  }

  .key-metric {
    background: var(--brew-page-background);
    border: 1px solid var(--brew-color-outline-variant);
    border-radius: 12px;
    padding: 8px 12px;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  .key-metric-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--brew-color-on-surface-variant);
  }

  .key-metric-val {
    font-size: 18px;
    font-weight: 800;
    color: var(--brew-color-on-surface);
    letter-spacing: -0.02em;
  }
`;
