import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import "../../components/bottom-nav/brew-bottom-nav";
import "../../components/list-row/brew-list-row";
import "../../components/top-bar/brew-top-bar";
import {
  GRIND_NEXT_OPTIONS,
  TASTE_TAGS,
  type GrindNextDirection,
  type IMyBrewLog,
  getGrindNextOption,
} from "../../shared/data/my-recipes.data";
import { brewAgain, sortedSavedBrewsSignal } from "../../shared/stores/brew.store";
import {
  deletePourBrewLog,
  myBrewLogsSignal,
  updatePourBrewLog,
} from "../../shared/stores/pour-studio.store";
import { responsiveScreenStyles } from "../../shared/styles/responsive.styles";
import { getAvatarColors, getInitial } from "../../shared/utilities/avatar-palette.utility";
import { getBrewDisplayName } from "../../shared/utilities/brew-display.utility";
import { getBrewTypeIcon } from "../../shared/utilities/brew-icon.utility";
import { formatRatio } from "../../shared/utilities/format-ratio.utility";
import { SavedPageStyles } from "./saved-page.styles";

const formatDuration = (sec: number): string => {
  const safe = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
};

const formatDateLabel = (timestamp: number): string => {
  const d = new Date(timestamp);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
};

@customElement("saved-page")
export class SavedPage extends SignalWatcher(LitElement) {
  static styles = [SavedPageStyles, responsiveScreenStyles];

  @state() private _editingId: string | null = null;
  @state() private _editElapsedSec = 0;
  @state() private _editGrindNext: GrindNextDirection = "keep";
  @state() private _editTags: string[] = [];
  @state() private _editRating = 4;
  @state() private _editNote = "";

  private _startEdit(log: IMyBrewLog): void {
    this._editingId = log.id;
    this._editElapsedSec = log.elapsedSec;
    this._editGrindNext = log.grindNext;
    this._editTags = [...log.tags];
    this._editRating = log.rating;
    this._editNote = log.note;
  }

  private _cancelEdit(): void {
    this._editingId = null;
  }

  private _saveEdit(id: string): void {
    updatePourBrewLog(id, {
      elapsedSec: this._editElapsedSec,
      grindNext: this._editGrindNext,
      tags: this._editTags,
      rating: this._editRating,
      note: this._editNote,
    });
    this._editingId = null;
  }

  private _toggleEditTag(tag: string): void {
    this._editTags = this._editTags.includes(tag)
      ? this._editTags.filter((item) => item !== tag)
      : [...this._editTags, tag];
  }

  private _renderLogCard(log: IMyBrewLog): HTMLTemplateResult {
    const isEditing = this._editingId === log.id;
    const gNext = getGrindNextOption(log.grindNext);
    const editMins = Math.floor(this._editElapsedSec / 60);
    const editSecs = this._editElapsedSec % 60;

    return html`
      <div class="log-card">
        <div class="log-top">
          <div>
            <div class="log-title">${log.recipeTitle}</div>
            <div class="log-meta" translate="no">
              ${formatDuration(log.elapsedSec)} · ${log.finalWeight.toFixed(1)}g
              <span class="log-bean">· ${log.bean}</span>
            </div>
          </div>
          <span class="log-date">${formatDateLabel(log.createdAt)}</span>
        </div>

        <div class="tag-row">
          <span class="grind-next-badge ${gNext.id}">${gNext.badge}</span>
          ${log.actualDose !== undefined ? html`<span class="tag">원두 ${log.actualDose}g</span>` : nothing}
          <span class="tag">${log.waterTemp}°C</span>
          <span class="tag">${log.grinderName} ${log.grindDisplay}</span>
          <span class="tag">${log.dripper}</span>
          <span class="tag">${log.filter}</span>
        </div>

        ${
          isEditing
            ? html`
                <div class="editor">
                  <span class="editor-label">추출 시간 수정</span>
                  <div class="time-editor" translate="no">
                    <input
                      type="number"
                      class="time-input"
                      min="0"
                      max="59"
                      aria-label="분"
                      .value="${String(editMins)}"
                      @input="${(e: Event) => {
                        const m = Math.max(
                          0,
                          Number.parseInt((e.target as HTMLInputElement).value || "0", 10) || 0,
                        );
                        this._editElapsedSec = m * 60 + (this._editElapsedSec % 60);
                      }}"
                    />
                    <span>:</span>
                    <input
                      type="number"
                      class="time-input"
                      min="0"
                      max="59"
                      aria-label="초"
                      .value="${String(editSecs).padStart(2, "0")}"
                      @input="${(e: Event) => {
                        const s = Math.max(
                          0,
                          Math.min(
                            59,
                            Number.parseInt((e.target as HTMLInputElement).value || "0", 10) || 0,
                          ),
                        );
                        this._editElapsedSec = Math.floor(this._editElapsedSec / 60) * 60 + s;
                      }}"
                    />
                    <button
                      type="button"
                      class="btn-sm"
                      @click="${() => {
                        this._editElapsedSec = Math.max(0, this._editElapsedSec - 5);
                      }}"
                    >
                      −5초
                    </button>
                    <button
                      type="button"
                      class="btn-sm"
                      @click="${() => {
                        this._editElapsedSec += 5;
                      }}"
                    >
                      +5초
                    </button>
                  </div>

                  <span class="editor-label">다음 분쇄도</span>
                  <div class="grind-next-row">
                    ${GRIND_NEXT_OPTIONS.map(
                      (opt) => html`
                        <button
                          type="button"
                          class="grind-next-btn ${
                            this._editGrindNext === opt.id ? `selected-${opt.id}` : ""
                          }"
                          @click="${() => {
                            this._editGrindNext = opt.id;
                          }}"
                        >
                          ${opt.label}
                        </button>
                      `,
                    )}
                  </div>

                  <span class="editor-label">간단 맛 태그</span>
                  <div class="pill-grid">
                    ${TASTE_TAGS.map(
                      (tag) => html`
                        <button
                          type="button"
                          class="pill ${this._editTags.includes(tag) ? "selected" : ""}"
                          @click="${() => this._toggleEditTag(tag)}"
                        >
                          ${tag}
                        </button>
                      `,
                    )}
                  </div>

                  <div class="star-picker">
                    ${[1, 2, 3, 4, 5].map(
                      (star) => html`
                        <button
                          type="button"
                          class="star-btn ${star <= this._editRating ? "filled" : ""}"
                          @click="${() => {
                            this._editRating = star;
                          }}"
                        >
                          ★
                        </button>
                      `,
                    )}
                  </div>

                  <textarea
                    class="textarea-input"
                    placeholder="간단한 후기 (예: 단맛 좋고 클린함, 다음엔 1클릭 가늘게)"
                    .value="${this._editNote}"
                    @input="${(e: Event) => {
                      this._editNote = (e.target as HTMLTextAreaElement).value;
                    }}"
                  ></textarea>

                  <div class="footer-btns" style="justify-content: flex-end;">
                    <button type="button" class="btn-sm" @click="${() => this._cancelEdit()}">
                      취소
                    </button>
                    <button
                      type="button"
                      class="btn-sm btn-primary-sm"
                      @click="${() => this._saveEdit(log.id)}"
                    >
                      저장
                    </button>
                  </div>
                </div>
              `
            : html`
                ${
                  log.tags.length > 0
                    ? html`<div class="tag-row">
                        ${log.tags.map((t) => html`<span class="taste-tag">${t}</span>`)}
                      </div>`
                    : nothing
                }
                ${log.note ? html`<div class="review-text">${log.note}</div>` : nothing}
                <div class="log-footer">
                  <span class="stars">
                    ${[1, 2, 3, 4, 5].map(
                      (star) => html`<span class="${star <= log.rating ? "filled" : ""}">★</span>`,
                    )}
                  </span>
                  <div class="footer-btns">
                    <button type="button" class="btn-sm" @click="${() => this._startEdit(log)}">
                      ${log.note || log.tags.length > 0 ? "후기 수정" : "후기 남기기"}
                    </button>
                    <button
                      type="button"
                      class="btn-sm btn-danger-sm"
                      @click="${() => deletePourBrewLog(log.id)}"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              `
        }
      </div>
    `;
  }

  render(): HTMLTemplateResult {
    const logs = myBrewLogsSignal.value;
    const legacyBrews = sortedSavedBrewsSignal.value;

    return html`
      <div class="screen">
        <brew-top-bar title="추출 기록"></brew-top-bar>

        <div class="content">
          ${
            logs.length === 0
              ? html`<div class="empty-card">
                  아직 저장된 추출 기록이 없습니다.<br />
                  브루잉을 마치고 <strong>종료 · 저장</strong>을 눌러 기록을 남겨보세요.
                </div>`
              : logs.map((log) => this._renderLogCard(log))
          }
          ${
            legacyBrews.length > 0
              ? html`
                  <details class="legacy-details">
                    <summary class="legacy-summary">
                      기존 저장 기록 (${legacyBrews.length})
                    </summary>
                    <div class="legacy-list">
                      ${legacyBrews.map((brew) => {
                        const colors = getAvatarColors(brew.id);
                        return html`
                          <brew-list-row
                            headline="${getBrewDisplayName(brew)} · ${formatRatio(brew.ratio)}"
                            supporting="${brew.coffee}g coffee · ${brew.water}g water · ${brew.oz}oz"
                            leading-initial="${getInitial(getBrewDisplayName(brew))}"
                            leading-bg="${colors.background}"
                            leading-fg="${colors.foreground}"
                            .avatarIcon="${getBrewTypeIcon(brew.brewType, brew.icon) ?? null}"
                            is-saved-brew
                            href="/saved/${brew.id}"
                            rating="${brew.rating ?? 0}"
                            ?has-recipe-source="${Boolean(brew.recipeSource)}"
                            ?replayable="${true}"
                            @replay-click="${() => brewAgain(brew)}"
                          ></brew-list-row>
                        `;
                      })}
                    </div>
                  </details>
                `
              : nothing
          }
        </div>

        <brew-bottom-nav active="saved"></brew-bottom-nav>
      </div>
    `;
  }
}
