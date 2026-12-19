import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { state } from "lit/decorators.js";
import "../bottom-sheet/brew-bottom-sheet";
import {
  GRINDERS,
  TEMP_PRESETS,
  type IBrewSetupDraft,
  getGrinderById,
} from "../../shared/data/my-recipes.data";
import {
  addMyBean,
  addMyDripper,
  addMyFilter,
  closeSetupSheet,
  myBeansSignal,
  myDrippersSignal,
  myFiltersSignal,
  myLastSetupSignal,
  setupSheetRecipeSignal,
  startPourSession,
} from "../../shared/stores/pour-studio.store";
import { PourSetupSheetStyles } from "./pour-setup-sheet.styles";

export class PourSetupSheet extends SignalWatcher(LitElement) {
  static styles = [PourSetupSheetStyles];

  @state() private _draft: IBrewSetupDraft = { ...myLastSetupSignal.value };
  @state() private _lastRecipeId: string | null = null;
  @state() private _newBean = "";
  @state() private _newDripper = "";
  @state() private _newFilter = "";

  private _syncDraftForRecipe(): void {
    const recipe = setupSheetRecipeSignal.value;
    if (!recipe) {
      this._lastRecipeId = null;
      return;
    }
    if (this._lastRecipeId !== recipe.id) {
      this._lastRecipeId = recipe.id;
      const last = myLastSetupSignal.value;
      const grinder = getGrinderById(last.grinderId);
      const grindIndex = Math.max(0, Math.min(grinder.steps.length - 1, last.grindIndex));
      this._draft = {
        ...last,
        grinderId: grinder.id,
        grindIndex,
        waterTemp: recipe.defaultTemp,
      };
    }
  }

  private _patchDraft(patch: Partial<IBrewSetupDraft>): void {
    this._draft = { ...this._draft, ...patch };
  }

  private _onAddBean = (): void => {
    const val = this._newBean.trim();
    if (!val) return;
    addMyBean(val);
    this._patchDraft({ bean: val });
    this._newBean = "";
  };

  private _onAddDripper = (): void => {
    const val = this._newDripper.trim();
    if (!val) return;
    addMyDripper(val);
    this._patchDraft({ dripper: val });
    this._newDripper = "";
  };

  private _onAddFilter = (): void => {
    const val = this._newFilter.trim();
    if (!val) return;
    addMyFilter(val);
    this._patchDraft({ filter: val });
    this._newFilter = "";
  };

  render(): HTMLTemplateResult {
    this._syncDraftForRecipe();
    const recipe = setupSheetRecipeSignal.value;
    const isOpen = recipe !== null;
    const d = this._draft;
    const grinder = getGrinderById(d.grinderId);
    const idx = Math.max(0, Math.min(grinder.steps.length - 1, d.grindIndex));
    const beans = myBeansSignal.value;
    const drippers = myDrippersSignal.value;
    const filters = myFiltersSignal.value;

    return html`
      <brew-bottom-sheet
        ?open="${isOpen}"
        label="브루잉 세팅"
        @sheet-scrim-click="${closeSetupSheet}"
      >
        ${
          recipe
            ? html`
                <div class="sheet-body">
                  <div class="header">
                    <div>
                      <div class="title">${recipe.title}</div>
                      <div class="subtitle" translate="no">
                        원두 ${recipe.dose}g · 권장 물온도 ${recipe.temp}
                      </div>
                    </div>
                    <button
                      type="button"
                      class="close-btn"
                      aria-label="닫기"
                      @click="${closeSetupSheet}"
                    >
                      ×
                    </button>
                  </div>

                  <div class="field-group">
                    <span class="field-label">원두</span>
                    <div class="pill-grid">
                      ${beans.map(
                        (bean) => html`
                          <button
                            type="button"
                            class="pill ${d.bean === bean ? "selected" : ""}"
                            @click="${() => this._patchDraft({ bean })}"
                          >
                            ${bean}
                          </button>
                        `,
                      )}
                    </div>
                    <div class="inline-add">
                      <input
                        class="text-input"
                        placeholder="새 원두 추가"
                        .value="${this._newBean}"
                        @input="${(e: Event) => {
                          this._newBean = (e.target as HTMLInputElement).value;
                        }}"
                      />
                      <button type="button" class="add-btn" @click="${this._onAddBean}">추가</button>
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">물온도 (°C)</span>
                    <div class="stepper-box" translate="no">
                      <button
                        type="button"
                        class="step-btn"
                        @click="${() => {
                          if (d.waterTemp > 80) this._patchDraft({ waterTemp: d.waterTemp - 1 });
                        }}"
                      >
                        −
                      </button>
                      <div class="stepper-value">
                        ${d.waterTemp}°C
                        <span class="stepper-sub">권장 ${recipe.temp}</span>
                      </div>
                      <button
                        type="button"
                        class="step-btn"
                        @click="${() => {
                          if (d.waterTemp < 100) this._patchDraft({ waterTemp: d.waterTemp + 1 });
                        }}"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="range"
                      class="range-slider"
                      min="80"
                      max="100"
                      step="1"
                      .value="${String(d.waterTemp)}"
                      @input="${(e: Event) => {
                        this._patchDraft({
                          waterTemp: Number((e.target as HTMLInputElement).value),
                        });
                      }}"
                    />
                    <div class="pill-grid" translate="no">
                      ${TEMP_PRESETS.map(
                        (temp) => html`
                          <button
                            type="button"
                            class="pill ${d.waterTemp === temp ? "selected" : ""}"
                            @click="${() => this._patchDraft({ waterTemp: temp })}"
                          >
                            ${temp}°C
                          </button>
                        `,
                      )}
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">그라인더</span>
                    <select
                      class="select-input"
                      .value="${grinder.id}"
                      @change="${(e: Event) => {
                        const nextGrinder = getGrinderById((e.target as HTMLSelectElement).value);
                        this._patchDraft({
                          grinderId: nextGrinder.id,
                          grindIndex: nextGrinder.defaultIndex,
                        });
                      }}"
                    >
                      ${GRINDERS.map(
                        (g) => html`
                          <option value="${g.id}" ?selected="${g.id === grinder.id}">
                            ${g.name}
                          </option>
                        `,
                      )}
                    </select>
                    <div class="stepper-box" translate="no">
                      <button
                        type="button"
                        class="step-btn"
                        @click="${() => {
                          if (idx > 0) this._patchDraft({ grindIndex: idx - 1 });
                        }}"
                      >
                        −
                      </button>
                      <div class="stepper-value">
                        ${grinder.steps[idx]}
                        <span class="stepper-sub">
                          ${
                            grinder.showClickIndex
                              ? `${idx + 1} / ${grinder.steps.length} 단계 (기본 25)`
                              : `${idx + 1} / ${grinder.steps.length} 클릭`
                          }
                        </span>
                      </div>
                      <button
                        type="button"
                        class="step-btn"
                        @click="${() => {
                          if (idx < grinder.steps.length - 1) {
                            this._patchDraft({ grindIndex: idx + 1 });
                          }
                        }}"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="range"
                      class="range-slider"
                      min="0"
                      max="${grinder.steps.length - 1}"
                      step="1"
                      .value="${String(idx)}"
                      @input="${(e: Event) => {
                        this._patchDraft({
                          grindIndex: Number((e.target as HTMLInputElement).value),
                        });
                      }}"
                    />
                  </div>

                  <div class="field-group">
                    <span class="field-label">드리퍼</span>
                    <div class="pill-grid">
                      ${drippers.map(
                        (dripper) => html`
                          <button
                            type="button"
                            class="pill ${d.dripper === dripper ? "selected" : ""}"
                            @click="${() => this._patchDraft({ dripper })}"
                          >
                            ${dripper}
                          </button>
                        `,
                      )}
                    </div>
                    <div class="inline-add">
                      <input
                        class="text-input"
                        placeholder="드리퍼 추가"
                        .value="${this._newDripper}"
                        @input="${(e: Event) => {
                          this._newDripper = (e.target as HTMLInputElement).value;
                        }}"
                      />
                      <button type="button" class="add-btn" @click="${this._onAddDripper}">
                        추가
                      </button>
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">필터</span>
                    <div class="pill-grid">
                      ${filters.map(
                        (filter) => html`
                          <button
                            type="button"
                            class="pill ${d.filter === filter ? "selected" : ""}"
                            @click="${() => this._patchDraft({ filter })}"
                          >
                            ${filter}
                          </button>
                        `,
                      )}
                    </div>
                    <div class="inline-add">
                      <input
                        class="text-input"
                        placeholder="필터 추가"
                        .value="${this._newFilter}"
                        @input="${(e: Event) => {
                          this._newFilter = (e.target as HTMLInputElement).value;
                        }}"
                      />
                      <button type="button" class="add-btn" @click="${this._onAddFilter}">
                        추가
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    class="cta-btn"
                    @click="${() => startPourSession(recipe, { ...this._draft, grindIndex: idx })}"
                  >
                    브루잉 화면으로 →
                  </button>
                </div>
              `
            : nothing
        }
      </brew-bottom-sheet>
    `;
  }
}
