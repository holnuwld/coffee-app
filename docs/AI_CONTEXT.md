# Brewing Station Architectural & Implementation Context

> [!NOTE]
> This document summarizes the architecture and design conventions of **Brewing Station**, a personalized pour-over coffee PWA customized from the MIT-licensed [`quincarter/brew-me-app-lit`](https://github.com/quincarter/brew-me-app-lit) codebase with **Felicita Arc** Web Bluetooth scale integration.

## Origin & Core Architecture

Built on standard Lit 3 Web Components, strict TypeScript, Vite, and Preact Signals:

- **Component Architecture**: Reusable components live in `src/components/<name>/` as three distinct files:
  - PascalCase class file (`Thing.ts`)
  - kebab-case custom element registration file (`brew-thing.ts`) guarding `customElements.define`
  - `thing.styles.ts` file exporting `ThingStyles` as a `css` tagged template
- **Views**: Views live in `src/views/<name>/` as a single `@customElement`-decorated file plus a sibling `.styles.ts` file, lazy-loaded per route.
- **State Management**: App state lives in framework-agnostic signal stores under `src/shared/stores/`, using `@lit-labs/preact-signals`.
  - **Persistent Data**: Backed by IndexedDB via `idb` and `persistentSignal` (saved brews, brew logs, custom beans/drippers/filters, per-grinder last-grind settings).
  - **Ephemeral State**: Live scale readings, timer state, and calculator inputs reset on reload.
- **Routing**: Powered by `@lit-labs/router`, configured in `src/app-shell.ts` with `withBase(...)` for GitHub Pages subpath hosting (`/coffee-app/`).
- **Theming**: CSS custom properties on `:root` / `[data-theme="dark"]` in `src/index.css`, driven by `detectColorScheme` (`src/shared/utilities/detect-color-scheme.utility.ts`) and `brew-theme-toggle` (`src/shared/stores/theme.store.ts`). Default design direction is a clean white-tone Pour Studio layout.
- **Responsive Layout**: Full-bleed mobile layout with bottom navigation below `840px` (`EXPANDED_BREAKPOINT_PX`). At `840px` and wider, `brew-bottom-nav` switches to a fixed left rail (`88px`), content centers cleanly, and sheets adapt to modal dialogs.

## Primary Navigation & Brewing Station Flows

Bottom navigation exposes 4 tabs:

1. **홈 (`/`)** (`src/views/home-page/`):
   - Displays the 12 active pour-over recipes from `src/shared/data/my-recipes.data.ts` with dripper filter chips (`전체`, `V60`, `Orea`, `네오`, `UFO`, `오리가미`, `플랫바텀`).
   - Legacy upstream recipe/content data is archived under `src/shared/data/etc/`.
   - Tapping a recipe opens `brew-pour-setup-sheet` (`src/components/pour-setup-sheet/`) to pick beans, water temperature, grinder/grind size (remembered per grinder), dripper, and filter before entering the brewing HUD.
2. **기록 (`/saved`)** (`src/views/saved-page/`):
   - Lists saved brew logs (`IMyBrewLog`) with inline editing for grind direction, taste tags, rating, elapsed time, and notes, alongside legacy saved ratios.
3. **계산기 (`/calculate`)** (`src/views/calculator-page/`):
   - Pour-over and espresso ratio calculators localized into natural Korean specialty-coffee terminology (`src/shared/utilities/brew-type-label.utility.ts`).
4. **Settings (`/more`)** (`src/views/more-page/`):
   - Streamlined settings screen showing local IndexedDB storage summary, JSON export/import backup (`src/shared/utilities/export-data.utility.ts`), and 1-tap **`최신 버전으로 업데이트`** (`refreshApp()`).

### Real-Time Brewing HUD (`/timer`) (`src/views/timer-page/`)

- Managed by `src/shared/stores/pour-studio.store.ts`.
- Supports **auto-start on water pour** and manual **`시작 ↔ 완료 · 저장`** toggle, plus explicit **`원두 영점`** ratio scaling (`scalePourRecipeForDose`) so water targets adjust proportionally to actual coffee dose.
- **Segmented phase timeline** with 5-second pre-step countdown alert, continuous overtime timer with red **`+MM:SS`** badge, high-contrast blue current weight vs. 2/3-size dark target weight, real-time SVG weight & flow curve, and upfront pouring notes inside the step timeline.
- Uses `.peek()` inside BLE `effect()` handlers to avoid `@preact/signals-core` cycle errors.
- On completion, captures the frozen elapsed time & weight snapshot and opens `brew-pour-finish-sheet` (`src/components/pour-finish-sheet/`).

## Web Bluetooth Scale Stack

- **`src/shared/ble/felicita-scale.ts`**: Felicita Arc Web Bluetooth driver (`0xFFE0` / `0xFFE1`, 18-byte packet decoder, 600ms sliding-window flow rate, ASCII commands `T`/`R`/`S`/`C`/`D`/`U`, `FELICITA`/`Felicita` discovery prefix filter with `Scan All BLE` debug fallback).
- **`src/shared/ble/bookoo-scale.ts` / `bookoo-monitor.ts`**: Retained upstream Bookoo BLE drivers.
- **`src/shared/stores/device-connection.store.ts`**: Manages connection state, live telemetry signals, and silent `navigator.bluetooth.getDevices()` auto-reconnect with a `watchAdvertisements` fallback on app launch and foreground return (initialized from `src/app-shell.ts`).

## PWA, Updates & Deployment

- **Icons & Manifest**: Custom black-and-white `Brewing Station` icon set in `public/icons/` (`vite.config.ts` with `vite-plugin-pwa`).
- **Offline & Updates**: Workbox precaches the app shell. `src/shared/utilities/register-service-worker.utility.ts` checks for updates on foreground `visibilitychange` and provides `refreshApp()` to clear Cache Storage and unregister stale service workers **without** deleting IndexedDB user data.
- **Hosting**: Deployed automatically on `main` push via `.github/workflows/deploy-pages.yml` (`VITE_BASE=/coffee-app/`, copying `dist/index.html` to `dist/404.html` and adding `.nojekyll`) to `https://holnuwld.github.io/coffee-app/`.
- **Design Previews**: Standalone comparison/layout previews live at `public/preview.html` and `public/hud-preview.html`.

## File & Directory Layout

```text
src/
  app-shell.ts / app-shell.styles.ts   – Root element, router setup, global sheets & auto-reconnect init
  index.css                            – Design tokens (light/dark) & global base styles
  components/                          – Reusable Lit components (3-file structure)
    pour-setup-sheet/                  – Pre-brew bean/temp/grinder/dripper/filter sheet
    pour-finish-sheet/                 – Post-brew log & review sheet
    device-connect-sheet/              – Bluetooth scale discovery & debug sheet
  views/                               – Lazy-loaded route screens (home, timer, saved, calculator, more)
  shared/
    ble/                               – Felicita Arc & Bookoo Web Bluetooth drivers
    configuration/                     – Route declarations & base path helpers
    stores/                            – Preact Signal stores (pour-studio, device-connection, brew, timer, etc.)
    data/
      my-recipes.data.ts               – 12 active Brewing Station recipes, grinders, defaults & scaling helpers
      etc/                             – Archived upstream brew guides & legacy recipe data
    interfaces/                        – TypeScript interfaces & types (prefixed with `I`)
    styles/                            – Shared responsive breakpoint constants
    utilities/                         – Helper functions (SW update, backup/export, labels) & unit tests
```
