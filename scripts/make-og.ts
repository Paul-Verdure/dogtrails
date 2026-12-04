/**
 * Social preview image (Open Graph / Twitter card) -> static/og.png, 1200×630.
 *
 * The engraved night world map (static/maps/world-night.svg) with one star per breed origin,
 * coloured by family, and the site name. Colours are read from the night block of
 * src/lib/styles/tokens.css; stars are placed with the shared projection of src/lib/map/projections.ts,
 * so the image matches the site. Rendered by a local headless Chrome (set CHROME to its path if it is
 * not in the default macOS location). The output is committed like the base maps.
 *
 * usage: node scripts/make-og.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { breedsFileSchema } from '../src/lib/data/schemas/breeds.ts';
import { MAPS } from '../src/lib/map/projections.ts';

const OUT = 'static/og.png';
const W = 1200;
const H = 630;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// night tokens: the first block of tokens.css (`:root, [data-theme="night"]`)
const css = readFileSync('src/lib/styles/tokens.css', 'utf8');
const night = css.slice(css.indexOf('{'), css.indexOf('}'));
const token = (name: string) => {
	const m = new RegExp(`--dt-${name}:\\s*([^;]+);`).exec(night);
	if (!m) throw new Error(`tokens.css: --dt-${name} not found in the night block`);
	return m[1].trim();
};

const breeds = breedsFileSchema.parse(JSON.parse(readFileSync('src/lib/data/breeds.json', 'utf8'))).breeds;
const world = MAPS.world;
const project = world.make();
const STAR = 'M0,-10L2.2,-2.2L10,0L2.2,2.2L0,10L-2.2,2.2L-10,0L-2.2,-2.2Z'; // docs/DESIGN.md §3
const stars = breeds
	.flatMap((b) => {
		const p = b.origin ? project(b.origin.coords.lonLat) : null;
		return p ? [`<path d="${STAR}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(0.9)" fill="${token(`fam-${b.family.id}`)}"/>`] : [];
	})
	.join('');

// the map fills the height; its viewBox is 1000×500
const scale = H / world.H;
const mapX = W - world.W * scale + 40;
const map = readFileSync('static/maps/world-night.svg', 'utf8').replace(/<\?xml[^>]*>/, '');
const font = (p: string) => pathToFileURL(resolve('node_modules', p)).href;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Instrument Serif'; src: url('${font('@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2')}'); }
@font-face { font-family: 'DM Sans'; src: url('${font('@fontsource-variable/dm-sans/files/dm-sans-latin-opsz-normal.woff2')}'); font-weight: 100 1000; }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${token('bg')}; }
.map { position: absolute; left: ${mapX}px; top: 0; width: ${world.W * scale}px; height: ${H}px; }
.map svg { width: 100%; height: 100%; display: block; }
.stars { position: absolute; left: ${mapX}px; top: 0; width: ${world.W * scale}px; height: ${H}px; filter: drop-shadow(0 0 3px rgba(255, 240, 210, .35)); }
.veil { position: absolute; inset: 0; background: linear-gradient(90deg, ${token('bg')} 0, ${token('bg')} 30%, transparent 52%); }
.text { position: absolute; left: 72px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; width: 560px; }
.eyebrow { font: 600 20px 'DM Sans'; letter-spacing: .18em; text-transform: uppercase; color: ${token('accent-text')}; }
h1 { margin: 12px 0 0; font: 400 128px/0.95 'Instrument Serif'; color: ${token('ink')}; }
p { margin: 24px 0 0; font: 400 30px/1.35 'DM Sans'; color: ${token('ink-2')}; }
.count { margin-top: 28px; font: 500 22px 'DM Sans'; color: ${token('ink-3')}; }
</style></head><body>
<div class="map">${map}</div>
<svg class="stars" viewBox="0 0 ${world.W} ${world.H}">${stars}</svg>
<div class="veil"></div>
<div class="text">
<div class="eyebrow">An atlas of dog breeds</div>
<h1>Dogtrails</h1>
<p>Where dog breeds come from: a genetic tree, a map of origins and a timeline.</p>
<div class="count">${breeds.length} breeds · every fact with its source</div>
</div>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'dogtrails-og-'));
try {
	const page = join(dir, 'og.html');
	writeFileSync(page, html);
	execFileSync(CHROME, [
		'--headless=new',
		'--disable-gpu',
		'--hide-scrollbars',
		'--allow-file-access-from-files',
		'--force-device-scale-factor=1',
		`--window-size=${W},${H}`,
		'--virtual-time-budget=3000',
		`--screenshot=${resolve(OUT)}`,
		pathToFileURL(page).href
	], { stdio: 'ignore' });
} finally {
	rmSync(dir, { recursive: true, force: true });
}
console.log(`${OUT}: ${W}×${H}, ${breeds.filter((b) => b.origin).length} origin stars`);
