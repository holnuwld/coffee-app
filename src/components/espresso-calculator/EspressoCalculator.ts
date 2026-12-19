import { type HTMLTemplateResult, html, LitElement } from "lit";
import { property } from "lit/decorators.js";
import "../icon/brew-icon";
import "../link-card/brew-link-card";
import "../text-field/brew-text-field";
import { INFO_ICON_SVG } from "../../shared/icons/icons";
import { EspressoCalculatorStyles } from "./espresso-calculator.styles";

/**
 * # Espresso Calculator
 * The espresso-specific input cluster shown on the Calculator screen in
 * place of `<brew-ratio-form>` when "Espresso Shot" is selected: dose in
 * (g), a coffee:water ratio field, and dose out / shot yield (g) - a
 * dose-in/ratio/dose-out model instead of pour-over's water/cup-size/ratio
 * one, since a real double shot is ~18g in, not "6oz of water".
 *
 * Also renders a static "Dial it in" troubleshooting card and a link to the
 * Espresso Recipes screen for browsing named shot styles/profiles - neither
 * needs props, they're the same for every render.
 *
 * This is a *controlled* component, same contract as `<brew-ratio-form>`:
 * it doesn't do the dose-in/ratio/dose-out linking math itself, it just
 * renders whatever `doseIn`/`ratio`/`doseOut` it's given and emits a
 * `*-change` event per field. The consumer owns the actual state and the
 * linking logic (see `espresso-calculator.store.ts`'s
 * `setEspressoDoseIn`/`setEspressoRatio`/`setEspressoDoseOut` for the
 * reference implementation).
 * ## Usage
 * ```html
 * <brew-espresso-calculator
 *   dose-in="${doseIn}"
 *   ratio="${ratio}"
 *   dose-out="${doseOut}"
 *   @dose-in-change="${(e) => setEspressoDoseIn(e.detail)}"
 *   @ratio-change="${(e) => setEspressoRatio(e.detail)}"
 *   @dose-out-change="${(e) => setEspressoDoseOut(e.detail)}"
 * ></brew-espresso-calculator>
 * ```
 * @element brew-espresso-calculator
 * @fires dose-in-change - `CustomEvent<string>` fired with the new dose-in (g) field value.
 * @fires ratio-change - `CustomEvent<string>` fired with the new ratio field value.
 * @fires dose-out-change - `CustomEvent<string>` fired with the new dose-out (g) field value.
 */
export class EspressoCalculator extends LitElement {
  static styles = [EspressoCalculatorStyles];

  @property({ type: Number, attribute: "dose-in" }) doseIn = 18;
  @property({ type: Number }) ratio = 2;
  @property({ type: Number, attribute: "dose-out" }) doseOut = 36;

  private _emit(name: "dose-in-change" | "ratio-change" | "dose-out-change", value: string): void {
    this.dispatchEvent(
      new CustomEvent<string>(name, {
        detail: value,
        bubbles: true,
        composed: true,
      }),
    );
  }

  render(): HTMLTemplateResult {
    return html`
      <brew-text-field
        label="도징량 · 원두 (g)"
        type="number"
        min="0"
        .value="${String(this.doseIn)}"
        @value-change="${(e: CustomEvent<string>) => this._emit("dose-in-change", e.detail)}"
      ></brew-text-field>

      <brew-text-field
        label="추출 비율 (원두 : 추출량)"
        type="number"
        min="0"
        prefix-text="1:"
        .value="${String(this.ratio)}"
        @value-change="${(e: CustomEvent<string>) => this._emit("ratio-change", e.detail)}"
      ></brew-text-field>

      <brew-text-field
        label="추출량 · 수율 (g)"
        type="number"
        min="0"
        .value="${String(this.doseOut)}"
        @value-change="${(e: CustomEvent<string>) => this._emit("dose-out-change", e.detail)}"
      ></brew-text-field>

      <div class="dial-in-card">
        <div class="dial-in-header">
          <brew-icon .svg="${INFO_ICON_SVG}" size="20"></brew-icon>
          <span class="dial-in-title">다이얼링 가이드</span>
        </div>
        <ul class="dial-in-list">
          <li><strong>시거나 밍밍함 (과소추출):</strong> 분쇄도를 더 가늘게 조절하거나 도징량을 늘려보세요.</li>
          <li><strong>쓰거나 떫음 (과다추출):</strong> 분쇄도를 더 굵게 조절하거나 추출 시간을 줄여보세요.</li>
          <li><strong>연하고 바디감이 약함:</strong> 추출 비율을 낮추거나(추출량 감소) 채널링을 확인해보세요.</li>
          <li>
            <strong>물줄기가 튀거나 채널링 발생:</strong> 디스트리뷰션과 탬핑을 고르게 맞추고
            도징량을 점검해보세요.
          </li>
          <li>입맛에 맞게 조절하세요 — 맛있게 추출되었다면 숫자는 참고치일 뿐입니다.</li>
        </ul>
      </div>

      <brew-link-card
        href="/more/espresso-recipes"
        icon="menu_book"
        label="에스프레소 샷 스타일 참고"
        description="리스트레토, 룽고 등 주요 샷 비율·프로필"
      ></brew-link-card>
    `;
  }
}
