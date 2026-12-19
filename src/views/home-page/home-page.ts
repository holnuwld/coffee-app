import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement } from "lit";
import { customElement, state } from "lit/decorators.js";
import "../../components/bottom-nav/brew-bottom-nav";
import {
  MY_RECIPES,
  type MyRecipeDripperTag,
} from "../../shared/data/my-recipes.data";
import { openDeviceConnectSheet } from "../../shared/stores/device-connect-sheet.store";
import {
  anyScaleConnectedSignal,
  connectFelicitaScale,
  disconnectFelicitaScale,
  disconnectScale,
  felicitaConnectedSignal,
  tareActiveScale,
} from "../../shared/stores/device-connection.store";
import { openSetupSheetForRecipe } from "../../shared/stores/pour-studio.store";
import { latestScaleReadingSignal } from "../../shared/stores/telemetry.store";
import { responsiveScreenStyles } from "../../shared/styles/responsive.styles";
import { HomePageStyles } from "./home-page.styles";

type RecipeFilter = "전체" | MyRecipeDripperTag;

const FILTER_OPTIONS: RecipeFilter[] = [
  "전체",
  "V60",
  "Orea",
  "네오",
  "UFO",
  "오리가미",
  "플랫바텀",
];

@customElement("home-page")
export class HomePage extends SignalWatcher(LitElement) {
  static styles = [HomePageStyles, responsiveScreenStyles];

  @state() private _filter: RecipeFilter = "전체";

  private _disconnectActiveScale = async (): Promise<void> => {
    if (felicitaConnectedSignal.value) {
      await disconnectFelicitaScale();
    } else {
      await disconnectScale();
    }
  };

  render(): HTMLTemplateResult {
    const connected = anyScaleConnectedSignal.value;
    const latest = latestScaleReadingSignal.value;
    const weight = latest ? latest.weightGrams.toFixed(1) : "0.0";
    const flow = latest ? Math.max(0, latest.flowRateGramsPerSecond).toFixed(1) : "0.0";
    const battery = latest ? ` · ${latest.batteryPercent}%` : "";
    const scaleName = felicitaConnectedSignal.value ? "Felicita Arc" : "Bookoo Scale";

    const filtered =
      this._filter === "전체"
        ? MY_RECIPES
        : MY_RECIPES.filter((recipe) => recipe.dripperTag === this._filter);

    return html`
      <div class="screen">
        <div class="scroll">
          <header class="header">
            <div class="title-row">
              <span class="brand-title">Brewing Station</span>
              <div class="header-actions">
                <button type="button" class="btn btn-secondary" @click="${openDeviceConnectSheet}">
                  기기설정
                </button>
              </div>
            </div>

            <div class="scale-bar ${connected ? "connected" : ""}" translate="no">
              <div class="scale-status">
                <span class="status-dot"></span>
                <div class="scale-meta">
                  <span class="scale-name">
                    ${connected ? `${scaleName}${battery}` : "저울 미연결"}
                  </span>
                  <span class="scale-readout">
                    ${
                      connected
                        ? `${weight} g · ${flow} g/s`
                        : "Felicita Arc 연결 후 바로 시작"
                    }
                  </span>
                </div>
              </div>
              <div class="scale-actions">
                ${
                  connected
                    ? html`
                        <button type="button" class="btn btn-secondary" @click="${tareActiveScale}">
                          영점
                        </button>
                        <button
                          type="button"
                          class="btn btn-ghost"
                          @click="${this._disconnectActiveScale}"
                        >
                          해제
                        </button>
                      `
                    : html`
                        <button
                          type="button"
                          class="btn btn-primary"
                          @click="${connectFelicitaScale}"
                        >
                          Felicita Arc 연결
                        </button>
                        <button
                          type="button"
                          class="btn btn-ghost"
                          @click="${openDeviceConnectSheet}"
                        >
                          기기
                        </button>
                      `
                }
              </div>
            </div>
          </header>

          <main class="recipes-section">
            <div class="section-head">
              <span class="section-title">내 레시피 (${filtered.length})</span>
              <span class="section-sub">탭해서 세팅 후 시작</span>
            </div>

            <div class="chip-row">
              ${FILTER_OPTIONS.map(
                (tag) => html`
                  <button
                    type="button"
                    class="chip ${this._filter === tag ? "active" : ""}"
                    @click="${() => {
                      this._filter = tag;
                    }}"
                  >
                    ${tag}
                  </button>
                `,
              )}
            </div>

            <div class="recipe-list">
              ${filtered.map(
                (recipe) => html`
                  <button
                    type="button"
                    class="recipe-card"
                    @click="${() => openSetupSheetForRecipe(recipe)}"
                  >
                    <div class="recipe-top">
                      <span class="recipe-title">${recipe.title}</span>
                      <span class="dripper-badge">${recipe.dripperTag}</span>
                    </div>
                    <div class="recipe-key-metrics" translate="no">
                      <div class="key-metric">
                        <span class="key-metric-label">원두</span>
                        <span class="key-metric-val">${recipe.dose}g</span>
                      </div>
                      <div class="key-metric">
                        <span class="key-metric-label">물온도</span>
                        <span class="key-metric-val">${recipe.temp}</span>
                      </div>
                    </div>
                  </button>
                `,
              )}
            </div>
          </main>
        </div>

        <brew-bottom-nav active="home"></brew-bottom-nav>
      </div>
    `;
  }
}
