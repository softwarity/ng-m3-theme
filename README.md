# @softwarity/ng-m3-theme

Material 3 theme for Angular Material, in [Catppuccin](https://catppuccin.com) colours: **Latte** in light, **Macchiato** in dark. Every `--mat-sys-*` colour role is filled, with embedded fonts (no CDN), utility classes and `<mat-icon>` animations.

Current release: <!-- version -->**0.1.3**<!-- /version -->. The release workflow rewrites this line, see [Releases](https://github.com/softwarity/ng-m3-theme/releases).

## Install

```bash
npm install @softwarity/ng-m3-theme
```

Peer dependency: `@angular/material` 22 or later.

## Use

```scss
// src/styles.scss
@use '@softwarity/ng-m3-theme' as theme;

@include theme.core();                                    // follows the OS
// @include theme.core($color-scheme: dark);              // starts in dark
// @include theme.core($density: -1, $uppercase-buttons: false);

@include theme.roles((root, dev, admin), $superuser-role: root);  // optional
```

`core()` emits, in order:

| Part | What it is |
|---|---|
| `fonts()` | `@font-face` for Roboto, Bricolage Grotesque, JetBrains Mono and Material Symbols Outlined, served from the package, plus the `.material-symbols-outlined` glyph class |
| `theme()` | `mat.theme()` and every Material colour role as `light-dark(<Latte>, <Macchiato>)` |
| `base()` | page box, body colours, themed scrollbars, autofill fix |
| `utilities()` | the helper classes below |
| `icon()` | `<mat-icon>` animations |
| `material-overrides()` | Material quirks, upper-case button labels, `snackbar-error` |

Each part is also exported on its own (`theme.fonts()`, `theme.utilities()`, ...) for an application that wants some and not others.

Point `<mat-icon>` at the embedded icon font once, at bootstrap:

```ts
inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
```

## The colours

Material 3 defines each colour role as a tone of a tonal palette. This theme keeps that structure and fills it from Catppuccin:

- **Surfaces, text, outlines** are Catppuccin's own colours (`base`, `mantle`, `crust`, `surface0-2`, `text`, `subtext`, `overlay`), each picked for the Material tone it stands for.
- **Accents**: primary = teal, secondary = sapphire, tertiary = mauve, error = red.
- **Containers** are what Catppuccin does for a tinted surface: the accent mixed into the base (25% in light, 20% in dark), inked with the accent at 7:1.
- **Fixed roles**, which Catppuccin has no idea of, are Material's own tones in the accent's hue, chroma capped so they stay pastel.
- **Light ink** is the one departure from Catppuccin: Latte's text (7:1 on its base) and subtext (5.5:1) read grey on a dense screen, so they are darkened, same hue, to 12:1 and 7:1. Latte's lines being pale too, `outline-variant` is `overlay0`.
- **Inverse roles** are the other flavour: a snackbar on a Latte page is a piece of Macchiato.

Contrast is enforced by the generator: every role used as text reaches 4.5:1 on every surface and container, outlines reach 3:1. Latte's accents are pastel (teal is 3.3:1 on Latte base), so in light they are darkened, hue and chroma unchanged, just enough to pass. The header of [`scss/_scheme.scss`](scss/_scheme.scss) lists each colour that was moved.

### Success and warning

Material defines no success or warning colour. The theme adds them the way Material Theme Builder adds a custom colour: four roles each, generated with the same contrast guarantees (4.5:1 as text on every surface, 7:1 for a container's ink), emitted under their own prefix so a role Material adds one day cannot collide.

| Token | Catppuccin |
|---|---|
| `--theme-success`, `--theme-on-success`, `--theme-success-container`, `--theme-on-success-container` | green |
| `--theme-warning`, `--theme-on-warning`, `--theme-warning-container`, `--theme-on-warning-container` | peach (Latte's yellow would have to go too dark to read as text) |

With the same utility classes as the Material roles: `text-success`, `bg-success`, `bg-success-container`, `text-on-success-container`, and the same for `warning`.

All the maps are exported, with the raw Catppuccin palettes:

```scss
@use 'sass:map';
@use '@softwarity/ng-m3-theme' as theme;

$peach: map.get(theme.$catppuccin-dark, peach);
$primary-light: map.get(theme.$light, primary);
```

In components, use the tokens, never the hex values: `color: var(--mat-sys-primary)`.

### Colours for a canvas

A canvas (ECharts, Chart.js, CodeMirror themes built in JS) does not read CSS, and `getPropertyValue('--mat-sys-primary')` returns the unresolved `light-dark(...)`. Let the browser resolve it through an element:

```ts
export function cssColor(token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color; // rgb(...), for the scheme on screen
  probe.remove();
  return value;
}

cssColor('--mat-sys-on-surface-variant');
```

Resolve again when the scheme changes: watch the `style` attribute of `<html>` (a `MutationObserver`) and `matchMedia('(prefers-color-scheme: dark)')`.

## Light and dark

The tokens hold both modes (`light-dark()`). Which one shows is decided by the CSS **`color-scheme`** property, which `core()` sets on `<html>` from `$color-scheme` (`light dark` by default, meaning: follow the OS). To switch at runtime:

```ts
const root = document.documentElement;
root.style.colorScheme = 'dark';   // force dark
root.style.colorScheme = 'light';  // force light
root.style.colorScheme = '';       // back to the stylesheet's value
```

No token is recomputed: the browser re-resolves every `light-dark()` in place. To avoid a flash on load, apply a stored choice from a small inline script in `index.html`, before the stylesheet.

## Configuration

Set before the first `@use`, all optional:

```scss
@use '@softwarity/ng-m3-theme' as theme with (
  $plain-family: 'Roboto',                 // body text
  $brand-family: 'Bricolage Grotesque',    // display, headline, title
  $mono-family: ('JetBrains Mono', ui-monospace, monospace),  // .mono
  $embed-fonts: true,                      // false: none; or a list, e.g. (roboto, jetbrains-mono)
  $font-path: '../assets/fonts',           // or a root-relative '/fonts'
);
```

`$embed-fonts` picks among `roboto`, `bricolage-grotesque`, `jetbrains-mono` and `material-symbols`. Angular copies only the font files a `url()` names, so a font left out costs nothing in the build output: an application drawing its icons in SVG drops `material-symbols` and saves about 700 KB.

`$font-path` is resolved by Angular against `scss/_fonts.scss`, which is what lets the build find, fingerprint and emit the font files from `node_modules`. To serve them yourself, give a root-relative path.

## Helper classes

All bound to Material tokens.

| Family | Classes |
|---|---|
| Display, flex | `block` `inline-block` `hidden` `flex` `inline-flex` `flex-col` `flex-row` `flex-wrap` `flex-1` `flex-auto` `flex-none` `items-*` `justify-*` `self-*` `grow` `shrink-0` |
| Grid | `grid` `grid-cols-2..4` `col-span-full` |
| Spacing (4px scale: 0 1 2 3 4 6 8) | `p-*` `px-*` `py-*` `pt-*` `pb-*` `pl-*` `pr-*`, the same for `m`, `gap-*` `gap-x-*` `gap-y-*`, `m-auto` `mx-auto` |
| Sizing | `w-full` `h-full` `w-screen` `h-screen` `min-h-screen` `min-w-0` `min-h-0` |
| Text | `text-left/center/right` `font-light/normal/medium/bold` `uppercase` `truncate` `nowrap` `mono` |
| Colours | `text-{primary,secondary,tertiary,error,success,warning}`, `bg-*` (with its on-colour), `bg-*-container`, `text-on-*`, `text-muted`, `bg-surface`, `bg-surface-container{,-lowest,-low,-high,-highest}`, `border-outline`, `border-outline-variant` |
| Shape, elevation | `rounded-none` `rounded-sm` (4px) `rounded` (8px) `rounded-lg` (12px) `rounded-xl` (16px) `rounded-2xl` (28px) `rounded-full`, from the Material corner roles, `elevation-0..5` |
| Layout | `overflow-*` `relative` `absolute` `fixed` `sticky` `cursor-pointer` `hide-sm/md/lg` `show-sm-only` |
| Forms | `textarea.oneline`: a single-line field browsers never autofill |
| Destructive | `.danger-zone` (framed section; its buttons turn red), `.danger` on any Material button variant |
| Overlays | `matTooltipClass="tooltip-lines"` keeps line breaks; `panelClass: 'snackbar-error'` |

## Icon animations

On any `<mat-icon>`, as an attribute or a class: `spin`, `pulse`, `shake`, `beat`, `fade`, `beat-fade`, and on hover `flip-h1`, `flip-h2`, `flip-v1`, `flip-v2`.

```html
<mat-icon spin>autorenew</mat-icon>
<mat-icon [attr.beat]="unread() ? '' : null">notifications</mat-icon>
```

`spin="false"` turns one off. Under `prefers-reduced-motion: reduce` they all stop.

## Tables

Mixins, not classes, so they apply where the component needs them:

```scss
@use '@softwarity/ng-m3-theme' as theme;

.table-wrap { @include theme.table-frame; }        // the scrolling frame
:host       { @include theme.table-banded-rows; }  // bands + Material hover state layer
```

## Role-based visibility

```scss
@include theme.roles((root, dev, admin), $superuser-role: root);
```

```html
<button mat-button any-role="dev admin">Deploy</button>
```

The element is hidden unless `<body>` carries one of the listed roles as a class (`document.body.classList.add('dev')`). Pure CSS: it also holds on markup Angular did not render. It only ever **hides**, so an element keeps its own `display` when it shows. A role missing from the list never lets anything through. It is no security: the server must refuse what the role does not allow.

## Development

```bash
npm install
npm test          # generated files up to date, both test stylesheets compile, every role emitted
npm run scheme    # regenerate scss/_scheme.scss and scss/_palettes.scss
```

`scss/_scheme.scss` and `scss/_palettes.scss` are generated by [`scripts/build-scheme.mjs`](scripts/build-scheme.mjs) from `@catppuccin/palette`: change the script, never the files. `npm test` fails if they were edited by hand.

## Release

**Actions → Release**, pick `patch`, `minor` or `major`. The workflow runs the tests, resolves `## NEXT RELEASE` in [RELEASE_NOTES.md](RELEASE_NOTES.md) into the version, commits and tags, publishes to npm, and only then pushes and creates the GitHub Release: a failed publish leaves nothing to roll back. It needs the repository secret `NPM_TOKEN`.

## Licence

MIT, see [LICENSE](LICENSE). The fonts in `assets/fonts` keep their own licences, see [assets/fonts/README.md](assets/fonts/README.md). Catppuccin is MIT.
