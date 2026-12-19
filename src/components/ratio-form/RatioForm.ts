import { type HTMLTemplateResult, html, LitElement, nothing } from "lit";
import { property } from "lit/decorators.js";
import "../text-field/brew-text-field";
import { RatioFormStyles } from "./ratio-form.styles";

/**
 * # Ratio Form
 * The water:coffee ratio input cluster - a ratio field, a linked Water (g) /
 * Cup size (oz) row, and a live "coffee needed" result - shared by the
 * Calculator screen and the Saved Ratio Detail screen's edit mode so both
 * inputs look and behave identically.
 *
 * This is a *controlled* component: it doesn't do the water/oz/ratio linking
 * math itself, it just renders whatever `ratio`/`water`/`oz`/`coffee` it's
 * given and emits a `*-change` event per field. The consumer owns the actual
 * state and the linking logic (see `calculator.store.ts`'s
 * `setRatio`/`setWater`/`setOz` for the reference implementation), so both
 * the global ephemeral calculator state and a saved brew's local edit state
 * can drive the same markup.
 * ## Usage
 * ```html
 * <brew-ratio-form
 *   ratio="${ratio}"
 *   water="${water}"
 *   oz="${oz}"
 *   .coffee="${coffee}"
 *   @ratio-change="${(e) => setRatio(e.detail)}"
 *   @water-change="${(e) => setWater(e.detail)}"
 *   @oz-change="${(e) => setOz(e.detail)}"
 * ></brew-ratio-form>
 * ```
 * @element brew-ratio-form
 * @fires ratio-change - `CustomEvent<string>` fired with the new ratio field value.
 * @fires water-change - `CustomEvent<string>` fired with the new water (g) field value.
 * @fires oz-change - `CustomEvent<string>` fired with the new cup size (oz) field value.
 */
export class RatioForm extends LitElement {
  static styles = [RatioFormStyles];

  @property({ type: String }) ratio = "16";
  @property({ type: String }) water = "";
  @property({ type: String }) oz = "";
  @property({ type: Number }) coffee: number | null = null;

  private _emit(name: "ratio-change" | "water-change" | "oz-change", value: string): void {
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
        label="원두 : 물 비율"
        type="number"
        min="0"
        prefix-text="1:"
        .value="${this.ratio}"
        @value-change="${(e: CustomEvent<string>) => this._emit("ratio-change", e.detail)}"
      ></brew-text-field>
      <p class="hint">
        푸어오버·드립 기본값은 1:16입니다. 에스프레소는 1:2, 콜드브루는 1:3–5를 참고하세요.
      </p>

      <div class="row">
        <brew-text-field
          label="물 양 (g)"
          type="number"
          min="0"
          .value="${this.water}"
          @value-change="${(e: CustomEvent<string>) => this._emit("water-change", e.detail)}"
        ></brew-text-field>
        <brew-text-field
          label="컵 용량 (oz)"
          type="number"
          min="0"
          .value="${this.oz}"
          @value-change="${(e: CustomEvent<string>) => this._emit("oz-change", e.detail)}"
        ></brew-text-field>
      </div>
      <p class="hint">물 양과 컵 용량은 서로 자동 연동됩니다.</p>

      ${
        this.coffee !== null
          ? html`
              <div class="result">
                <div class="result-label">필요한 원두</div>
                <div class="result-value">${this.coffee}g</div>
              </div>
            `
          : nothing
      }
    `;
  }
}
