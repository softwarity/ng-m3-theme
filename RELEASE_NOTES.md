# Release Notes - @softwarity/ng-m3-theme

## NEXT RELEASE

---

## 0.2.1

### Security

- **Published without a stored token** - the package now reaches npm through trusted publishing: npm accepts it only from this repository's release job, once approved, with its provenance. Nothing changes in how it is used.

---

## 0.2.0

- **Breaking:** `roles()` is removed: showing or hiding elements by role has nothing to do with a theme. It is now its own package, [`@softwarity/css-granted`](https://softwarity.github.io/granted/#/css). Install it, then replace `@include theme.roles(...)` with `@include granted.roles(...)`, after `@use '@softwarity/css-granted' as granted;`. Same arguments, and `any-role` works as before.

---

## 0.1.3

- Success and warning colours, which Material does not define, added the way Material Theme Builder adds a custom colour: `--theme-success`, `--theme-on-success`, `--theme-success-container`, `--theme-on-success-container`, and the same for `warning`, in `light-dark()`. Catppuccin green and peach, checked like the Material roles (4.5:1 as text on every surface, 7:1 for a container's ink). Utility classes `text-success`, `bg-success`, `bg-success-container`... and Sass maps `$extended-light` / `$extended-dark`.
- The scrim of an `over` drawer is lighter in light (18% instead of Material's 40% for both schemes), which turned the page under it a heavy grey on Latte.
- `.material-symbols-outlined` is no longer emitted when `$embed-fonts` lists fonts without `material-symbols`: nothing would draw it.

---

## 0.1.2

- `$embed-fonts` also takes a list of fonts, among `roboto`, `bricolage-grotesque`, `jetbrains-mono` and `material-symbols`. A font left out gets no `@font-face`, so its file is not copied into the build: an application drawing its icons in SVG drops `material-symbols` and saves about 700 KB.

---

## 0.1.1

- Light scheme easier to read. The ink is darkened from Latte's soft text, same hue: `on-surface` 12:1 on the base (was 7:1), `on-surface-variant` 7:1 (was 5.5:1). `outline-variant` is Latte `overlay0` (2.3:1, was 1.6:1), so outlined cards, tables and dividers show.
- Containers are pastel in both schemes: the accent mixed into the base (25% light, 20% dark) with the accent as ink at 7:1, instead of Material's tone 90 at full chroma, which gave a fluorescent cyan in light. The tonal palettes (fixed roles) are capped at chroma 24.
- A disabled interactive chip no longer gets the pointer cursor.
- README: how to resolve a theme colour for a canvas (ECharts, Chart.js).

---

## 0.1.0

- First release. Material 3 theme for Angular Material 22 in Catppuccin colours: Latte in light, Macchiato in dark, every `--mat-sys-*` colour role filled and checked for contrast (4.5:1 for text, 3:1 for outlines). One stylesheet serves both modes through `light-dark()` and the CSS `color-scheme` property.
- `core($color-scheme, $density, $uppercase-buttons)`: embedded fonts (Roboto, Bricolage Grotesque, JetBrains Mono, Material Symbols Outlined), document defaults, themed scrollbars, autofill fix, Material fixes, upper-case button labels.
- Helper classes bound to Material tokens: layout, 4px spacing scale, colour roles, shape and elevation, `.mono`, `textarea.oneline`, `.danger-zone` / `.danger`, `tooltip-lines`, `snackbar-error`.
- `<mat-icon>` animations: spin, pulse, shake, beat, fade, beat-fade, flip-h1/h2/v1/v2. They stop under `prefers-reduced-motion`.
- `roles($known-roles, $superuser-role)`: role-based visibility in pure CSS. `table-frame()` and `table-banded-rows()` mixins.
