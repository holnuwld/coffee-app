import { SignalWatcher } from "@lit-labs/preact-signals";
import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import "../../components/bottom-nav/brew-bottom-nav";
import "../../components/top-bar/brew-top-bar";
import {
  myBeansSignal,
  myBrewLogsSignal,
  myDrippersSignal,
  myFiltersSignal,
} from "../../shared/stores/pour-studio.store";
import { responsiveScreenStyles } from "../../shared/styles/responsive.styles";
import { exportAppData, importAppData } from "../../shared/utilities/export-data.utility";
import { refreshApp } from "../../shared/utilities/register-service-worker.utility";
import { MorePageStyles } from "./more-page.styles";

@customElement("more-page")
export class MorePage extends SignalWatcher(LitElement) {
  static styles = [MorePageStyles, responsiveScreenStyles];

  @state() private _statusText = "";
  @state() private _statusError = false;
  @state() private _pendingImportFile: File | null = null;
  @state() private _updatingApp = false;
  @state() private _updateStatus = "";

  @query("input[type='file']") private _fileInput!: HTMLInputElement;

  private _statusTimeout: ReturnType<typeof setTimeout> | undefined;

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._statusTimeout);
  }

  private _showStatus(text: string, isError = false): void {
    clearTimeout(this._statusTimeout);
    this._statusText = text;
    this._statusError = isError;
    if (!text) return;
    this._statusTimeout = setTimeout(() => {
      this._statusText = "";
      this._statusError = false;
    }, 3000);
  }

  private _onExportData = async (): Promise<void> => {
    try {
      await exportAppData();
      this._showStatus("백업 파일이 저장되었습니다.");
    } catch {
      this._showStatus("백업 저장에 실패했습니다. 다시 시도해주세요.", true);
    }
  };

  private _onChooseImportFile = (): void => {
    this._fileInput.click();
  };

  private _onImportFileSelected = (event: Event): void => {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = "";
    if (!file) return;
    this._pendingImportFile = file;
  };

  private _cancelImport = (): void => {
    this._pendingImportFile = null;
  };

  private _confirmImport = async (): Promise<void> => {
    const file = this._pendingImportFile;
    if (!file) return;
    try {
      await importAppData(file);
      this._showStatus("데이터를 복원했습니다. 새로고침합니다…");
      window.location.reload();
    } catch {
      this._showStatus("파일을 읽을 수 없습니다. 백업 JSON 파일인지 확인해주세요.", true);
      this._pendingImportFile = null;
    }
  };

  private _onUpdateApp = async (): Promise<void> => {
    if (this._updatingApp) return;
    this._updatingApp = true;
    this._updateStatus = "";
    try {
      const ok = await refreshApp();
      if (!ok) {
        this._updateStatus = "오프라인 상태입니다. 인터넷 연결 후 다시 시도해주세요.";
        this._updatingApp = false;
      }
    } catch {
      this._updateStatus = "업데이트에 실패했습니다. 잠시 후 다시 시도해주세요.";
      this._updatingApp = false;
    }
  };

  render(): HTMLTemplateResult {
    const logCount = myBrewLogsSignal.value.length;
    const beanCount = myBeansSignal.value.length;
    const dripperCount = myDrippersSignal.value.length;
    const filterCount = myFiltersSignal.value.length;

    return html`
      <div class="screen">
        <brew-top-bar title="Settings"></brew-top-bar>

        <div class="content">
          <div class="summary-card" translate="no">
            <div class="summary-item">
              <span class="summary-val">${logCount}</span>
              <span class="summary-label">추출 기록</span>
            </div>
            <div class="summary-item">
              <span class="summary-val">${beanCount}</span>
              <span class="summary-label">원두</span>
            </div>
            <div class="summary-item">
              <span class="summary-val">${dripperCount}</span>
              <span class="summary-label">드리퍼</span>
            </div>
            <div class="summary-item">
              <span class="summary-val">${filterCount}</span>
              <span class="summary-label">필터</span>
            </div>
          </div>

          <section class="backup-card">
            <h2 class="card-title">데이터 백업 · 복원</h2>
            <p class="card-desc">
              추출 기록, 후기, 원두·드리퍼·필터 목록, 그라인더별 마지막 분쇄도 설정이 JSON 파일
              하나로 백업됩니다.
            </p>

            <div class="actions">
              <button type="button" class="btn btn-primary" @click="${this._onExportData}">
                백업 파일 저장 (JSON)
              </button>
              <button type="button" class="btn btn-secondary" @click="${this._onChooseImportFile}">
                백업 파일 불러오기
              </button>
            </div>

            <input
              type="file"
              accept="application/json,.json"
              hidden
              @change="${this._onImportFileSelected}"
            />

            ${
              this._pendingImportFile
                ? html`
                    <div class="confirm-box">
                      <p class="confirm-text">
                        선택한 파일(<strong>${this._pendingImportFile.name}</strong>)로 현재 기기의
                        데이터를 덮어쓸까요?
                      </p>
                      <div class="confirm-actions">
                        <button type="button" class="btn-sm" @click="${this._cancelImport}">
                          취소
                        </button>
                        <button
                          type="button"
                          class="btn-sm btn-confirm"
                          @click="${this._confirmImport}"
                        >
                          복원하기
                        </button>
                      </div>
                    </div>
                  `
                : nothing
            }
            ${
              this._statusText
                ? html`<p class="status-text ${this._statusError ? "error" : ""}">
                    ${this._statusText}
                  </p>`
                : nothing
            }
          </section>

          <section class="backup-card">
            <h2 class="card-title">앱 업데이트</h2>
            <p class="card-desc">
              홈 화면에 설치된 앱은 오프라인 캐시를 사용하므로, 최신 변경사항이 바로 보이지 않을 때
              아래 버튼으로 즉시 반영할 수 있습니다. (저장된 기록과 설정은 유지됩니다)
            </p>
            <button
              type="button"
              class="btn btn-secondary"
              ?disabled="${this._updatingApp}"
              @click="${this._onUpdateApp}"
            >
              ${this._updatingApp ? "업데이트 적용 중…" : "최신 버전으로 업데이트"}
            </button>
            ${
              this._updateStatus
                ? html`<p class="status-text error">${this._updateStatus}</p>`
                : nothing
            }
          </section>
        </div>

        <brew-bottom-nav active="more"></brew-bottom-nav>
      </div>
    `;
  }
}
