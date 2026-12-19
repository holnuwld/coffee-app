import { css } from "lit";

export const BottomNavStyles = css`
  :host {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 30;
    display: block;
    width: 100%;
  }

  .nav {
    display: flex;
    align-items: center;
    background: var(--brew-color-surface);
    border-top: 1px solid var(--brew-color-outline-variant);
    padding: 8px 0 calc(10px + env(safe-area-inset-bottom, 0px));
  }

  .tab {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    text-decoration: none;
    color: var(--brew-color-on-surface-variant);
    cursor: pointer;
  }

  .icon-wrap {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 32px;
    border-radius: 16px;
    color: var(--brew-color-on-surface-variant);
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .icon-wrap.active {
    background: var(--brew-color-secondary-container);
    color: var(--brew-color-on-secondary-container);
  }

  .label {
    font-size: 12px;
    line-height: 1.2;
    text-align: center;
    color: var(--brew-color-on-surface-variant);
  }

  .label.active {
    font-weight: 600;
    color: var(--brew-color-on-surface);
  }

  /*
	 * Expanded (tablet/desktop) widths: same markup, but laid out as a fixed
	 * left navigation rail instead of a bottom tab bar - the Material 3
	 * "compact vs. expanded" window size pattern. Keep "840"/"88" in sync
	 * with src/shared/styles/responsive.styles.ts.
	 */
  @media (min-width: 840px) {
    :host {
      position: fixed;
      inset-block: 0;
      left: 0;
      width: 88px;
      z-index: 30;
    }

    .nav {
      flex-direction: column;
      justify-content: flex-start;
      align-items: stretch;
      height: 100%;
      padding: 28px 0;
      gap: 12px;
      border-top: none;
      border-right: 1px solid var(--brew-color-outline-variant);
    }

    .tab {
      flex: 0 0 auto;
    }
  }
`;
