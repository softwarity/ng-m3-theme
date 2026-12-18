// Writes scss/_scheme.scss and scss/_palettes.scss from the Catppuccin palette.
//
//   npm run scheme            regenerate both files
//   npm run scheme -- --check fail if the committed files differ from what this
//                             script would write (run by npm test)
//
// The two generated files are data only: never edit them by hand, change this
// script and regenerate.
//
// HOW EVERY MATERIAL ROLE IS FILLED
//
// Material 3 defines each colour role as a tone of a tonal palette
// (@angular/material core/tokens/m3/_md-sys-color.scss): primary is primary-40 in
// light and primary-80 in dark, a surface container is neutral-94, and so on.
// This script keeps that structure and fills it from Catppuccin:
//
// - Where Catppuccin HAS a colour for the job (the surfaces, the text, the
//   outlines, the accents), the role takes it: Latte for light, Macchiato for
//   dark. The tables below name, for each role, the Catppuccin colour picked
//   and the Material tone it stands for, so the choice can be checked.
// - The CONTAINERS are what Catppuccin itself does for a tinted surface: the
//   accent mixed into the flavour's base (25% in light, 20% in dark), with the
//   accent as ink, moved in tone until it reads at 7:1 on it. Material's own
//   tone 90 at the accent's full chroma gave a fluorescent cyan in light.
// - The FIXED roles, which Catppuccin has no idea of, take Material's own tones
//   in the accent's hue, chroma capped (CHROMA_CAP) so they stay pastel.
//
// The one place this leaves Catppuccin: the INK of the light scheme. Latte's
// text is a soft #4c4f69, 7:1 on its base where Material's on-surface reaches
// about 15:1, and its subtext 5.5:1; on a dense console that reads grey. Both
// are darkened, same hue, to INK_LIGHT and INK_VARIANT_LIGHT on the base. Latte's own
// lines are pale too (surface1 is 1.6:1), so outline-variant takes overlay0.
//
// Accessibility is then enforced, not hoped for: a role used as text must reach
// 4.5:1 on every surface it sits on, and an outline 3:1. Latte's accents are
// pastel and do not all reach it (teal is 3.3:1 on Latte base), so an accent
// that falls short is darkened (light) or lightened (dark), hue and chroma
// unchanged, just enough to pass. The script fails rather than writing a pair
// that does not.

import { readFileSync, writeFileSync } from 'node:fs';
import { flavors } from '@catppuccin/palette';
import { Hct, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

const LIGHT = flavors.latte;
const DARK = flavors.macchiato;

// Which Catppuccin accent carries which Material accent role.
const ACCENTS = { primary: 'teal', secondary: 'sapphire', tertiary: 'mauve', error: 'red' };

// Extended colours: what Material Theme Builder calls custom colours, roles
// Material itself does not define. Same four roles as an accent (colour, ink,
// container, container ink), same contrast guarantees. Emitted as --theme-*,
// never as --mat-sys-*, so a role Material adds one day cannot collide.
// Warning is peach rather than yellow: Latte's yellow has to go so dark to read
// as text that it stops being yellow.
const EXTENDED = { success: 'green', warning: 'peach' };

// The share of the accent in a container, mixed into the flavour's base.
const CONTAINER_MIX = { light: 0.25, dark: 0.2 };
// The contrast of a container's ink on it.
const ON_CONTAINER = 7;
// Light ink, on the base: Latte's text and subtext darkened to these ratios.
const INK_LIGHT = 12;
const INK_VARIANT_LIGHT = 7;
// The chroma ceiling of the tonal palettes (fixed roles, mat.theme input).
const CHROMA_CAP = 24;

// The tones Angular Material expects in a palette passed to mat.theme().
const TONES = [0, 10, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 95, 98, 99, 100];
const NEUTRAL_EXTRA = [4, 6, 12, 17, 22, 24, 87, 92, 94, 96];

// ── colour arithmetic ────────────────────────────────────────────────────────

const hex = (h) => h.toLowerCase();
const c = (flavor, name) => hex(flavor.colors[name].hex);
const hct = (h) => Hct.fromInt(argbFromHex(h));
const toneOf = (h) => hct(h).tone;
const withTone = (h, tone) => {
  const { hue, chroma } = hct(h);
  return hex(hexFromArgb(Hct.from(hue, chroma, tone).toInt()));
};

// sRGB mix, t being the share of a: the same arithmetic as CSS
// color-mix(in srgb, a t, b).
function mix(a, b, t) {
  const ch = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  const out = [0, 1, 2].map((i) => Math.round(ch(a, i) * t + ch(b, i) * (1 - t)));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function luminance(h) {
  const [r, g, b] = [0, 1, 2]
    .map((i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// The colour itself when it already reaches min against every ground, else
// the same hue and chroma moved in tone (darker on a light scheme, lighter on a
// dark one) by the smallest step that does.
function fit(colour, grounds, min, direction) {
  const passes = (h) => grounds.every((g) => contrast(h, g) >= min);
  if (passes(colour)) return colour;
  const start = toneOf(colour);
  for (let step = 0.5; step <= 100; step += 0.5) {
    const t = start + (direction === 'darker' ? -step : step);
    if (t < 0 || t > 100) break;
    const candidate = withTone(colour, t);
    if (passes(candidate)) return candidate;
  }
  throw new Error(colour + ': no tone reaches ' + min + ':1 on ' + grounds.join(', '));
}

// ── the palettes mat.theme() is given ────────────────────────────────────────
//
// Built from the LATTE accents: they are the saturated ones, and the palette is
// also where the containers and fixed roles come from. The neutral ramps come
// from Catppuccin's text and overlay colours, which carry its blue-grey cast.

const palette = (h) => {
  const { hue, chroma } = hct(h);
  return TonalPalette.fromHueAndChroma(hue, Math.min(chroma, CHROMA_CAP));
};
const ramps = {
  primary: palette(c(LIGHT, ACCENTS.primary)),
  secondary: palette(c(LIGHT, ACCENTS.secondary)),
  tertiary: palette(c(LIGHT, ACCENTS.tertiary)),
  error: palette(c(LIGHT, ACCENTS.error)),
  neutral: palette(c(LIGHT, 'text')),
  'neutral-variant': palette(c(LIGHT, 'overlay2')),
};
const tone = (ramp, t) => hex(hexFromArgb(ramps[ramp].tone(t)));

// ── the schemes ──────────────────────────────────────────────────────────────
//
// Each role: the Catppuccin colour, and (in the comment) the Material tone it
// stands for. Catppuccin has six grounds per flavour; Material wants nine, so
// the in-between ones are sRGB mixes of their two neighbours.

function surfaces(mode) {
  if (mode === 'light') {
    const L = (n) => c(LIGHT, n);
    return {
      background: L('base'), //                                         neutral 98
      surface: L('base'), //                                            neutral 98
      'surface-bright': L('base'), //                                   neutral 98
      'surface-dim': L('surface0'), //                                  neutral 87
      'surface-container-lowest': mix(L('base'), '#ffffff', 0.5), //    neutral 100
      'surface-container-low': mix(L('base'), L('mantle'), 0.5), //     neutral 96
      'surface-container': L('mantle'), //                              neutral 94
      'surface-container-high': mix(L('mantle'), L('crust'), 0.5), //   neutral 92
      'surface-container-highest': L('crust'), //                       neutral 90
      'surface-variant': L('crust'), //                                 neutral-variant 90
      'on-background': L('text'), //                                    neutral 10
      'on-surface': L('text'), //                                       neutral 10
      'on-surface-variant': L('subtext1'), //                           neutral-variant 30
      outline: L('overlay2'), //                                        neutral-variant 50
      'outline-variant': L('overlay0'), //                              neutral-variant 80
      // The inverse roles are the OTHER flavour: a snackbar on a Latte page is
      // a piece of Macchiato, which is what Material means by "inverse".
      'inverse-surface': c(DARK, 'base'), //                            neutral 20
      'inverse-on-surface': c(DARK, 'text'), //                         neutral 95
      shadow: '#000000', //                                             neutral 0
      scrim: '#000000', //                                              neutral 0
    };
  }
  const D = (n) => c(DARK, n);
  return {
    background: D('base'), //                                           neutral 6
    surface: D('base'), //                                              neutral 6
    'surface-bright': D('surface1'), //                                 neutral 24
    'surface-dim': D('mantle'), //                                      neutral 6
    'surface-container-lowest': D('crust'), //                          neutral 4
    'surface-container-low': D('mantle'), //                            neutral 10
    'surface-container': mix(D('base'), D('surface0'), 0.75), //        neutral 12
    'surface-container-high': D('surface0'), //                         neutral 17
    'surface-container-highest': mix(D('surface0'), D('surface1'), 0.5), // neutral 22
    'surface-variant': D('surface1'), //                                neutral-variant 30
    'on-background': D('text'), //                                      neutral 90
    'on-surface': D('text'), //                                         neutral 90
    'on-surface-variant': D('subtext1'), //                             neutral-variant 90
    outline: D('overlay1'), //                                          neutral-variant 60
    'outline-variant': D('surface1'), //                                neutral-variant 30
    'inverse-surface': c(LIGHT, 'crust'), //                            neutral 90
    'inverse-on-surface': c(LIGHT, 'text'), //                          neutral 20
    shadow: '#000000', //                                               neutral 0
    scrim: '#000000', //                                                neutral 0
  };
}

// The grounds a role used as TEXT has to read on: the surface and the five
// containers, which is where Material puts text. surface-dim and surface-bright
// are not among them: they are the page itself in its darker and lighter states,
// and Material makes no contrast promise for text on them either. Fitting the
// Latte accents to surface-dim as well pushed teal down to a near-black #006368.
const GROUND_ROLES = [
  'surface', 'surface-container-lowest', 'surface-container-low',
  'surface-container', 'surface-container-high', 'surface-container-highest',
];

function scheme(mode) {
  const s = surfaces(mode);
  const grounds = GROUND_ROLES.map((r) => s[r]);
  const flavor = mode === 'light' ? LIGHT : DARK;
  const way = mode === 'light' ? 'darker' : 'lighter';
  const out = { ...s };

  out.outline = fit(s.outline, grounds, 3, way);
  if (mode === 'light') {
    out['on-surface'] = fit(s['on-surface'], [s.surface], INK_LIGHT, 'darker');
    out['on-background'] = out['on-surface'];
    out['on-surface-variant'] = fit(s['on-surface-variant'], [s.surface], INK_VARIANT_LIGHT, 'darker');
  }
  out['on-surface-variant'] = fit(out['on-surface-variant'], grounds, 4.5, way);

  for (const [role, accent] of Object.entries(ACCENTS)) {
    // The accent itself, fitted to read as text on every surface.
    out[role] = fit(c(flavor, accent), grounds, 4.5, way);
    // Material's on-colour is tone 100 (light) / tone 20 (dark); Catppuccin's
    // ink for an accent is its lightest ground (light) / its crust (dark).
    out['on-' + role] = mode === 'light' ? s['surface-container-lowest'] : c(DARK, 'crust');
    // Catppuccin's tinted surface: the accent mixed into the base, inked with
    // the accent itself.
    out[role + '-container'] = mix(c(flavor, accent), s.surface, CONTAINER_MIX[mode]);
    out['on-' + role + '-container'] = fit(c(flavor, accent), [out[role + '-container']], ON_CONTAINER, way);
    // The fixed roles are the same in both schemes, by definition.
    if (role !== 'error') {
      out[role + '-fixed'] = tone(role, 90);
      out[role + '-fixed-dim'] = tone(role, 80);
      out['on-' + role + '-fixed'] = tone(role, 10);
      out['on-' + role + '-fixed-variant'] = tone(role, 30);
    }
  }
  out['surface-tint'] = out.primary;
  return out;
}

function extended(mode) {
  const s = surfaces(mode);
  const grounds = GROUND_ROLES.map((r) => s[r]);
  const flavor = mode === 'light' ? LIGHT : DARK;
  const way = mode === 'light' ? 'darker' : 'lighter';
  const out = {};
  for (const [role, accent] of Object.entries(EXTENDED)) {
    out[role] = fit(c(flavor, accent), grounds, 4.5, way);
    out['on-' + role] = mode === 'light' ? s['surface-container-lowest'] : c(DARK, 'crust');
    out[role + '-container'] = mix(c(flavor, accent), s.surface, CONTAINER_MIX[mode]);
    out['on-' + role + '-container'] = fit(c(flavor, accent), [out[role + '-container']], ON_CONTAINER, way);
  }
  return out;
}

const light = scheme('light');
const dark = scheme('dark');
// The inverse primary is the primary of the other scheme: it sits on the
// inverse surface, which is the other scheme's ground.
light['inverse-primary'] = dark.primary;
dark['inverse-primary'] = light.primary;
// Likewise the inverse ink of the dark scheme is the light scheme's ink.
dark['inverse-on-surface'] = light['on-surface'];
const extLight = extended('light');
const extDark = extended('dark');

// ── checks ───────────────────────────────────────────────────────────────────

// Every role Material defines, read from Material itself: a role added in a
// later version fails here instead of silently keeping a generated colour.
const material = readFileSync(
  new URL('../node_modules/@angular/material/core/tokens/m3/_md-sys-color.scss', import.meta.url),
  'utf8',
);
const block = material.slice(material.indexOf('md-sys-color-values-light'));
const materialRoles = [...block.matchAll(/^\s{4}([a-z-]+): map\.get/gm)].map((m) => m[1]);
for (const [name, s] of [['light', light], ['dark', dark]]) {
  const missing = materialRoles.filter((r) => !(r in s));
  const extra = Object.keys(s).filter((r) => !materialRoles.includes(r));
  if (missing.length || extra.length) {
    throw new Error(name + ': missing [' + missing.join(', ') + '] unknown [' + extra.join(', ') + ']');
  }
}

// [foreground, background, minimum]: every pair Material draws one on the other.
const PAIRS = [
  ...['primary', 'secondary', 'tertiary', 'error'].flatMap((r) => [
    ['on-' + r, r, 4.5],
    ['on-' + r + '-container', r + '-container', ON_CONTAINER],
  ]),
  ...['primary', 'secondary', 'tertiary'].flatMap((r) => [
    ['on-' + r + '-fixed', r + '-fixed', 4.5],
    ['on-' + r + '-fixed', r + '-fixed-dim', 4.5],
    ['on-' + r + '-fixed-variant', r + '-fixed', 4.5],
  ]),
  ['inverse-on-surface', 'inverse-surface', 4.5],
  ['inverse-primary', 'inverse-surface', 4.5],
  ...GROUND_ROLES.flatMap((g) => [
    ['on-surface', g, 4.5],
    ['on-surface-variant', g, 4.5],
    ['primary', g, 4.5],
    ['secondary', g, 4.5],
    ['tertiary', g, 4.5],
    ['error', g, 4.5],
    ['outline', g, 3],
  ]),
];
const failures = [];
for (const [name, s] of [['light', light], ['dark', dark]]) {
  for (const [fg, bg, min] of PAIRS) {
    const ratio = contrast(s[fg], s[bg]);
    if (ratio < min) failures.push(name + ': ' + fg + ' on ' + bg + ' = ' + ratio.toFixed(2) + ':1 (< ' + min + ')');
  }
}
const EXT_PAIRS = [
  ...Object.keys(EXTENDED).flatMap((r) => [
    ['on-' + r, r, 4.5],
    ['on-' + r + '-container', r + '-container', ON_CONTAINER],
  ]),
];
for (const [name, ext, s] of [['light', extLight, light], ['dark', extDark, dark]]) {
  for (const [fg, bg, min] of EXT_PAIRS) {
    const ratio = contrast(ext[fg], ext[bg]);
    if (ratio < min) failures.push(name + ': ' + fg + ' on ' + bg + ' = ' + ratio.toFixed(2) + ':1 (< ' + min + ')');
  }
  for (const r of Object.keys(EXTENDED)) {
    for (const g of GROUND_ROLES) {
      const ratio = contrast(ext[r], s[g]);
      if (ratio < 4.5) failures.push(name + ': ' + r + ' on ' + g + ' = ' + ratio.toFixed(2) + ':1 (< 4.5)');
    }
  }
}
if (failures.length) throw new Error('contrast:\n  ' + failures.join('\n  '));

// ── output ───────────────────────────────────────────────────────────────────

const HEADER = '// GENERATED by scripts/build-scheme.mjs from @catppuccin/palette - do not edit.\n' +
  '// Change the script and run: npm run scheme\n';
const sorted = (o) => Object.keys(o).sort().map((k) => [k, o[k]]);
const sassMap = (name, entries, comment) =>
  (comment ? '/// ' + comment + '\n' : '') +
  '$' + name + ': (\n' + entries.map(([k, v]) => '  ' + k + ': ' + v + ',').join('\n') + '\n);\n';

const adjusted = (s, flavor) =>
  Object.entries(ACCENTS)
    .filter(([r, a]) => s[r] !== c(flavor, a))
    .map(([r, a]) => '//   ' + r + ': ' + a + ' ' + c(flavor, a) + ' -> ' + s[r])
    .join('\n') || '//   (none)';

const schemeFile =
  HEADER +
  '//\n' +
  '// Light: Catppuccin ' + LIGHT.name + '. Dark: Catppuccin ' + DARK.name + '.\n' +
  '// Accents: ' + Object.entries(ACCENTS).map(([r, a]) => r + ' = ' + a).join(', ') + '.\n' +
  '//\n' +
  '// Accents moved in tone to reach 4.5:1 on every surface. Light:\n' + adjusted(light, LIGHT) + '\n' +
  '// Dark:\n' + adjusted(dark, DARK) + '\n\n' +
  sassMap('light', sorted(light), 'Every Material 3 colour role, light scheme (Catppuccin ' + LIGHT.name + ').') + '\n' +
  sassMap('dark', sorted(dark), 'Every Material 3 colour role, dark scheme (Catppuccin ' + DARK.name + ').') + '\n' +
  sassMap('extended-light', sorted(extLight), 'Extended roles (' + Object.entries(EXTENDED).map(([r, a]) => r + ' = ' + a).join(', ') + '), light. Emitted as --theme-*.') + '\n' +
  sassMap('extended-dark', sorted(extDark), 'Extended roles, dark.') + '\n' +
  sassMap('catppuccin-light', Object.entries(LIGHT.colors).map(([k, v]) => [k, hex(v.hex)]), 'The Catppuccin ' + LIGHT.name + ' palette, for an app that needs a named colour.') + '\n' +
  sassMap('catppuccin-dark', Object.entries(DARK.colors).map(([k, v]) => [k, hex(v.hex)]), 'The Catppuccin ' + DARK.name + ' palette.');

const ramp = (name, tones) =>
  sassMap(name, [...tones].sort((a, b) => a - b).map((t) => [t, tone(name, t)]));
const palettesFile =
  HEADER +
  '//\n' +
  '// The tonal palettes mat.theme() requires as input, built in HCT from the\n' +
  '// Catppuccin ' + LIGHT.name + ' accents (neutrals from text and overlay2). The colour\n' +
  '// roles themselves then come from _scheme.scss, which overrides every one.\n\n' +
  "@use 'sass:map';\n\n" +
  ['primary', 'secondary', 'tertiary', 'error', 'neutral-variant'].map((n) => ramp(n, TONES)).join('\n') + '\n' +
  ramp('neutral', [...TONES, ...NEUTRAL_EXTRA]) + '\n' +
  '// The shape mat.theme() expects: a primary (or tertiary) ramp carrying the others.\n' +
  '$_rest: (\n  secondary: $secondary,\n  neutral: $neutral,\n  neutral-variant: $neutral-variant,\n  error: $error,\n);\n\n' +
  '$primary-palette: map.merge($primary, $_rest);\n' +
  '$tertiary-palette: map.merge($tertiary, $_rest);\n';

const targets = [
  [new URL('../scss/_scheme.scss', import.meta.url), schemeFile],
  [new URL('../scss/_palettes.scss', import.meta.url), palettesFile],
];
const summary = materialRoles.length + ' roles + ' + Object.keys(extLight).length + ' extended, ' + (PAIRS.length + EXT_PAIRS.length + Object.keys(EXTENDED).length * GROUND_ROLES.length) * 2 + ' contrast pairs checked';
if (process.argv.includes('--check')) {
  const stale = targets.filter(([url, text]) => {
    try { return readFileSync(url, 'utf8') !== text; } catch { return true; }
  });
  if (stale.length) {
    console.error(stale.map(([u]) => u.pathname.split('/').slice(-2).join('/')).join(', ') +
      ': out of date or edited by hand - run npm run scheme.');
    process.exit(1);
  }
  console.log('Generated files up to date (' + summary + ').');
} else {
  for (const [url, text] of targets) writeFileSync(url, text);
  console.log('scss/_scheme.scss and scss/_palettes.scss written (' + summary + ').');
}
