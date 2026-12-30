// Checks an app demo repo: app.json and media.json, the demo files, the media files and the rules.
// Usage: node scripts/validate.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const problems = [];
const bad = (m) => problems.push(m);
const read = (f) => readFileSync(f, 'utf8');
const app = JSON.parse(read('app.json'));
const media = JSON.parse(read('media.json'));

// app.json
for (const k of ['name', 'title', 'headline', 'description', 'intro', 'audience', 'accent', 'topics', 'screens', 'features', 'howItWorks', 'faq', 'tip', 'customize', 'limits', 'videoDate']) if (app[k] === undefined) bad(`app.json: missing ${k}`);
if (app.description && app.description.length > 70) bad(`app.json: description is ${app.description.length} characters, at most 70`);
if (app.headline && app.headline.length > 90) bad(`app.json: headline is ${app.headline.length} characters, at most 90`);
if (!/^#[0-9a-f]{6}$/i.test(app.accent || '')) bad('app.json: accent must be a hex color like #1a5c4b');
if (!Array.isArray(app.topics) || app.topics.length < 10 || app.topics.length > 20) bad('app.json: topics needs 10 to 20 entries');
for (const t of app.topics || []) if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(t)) bad(`app.json: bad topic ${t}`);
if (!Array.isArray(app.screens) || app.screens.length < 2 || app.screens.length > 6) bad('app.json: screens needs 2 to 6 entries');
for (const s of app.screens || []) {
  if (!s.name || !s.path || !s.text || !s.shot) bad(`app.json: screen needs name, path, text and shot: ${JSON.stringify(s)}`);
  if (s.path && !existsSync(s.path.split('#')[0].split('?')[0] || 'index.html') && !existsSync(join(s.path.split('#')[0].split('?')[0], 'index.html'))) bad(`app.json: screen path not found: ${s.path}`);
  if (s.shot && !existsSync(join('docs/screenshots', s.shot))) bad(`app.json: screenshot not found: docs/screenshots/${s.shot}`);
}
if (!Array.isArray(app.features) || app.features.length < 4 || app.features.length > 12) bad('app.json: features needs 4 to 12 entries');
if (!Array.isArray(app.howItWorks) || app.howItWorks.length < 3 || app.howItWorks.length > 7) bad('app.json: howItWorks needs 3 to 7 steps');
if (!Array.isArray(app.faq) || app.faq.length < 3 || app.faq.length > 6) bad('app.json: faq needs 3 to 6 entries');
for (const f of app.faq || []) if (!f.q?.endsWith('?') || !f.a) bad(`app.json: faq entry needs q ending with ? and a: ${f.q}`);

// media.json
if (!Array.isArray(media.shots) || media.shots.length < 4 || media.shots.length > 12) bad('media.json: shots needs 4 to 12 entries');
for (const s of media.shots || []) if (!existsSync(join('docs/screenshots', s.file))) bad(`media.json: screenshot missing, run the media tool: ${s.file}`);
const scenes = media.video?.scenes || [];
if (scenes.length < 4 || scenes.length > 14) bad('media.json: video.scenes needs 4 to 14 scenes');
for (const f of ['docs/demo.mp4', 'docs/poster.png', 'docs/social.png']) if (!existsSync(f)) bad(`missing ${f}, run the media tool`);
if (existsSync('docs/demo.mp4') && statSync('docs/demo.mp4').size > 15 * 1048576) bad('docs/demo.mp4 is over 15 MB');
if (!existsSync('demo/index.html')) bad('missing demo/index.html');

// files to scan
const skip = new Set(['node_modules', '.git', 'docs']);
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { if (skip.has(n)) continue; const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p.replace(/\\/g, '/')); } })('.');
const text = files.filter((f) => ['.html', '.js', '.mjs', '.css', '.json', '.md', '.txt', '.xml', '.svg', '.webmanifest'].includes(extname(f)));
const self = 'scripts/validate.mjs';
const demoFiles = text.filter((f) => f.startsWith('demo/') && !f.startsWith('demo/vendor/'));

const AI = new RegExp('\\b(' + Buffer.from('Y2xhdWRlfGFudGhyb3BpY3xjaGF0Z3B0fG9wZW5haXxncHQtNHxncHQtNXxjb3BpbG90fGdlbWluaXxjdXJzb3IgYWk=', 'base64').toString() + ')\\b', 'i');
const PRIVATE = /(AppData|C:\\Users|\/c\/Users|scratchpad|laragon)/i;
const LOGIN = /type\s*=\s*["']?password|\b(password|passcode|passwords|otp|one[- ]time (?:pass)?code|cvv|cvc|card number|credit card|debit card|log ?in|sign ?in|signin|sign up|signup)\b/i;
const EXTERNAL = /<script[^>]+src\s*=\s*["']https?:|<link[^>]+href\s*=\s*["']https?:[^"']*\.css|@import\s+url\(\s*["']?https?:|fetch\(\s*["'`]https?:|<iframe[^>]+src\s*=\s*["']https?:/i;
for (const f of text) {
  if (f === self) continue;
  const s = read(f);
  if (AI.test(s)) bad(`${f}: names an AI product (${s.match(AI)[0]})`);
  if (PRIVATE.test(s)) bad(`${f}: contains a local path or machine detail`);
  if (s.includes('\u2014')) bad(`${f}: contains an em dash`);
}
for (const f of demoFiles) {
  const s = read(f);
  const m = s.match(LOGIN);
  if (m) bad(`${f}: no logins, passwords, codes or card fields in a public demo (found "${m[0]}")`);
  if (EXTERNAL.test(s)) bad(`${f}: loads code or styles from another site; keep the demo self-contained`);
  if (f.endsWith('.html')) {
    const inlineJs = [...s.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi)].filter((x) => x[1].trim());
    if (inlineJs.length) bad(`${f}: put JavaScript in .js files, not inline <script> blocks`);
    if (/\son[a-z]+\s*=\s*["']/i.test(s)) bad(`${f}: no inline event handlers (onclick=...); use addEventListener in a .js file`);
  }
}
for (const f of text.filter((f) => /\.(m?js)$/.test(f))) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) bad(`${f}: JavaScript syntax error: ${(r.stderr || '').split('\n').find((l) => /Error/.test(l)) || 'see node --check'}`);
}
for (const f of files) if (/^(rest\.json|LIST\.tsv|BRIEF\.md)$/.test(f)) bad(`${f}: template file left in the repo`);
const total = files.concat(existsSync('docs') ? readdirSync('docs', { recursive: true }).map((n) => 'docs/' + n) : []).reduce((n, f) => n + (existsSync(f) && statSync(f).isFile() ? statSync(f).size : 0), 0);
if (total > 30 * 1048576) bad(`repo files total ${(total / 1048576).toFixed(1)} MB, keep it under 30 MB`);

for (const p of problems) console.log('- ' + p);
console.log(`${app.screens?.length ?? 0} screens, ${media.shots?.length ?? 0} screenshots, ${scenes.length} video scenes, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
