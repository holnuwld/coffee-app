import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement } from "lit";
import { resolveAppHref } from "../../shared/configuration/base-path";
import {
  canShowInstallPromptSignal,
  dismissInstallPrompt,
  promptInstall,
} from "../../shared/stores/install-prompt.store";
import "../bottom-sheet/brew-bottom-sheet";
import "../button/brew-button";
import "../icon-button/brew-icon-button";
import { InstallPromptStyles } from "./install-prompt.styles";
import { CLOSE_ICON } from "../../shared/icons/close.svg";

/**
 * # Install Prompt
 * A `<brew-bottom-sheet>` (centered card at expanded widths, same pattern as
 * `brew-save-sheet`/`brew-post-save-sheet`) that replaces the browser's
 * default install UI. It only ever renders open once `beforeinstallprompt`
 * has actually fired - see `install-prompt.store.ts` - and shows the real
 * app icon plus two screen previews so the person can see what they're
 * installing before committing. Reusing the shared sheet shell (rather than
 * this component's own scrim, as before) means Escape/backdrop-click
 * dismissal comes for free from `<brew-bottom-sheet>`'s native `<dialog>`.
 * @element brew-install-prompt
 */
export class InstallPrompt extends SignalWatcher(LitElement) {
  static styles = [InstallPromptStyles];

  private _install = async (): Promise<void> => {
    await promptInstall();
  };

  render(): HTMLTemplateResult {
    return html`
      <brew-bottom-sheet
        ?open="${canShowInstallPromptSignal.value}"
        label="Brewing Station 설치"
        @sheet-scrim-click="${dismissInstallPrompt}"
      >
        <div class="header">
          <brew-icon-button
            .svgIcon="${CLOSE_ICON}"
            aria-label="나중에"
            @icon-click="${dismissInstallPrompt}"
          ></brew-icon-button>
        </div>

        <div class="previews">
          <img
            class="preview"
            src="${resolveAppHref("/screenshots/home.png")}"
            alt="Brewing Station 홈 화면"
          />
          <img
            class="preview"
            src="${resolveAppHref("/screenshots/calculator.png")}"
            alt="Brewing Station 계산기 화면"
          />
        </div>

        <div class="identity">
          <img
            class="app-icon"
            src="${resolveAppHref("/icons/icon-192x192.png")}"
            alt=""
            width="56"
            height="56"
          />
          <div class="identity-text">
            <div class="app-name">Brewing Station</div>
            <div class="app-url">holnuwld.github.io/coffee-app</div>
          </div>
        </div>

        <p class="pitch">
          홈 화면에 설치하면 주소창 없이 전체 화면 앱처럼 오프라인에서도 바로 사용할 수 있습니다.
        </p>

        <div class="actions">
          <brew-button variant="text" @button-click="${dismissInstallPrompt}">나중에</brew-button>
          <brew-button variant="filled" @button-click="${this._install}">설치</brew-button>
        </div>
      </brew-bottom-sheet>
    `;
  }
}
