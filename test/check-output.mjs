// Checks the compiled test stylesheets.
//
//   node test/check-output.mjs [file.css ...]   (defaults to the npm test outputs)
//
// 1. No empty value: the trace a missing palette tone leaves. Sass writes
//    map.get(...) = null as nothing, so `light-dark(, #4f4533)` compiles and is
//    invalid in the browser.
// 2. Every colour role Material defines is emitted as light-dark(): a role the
//    scheme forgot would silently keep the colour mat.theme() generated.
// 3. Every font file a url() names exists in the package.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = process.argv.length > 2 ? process.argv.slice(2) : ['test/.out.css', 'test/.out-dark.css'];
const errors = [];

const EMPTY = [/light-dark\(\s*,/, /light-dark\([^()]*,\s*\)/, /--[\w-]+:\s*;/];

const material = readFileSync(resolve(root, 'node_modules/@angular/material/core/tokens/m3/_md-sys-color.scss'), 'utf8');
const roles = [...material.slice(material.indexOf('md-sys-color-values-light')).matchAll(/^\s{4}([a-z-]+): map\.get/gm)].map((m) => m[1]);

for (const file of files) {
  const css = readFileSync(resolve(root, file), 'utf8');

  css.split('\n').forEach((text, index) => {
    if (EMPTY.some((pattern) => pattern.test(text))) errors.push(file + ':' + (index + 1) + '  empty value: ' + text.trim());
  });

  for (const role of roles) {
    if (!new RegExp('--mat-sys-' + role + ': light-dark\\(#[0-9a-f]{6}, #[0-9a-f]{6}\\);').test(css)) {
      errors.push(file + ': --mat-sys-' + role + ' is not emitted as light-dark(<light>, <dark>)');
    }
  }

  for (const role of ['success', 'on-success', 'success-container', 'on-success-container', 'warning', 'on-warning', 'warning-container', 'on-warning-container']) {
    if (!new RegExp('--theme-' + role + ': light-dark\\(#[0-9a-f]{6}, #[0-9a-f]{6}\\);').test(css)) {
      errors.push(file + ': --theme-' + role + ' is not emitted as light-dark(<light>, <dark>)');
    }
  }

  // url()s are written relative to scss/_fonts.scss, where Angular resolves them.
  for (const [, url] of css.matchAll(/url\("(\.\.\/assets\/[^"]+)"\)/g)) {
    if (!existsSync(resolve(root, 'scss', url))) errors.push(file + ': ' + url + ' does not exist');
  }
}

// test/compile-dark.scss embeds only roboto and jetbrains-mono.
const partial = readFileSync(resolve(root, 'test/.out-dark.css'), 'utf8');
for (const [name, expected] of [['roboto-variable', true], ['jetbrains-mono-variable', true], ['bricolage-grotesque-variable', false], ['material-symbols-outlined', false]]) {
  if (partial.includes(name + '.woff2') !== expected) errors.push('test/.out-dark.css: ' + name + '.woff2 should ' + (expected ? '' : 'not ') + 'be embedded');
}

if (errors.length) {
  for (const e of errors) console.error(e);
  console.error('\n' + errors.length + ' problem(s).');
  process.exit(1);
}
console.log('OK: ' + files.join(', ') + ' (' + roles.length + ' roles, no empty value, font files present).');
