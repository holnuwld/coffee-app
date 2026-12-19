import { type HTMLTemplateResult, html, LitElement, SVGTemplateResult } from "lit";
import { property } from "lit/decorators.js";
import "../icon/brew-icon";
import { resolveAppHref } from "../../shared/configuration/base-path";
import { BottomNavStyles } from "./bottom-nav.styles";
import {
  CALCULATE_ICON_SVG,
  HOME_ICON_SVG,
  SAVED_ICON_SVG,
  SETTINGS_ICON_SVG,
} from "../../shared/icons/icons";

export type BottomNavTab = "home" | "calculate" | "saved" | "more" | "";

interface NavTabConfig {
  id: BottomNavTab;
  href: string;
  icon: SVGTemplateResult;
  label: string;
}

const TABS: NavTabConfig[] = [
  { id: "home", href: "/", icon: HOME_ICON_SVG, label: "브루잉" },
  {
    id: "calculate",
    href: "/calculate",
    icon: CALCULATE_ICON_SVG,
    label: "계산기",
  },
  { id: "saved", href: "/saved", icon: SAVED_ICON_SVG, label: "기록" },
  { id: "more", href: "/more", icon: SETTINGS_ICON_SVG, label: "Settings" },
];

/**
 * # Bottom Nav
 * The persistent 4-tab navigation bar shown at the bottom of every BrewMe
 * screen. The current section is highlighted with a pill background,
 * mirroring the source design.
 * ## Usage
 * ```html
 * <brew-bottom-nav active="home"></brew-bottom-nav>
 * ```
 * @element brew-bottom-nav
 */
export class BottomNav extends LitElement {
  static styles = [BottomNavStyles];

  /** Which tab is highlighted. Leave empty if a screen doesn't map to any of the 4 tabs. */
  @property({ type: String }) active: BottomNavTab = "";

  render(): HTMLTemplateResult {
    return html`
      <nav class="nav">
        ${TABS.map((tab) => {
          const isActive = tab.id === this.active;
          return html`
            <a class="tab" href="${resolveAppHref(tab.href)}">
              <span class="icon-wrap ${isActive ? "active" : ""}">
                <brew-icon .svg="${tab.icon}"></brew-icon>
              </span>
              <span class="label ${isActive ? "active" : ""}">${tab.label}</span>
            </a>
          `;
        })}
      </nav>
    `;
  }
}
