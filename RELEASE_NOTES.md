# Release Notes - @softwarity/ng-m3-theme

## NEXT RELEASE

---

## 0.1.0

- First release. Material 3 theme for Angular Material 22 in Catppuccin colours: Latte in light, Macchiato in dark, every `--mat-sys-*` colour role filled and checked for contrast (4.5:1 for text, 3:1 for outlines). One stylesheet serves both modes through `light-dark()` and the CSS `color-scheme` property.
- `core($color-scheme, $density, $uppercase-buttons)`: embedded fonts (Roboto, Bricolage Grotesque, JetBrains Mono, Material Symbols Outlined), document defaults, themed scrollbars, autofill fix, Material fixes, upper-case button labels.
- Helper classes bound to Material tokens: layout, 4px spacing scale, colour roles, shape and elevation, `.mono`, `textarea.oneline`, `.danger-zone` / `.danger`, `tooltip-lines`, `snackbar-error`.
- `<mat-icon>` animations: spin, pulse, shake, beat, fade, beat-fade, flip-h1/h2/v1/v2. They stop under `prefers-reduced-motion`.
- `roles($known-roles, $superuser-role)`: role-based visibility in pure CSS. `table-frame()` and `table-banded-rows()` mixins.
