import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { state } from "lit/decorators.js";
import "../bottom-sheet/brew-bottom-sheet";
import {
  GRIND_NEXT_OPTIONS,
  TASTE_TAGS,
  type GrindNextDirection,
  formatGrindDisplay,
  getGrinderById,
} from "../../shared/data/my-recipes.data";
import {
  activePourRecipeSignal,
  activePourSetupSignal,
  closeFinishSheet,
  effectivePourRecipeSignal,
  exitPourSession,
  finishSheetOpenSignal,
  pourActualDoseSignal,
  pourElapsedSecondsSignal,
  pourFinalWeightSignal,
  savePourBrewLog,
} from "../../shared/stores/pour-studio.store";
import { PourFinishSheetStyles } from "./pour-finish-sheet.styles";

export class PourFinishSheet extends SignalWatcher(LitElement) {
  static styles = [PourFinishSheetStyles];

  @state() private _wasOpen = false;
  @state() private _editedElapsedSec = 0;
  @state() private _weightText = "0.0";
  @state() private _grindNext: GrindNextDirection = "keep";
  @state() private _tags: string[] = [];
  @state() private _rating = 4;
  @state() private _note = "";

  private _syncOnOpen(isOpen: boolean): void {
    if (isOpen && !this._wasOpen) {
      this._editedElapsedSec = Math.max(0, Math.round(pourElapsedSecondsSignal.value));
      this._weightText = Math.max(0, pourFinalWeightSignal.value).toFixed(1);
      this._grindNext = "keep";
      this._tags = [];
      this._rating = 4;
      this._note = "";
    }
    this._wasOpen = isOpen;
  }

  private _setMinutes(raw: string): void {
    const mins = Math.max(0, Number.parseInt(raw || "0", 10) || 0);
    const secs = this._editedElapsedSec % 60;
    this._editedElapsedSec = mins * 60 + secs;
  }

  private _setSeconds(raw: string): void {
    const secs = Math.max(0, Math.min(59, Number.parseInt(raw || "0", 10) || 0));
    const mins = Math.floor(this._editedElapsedSec / 60);
    this._editedElapsedSec = mins * 60 + secs;
  }

  private _nudgeSeconds(delta: number): void {
    this._editedElapsedSec = Math.max(0, this._editedElapsedSec + delta);
  }

  private _toggleTag(tag: string): void {
    this._tags = this._tags.includes(tag)
      ? this._tags.filter((item) => item !== tag)
      : [...this._tags, tag];
  }

  private _parseWeight(): number {
    const parsed = Number.parseFloat(this._weightText);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return Number(parsed.toFixed(1));
  }

  private _handleSave(): void {
    savePourBrewLog({
      elapsedSec: this._editedElapsedSec,
      finalWeight: this._parseWeight(),
      grindNext: this._grindNext,
      tags: this._tags,
      rating: this._rating,
      note: this._note,
    });
  }

  render(): HTMLTemplateResult {
    const isOpen = finishSheetOpenSignal.value;
    this._syncOnOpen(isOpen);

    const recipe = activePourRecipeSignal.value;
    const effectiveRecipe = effectivePourRecipeSignal.value;
    const actualDose = pourActualDoseSignal.value;
    const setup = activePourSetupSignal.value;
    const mins = Math.floor(this._editedElapsedSec / 60);
    const secs = this._editedElapsedSec % 60;

    return html`
      <brew-bottom-sheet
        ?open="${isOpen}"
        label="추출 완료 · 기록 저장"
        @sheet-scrim-click="${closeFinishSheet}"
      >
        ${
          recipe && setup
            ? html`
                <div class="sheet-body">
                  <div class="header">
                    <div>
                      <div class="title">추출 완료 · 기록 저장</div>
                      <div class="subtitle">${recipe.title} · ${setup.bean}</div>
                    </div>
                    <button
                      type="button"
                      class="close-btn"
                      aria-label="닫기"
                      @click="${closeFinishSheet}"
                    >
                      ×
                    </button>
                  </div>

                  <div class="summary-grid" translate="no">
                    <div class="stat-card">
                      <span class="stat-label">추출 시간 (직접 수정 가능)</span>
                      <div class="time-editor">
                        <input
                          type="number"
                          class="time-input"
                          min="0"
                          max="59"
                          aria-label="분"
                          .value="${String(mins)}"
                          @input="${(e: Event) =>
                            this._setMinutes((e.target as HTMLInputElement).value)}"
                        />
                        <span class="time-colon">:</span>
                        <input
                          type="number"
                          class="time-input"
                          min="0"
                          max="59"
                          aria-label="초"
                          .value="${String(secs).padStart(2, "0")}"
                          @input="${(e: Event) =>
                            this._setSeconds((e.target as HTMLInputElement).value)}"
                        />
                      </div>
                      <div class="time-nudge-row">
                        <button
                          type="button"
                          class="nudge-btn"
                          @click="${() => this._nudgeSeconds(-5)}"
                        >
                          −5초
                        </button>
                        <button
                          type="button"
                          class="nudge-btn"
                          @click="${() => this._nudgeSeconds(5)}"
                        >
                          +5초
                        </button>
                      </div>
                    </div>
                    <div class="stat-card">
                      <span class="stat-label">추출 무게 (완료 시점)</span>
                      <div class="weight-editor">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          class="weight-input"
                          aria-label="추출 무게"
                          .value="${this._weightText}"
                          @input="${(e: Event) => {
                            this._weightText = (e.target as HTMLInputElement).value;
                          }}"
                        />
                        <span class="weight-unit">g</span>
                      </div>
                    </div>
                  </div>

                  <div class="tag-row">
                    <span class="tag">
                      원두 ${effectiveRecipe?.dose ?? recipe.dose}g${actualDose !== null ? " (비율 반영)" : ""}
                    </span>
                    <span class="tag">${setup.waterTemp}°C</span>
                    <span class="tag">
                      ${getGrinderById(setup.grinderId).name}
                      ${formatGrindDisplay(setup.grinderId, setup.grindIndex)}
                    </span>
                    <span class="tag">${setup.dripper}</span>
                    <span class="tag">${setup.filter}</span>
                  </div>

                  <div class="field-group">
                    <span class="field-label">다음 분쇄도 조정</span>
                    <div class="grind-next-row">
                      ${GRIND_NEXT_OPTIONS.map(
                        (option) => html`
                          <button
                            type="button"
                            class="grind-next-btn ${
                              this._grindNext === option.id ? `selected-${option.id}` : ""
                            }"
                            @click="${() => {
                              this._grindNext = option.id;
                            }}"
                          >
                            ${option.label}
                          </button>
                        `,
                      )}
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">간단 맛 태그</span>
                    <div class="pill-grid">
                      ${TASTE_TAGS.map(
                        (tag) => html`
                          <button
                            type="button"
                            class="pill ${this._tags.includes(tag) ? "selected" : ""}"
                            @click="${() => this._toggleTag(tag)}"
                          >
                            ${tag}
                          </button>
                        `,
                      )}
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">만족도</span>
                    <div class="star-picker">
                      ${[1, 2, 3, 4, 5].map(
                        (star) => html`
                          <button
                            type="button"
                            class="star-btn ${star <= this._rating ? "filled" : ""}"
                            @click="${() => {
                              this._rating = star;
                            }}"
                          >
                            ★
                          </button>
                        `,
                      )}
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">한 줄 후기</span>
                    <textarea
                      class="textarea-input"
                      placeholder="예: 산미 화사하고 클린함. 다음엔 1클릭 가늘게"
                      .value="${this._note}"
                      @input="${(e: Event) => {
                        this._note = (e.target as HTMLTextAreaElement).value;
                      }}"
                    ></textarea>
                  </div>

                  <div class="actions-row">
                    <button type="button" class="btn-ghost" @click="${exitPourSession}">
                      저장 안 함
                    </button>
                    <button type="button" class="btn-primary" @click="${this._handleSave}">
                      기록 저장하기
                    </button>
                  </div>
                </div>
              `
            : nothing
        }
      </brew-bottom-sheet>
    `;
  }
}
