// Writes the released version into the README line that shows it.
// Usage: node scripts/readme-version.mjs <version> <README>
import { readFileSync, writeFileSync } from 'node:fs';

const [version, file] = process.argv.slice(2);
const marker = /<!-- version -->.*?<!-- \/version -->/;
const readme = readFileSync(file, 'utf8');
if (!marker.test(readme)) throw new Error(`${file} lost its <!-- version --> marker`);
writeFileSync(file, readme.replace(marker, `<!-- version -->**${version}**<!-- /version -->`));
