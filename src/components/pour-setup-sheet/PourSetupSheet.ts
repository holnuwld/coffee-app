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
  getLastGrindIndex,
  myBeansSignal,
  myDrippersSignal,
  myFiltersSignal,
  myLastGrindByGrinderSignal,
  myLastSetupSignal,
  setLastGrindIndex,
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
  @state() private _addingBean = false;
  @state() private _addingDripper = false;
  @state() private _addingFilter = false;

  private _syncDraftForRecipe(): void {
    const recipe = setupSheetRecipeSignal.value;
    if (!recipe) {
      this._lastRecipeId = null;
      this._addingBean = false;
      this._addingDripper = false;
      this._addingFilter = false;
      return;
    }
    if (this._lastRecipeId !== recipe.id) {
      this._lastRecipeId = recipe.id;
      this._addingBean = false;
      this._addingDripper = false;
      this._addingFilter = false;
      const last = myLastSetupSignal.value;
      void myLastGrindByGrinderSignal.value;
      const grinder = getGrinderById(last.grinderId);
      const grindIndex = getLastGrindIndex(grinder.id);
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
    this._addingBean = false;
  };

  private _onAddDripper = (): void => {
    const val = this._newDripper.trim();
    if (!val) return;
    addMyDripper(val);
    this._patchDraft({ dripper: val });
    this._newDripper = "";
    this._addingDripper = false;
  };

  private _onAddFilter = (): void => {
    const val = this._newFilter.trim();
    if (!val) return;
    addMyFilter(val);
    this._patchDraft({ filter: val });
    this._newFilter = "";
    this._addingFilter = false;
  };

  private _handleAddKeydown(event: KeyboardEvent, submit: () => void): void {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    }
  }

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
                    <div class="header-main">
                      <div class="title">${recipe.title}</div>
                      <div class="recipe-meta-row" translate="no">
                        <span class="recipe-meta-chip">
                          <span class="meta-k">원두</span>
                          <span class="meta-v">${recipe.dose}g</span>
                        </span>
                        <span class="recipe-meta-chip">
                          <span class="meta-k">권장 물온도</span>
                          <span class="meta-v">${recipe.temp}</span>
                        </span>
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

                  <div class="sheet-fields">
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
                        <button
                          type="button"
                          class="pill pill-add"
                          @click="${() => {
                            this._addingBean = !this._addingBean;
                          }}"
                        >
                          ${this._addingBean ? "닫기" : "+ 추가"}
                        </button>
                      </div>
                      ${
                        this._addingBean
                          ? html`
                              <div class="inline-add">
                                <input
                                  class="text-input"
                                  placeholder="새 원두 추가"
                                  .value="${this._newBean}"
                                  @input="${(e: Event) => {
                                    this._newBean = (e.target as HTMLInputElement).value;
                                  }}"
                                  @keydown="${(e: KeyboardEvent) =>
                                    this._handleAddKeydown(e, this._onAddBean)}"
                                />
                                <button type="button" class="add-btn" @click="${this._onAddBean}">
                                  추가
                                </button>
                              </div>
                            `
                          : nothing
                      }
                    </div>

                    <div class="field-group">
                      <div class="field-row">
                        <div class="field-label-stack">
                          <span class="field-label">물온도 (°C)</span>
                          <span class="field-hint">권장 ${recipe.temp}</span>
                        </div>
                        <div class="stepper-inline" translate="no">
                          <button
                            type="button"
                            class="step-btn"
                            @click="${() => {
                              if (d.waterTemp > 80) this._patchDraft({ waterTemp: d.waterTemp - 1 });
                            }}"
                          >
                            −
                          </button>
                          <div class="stepper-value">${d.waterTemp}°C</div>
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
                      </div>
                      <div class="temp-presets" translate="no">
                        ${TEMP_PRESETS.map(
                          (temp) => html`
                            <button
                              type="button"
                              class="pill ${d.waterTemp === temp ? "selected" : ""}"
                              @click="${() => this._patchDraft({ waterTemp: temp })}"
                            >
                              ${temp}°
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
                          const nextIdx = getLastGrindIndex(nextGrinder.id);
                          setLastGrindIndex(nextGrinder.id, nextIdx);
                          this._patchDraft({
                            grinderId: nextGrinder.id,
                            grindIndex: nextIdx,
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
                            if (idx > 0) {
                              const nextIdx = idx - 1;
                              setLastGrindIndex(grinder.id, nextIdx);
                              this._patchDraft({ grindIndex: nextIdx });
                            }
                          }}"
                        >
                          −
                        </button>
                        <div class="stepper-value">
                          <span>${grinder.steps[idx]}</span>
                          <span class="stepper-sub">
                            ${idx + 1}/${grinder.steps.length} ${grinder.unit || "단계"}
                          </span>
                        </div>
                        <button
                          type="button"
                          class="step-btn"
                          @click="${() => {
                            if (idx < grinder.steps.length - 1) {
                              const nextIdx = idx + 1;
                              setLastGrindIndex(grinder.id, nextIdx);
                              this._patchDraft({ grindIndex: nextIdx });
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
                          const nextIdx = Number((e.target as HTMLInputElement).value);
                          setLastGrindIndex(grinder.id, nextIdx);
                          this._patchDraft({
                            grindIndex: nextIdx,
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
                        <button
                          type="button"
                          class="pill pill-add"
                          @click="${() => {
                            this._addingDripper = !this._addingDripper;
                          }}"
                        >
                          ${this._addingDripper ? "닫기" : "+ 추가"}
                        </button>
                      </div>
                      ${
                        this._addingDripper
                          ? html`
                              <div class="inline-add">
                                <input
                                  class="text-input"
                                  placeholder="드리퍼 추가"
                                  .value="${this._newDripper}"
                                  @input="${(e: Event) => {
                                    this._newDripper = (e.target as HTMLInputElement).value;
                                  }}"
                                  @keydown="${(e: KeyboardEvent) =>
                                    this._handleAddKeydown(e, this._onAddDripper)}"
                                />
                                <button
                                  type="button"
                                  class="add-btn"
                                  @click="${this._onAddDripper}"
                                >
                                  추가
                                </button>
                              </div>
                            `
                          : nothing
                      }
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
                        <button
                          type="button"
                          class="pill pill-add"
                          @click="${() => {
                            this._addingFilter = !this._addingFilter;
                          }}"
                        >
                          ${this._addingFilter ? "닫기" : "+ 추가"}
                        </button>
                      </div>
                      ${
                        this._addingFilter
                          ? html`
                              <div class="inline-add">
                                <input
                                  class="text-input"
                                  placeholder="필터 추가"
                                  .value="${this._newFilter}"
                                  @input="${(e: Event) => {
                                    this._newFilter = (e.target as HTMLInputElement).value;
                                  }}"
                                  @keydown="${(e: KeyboardEvent) =>
                                    this._handleAddKeydown(e, this._onAddFilter)}"
                                />
                                <button
                                  type="button"
                                  class="add-btn"
                                  @click="${this._onAddFilter}"
                                >
                                  추가
                                </button>
                              </div>
                            `
                          : nothing
                      }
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
