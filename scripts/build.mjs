// Builds README.md, index.html (the landing page), sitemap.xml and llms.txt from app.json and media.json.
// Usage: node scripts/build.mjs [--check]   (--check fails if a generated file is out of date)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const check = process.argv.includes('--check');
const app = JSON.parse(readFileSync('app.json', 'utf8'));
const media = JSON.parse(readFileSync('media.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const owner = 'asimcreative';
const repoUrl = `https://github.com/${owner}/${app.name}`;
const site = `https://${owner}.github.io/${app.name}/`;
const accent = app.accent || '#0c6b4e';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const stale = [];
function write(file, text) {
  const old = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (old === text) return;
  if (check) stale.push(file); else writeFileSync(file, text);
}
const shots = media.shots.filter((s) => s.caption);
const general = [
  { q: `Is ${app.title} free?`, a: `Yes. It is open source under the MIT license. You can use it, change it and use it for clients.` },
  { q: 'Where is the data stored?', a: 'In your own browser (localStorage). Nothing is sent to a server, so the demo works offline, but data on one device is not shared with another device.' },
  { q: 'Can I use it for a real business?', a: 'Use it to try the idea, show a client or start your own version. A real business usually needs a database, staff accounts and backups, which this demo leaves out on purpose.' },
  { q: 'Can I get a custom version?', a: `Yes. [Aymeetech](https://aymeetech.com) builds custom versions with a real database, staff accounts, online payments and your branding.` },
];
const faq = [...app.faq, ...general];
const mdLinks = (s) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

// ---------- README ----------
const readme = `# ${app.title}: free, open-source ${app.headline}

[![Live demo](https://img.shields.io/badge/live%20demo-open-${accent.slice(1)}?style=flat-square)](${site}) [![CI](${repoUrl}/actions/workflows/ci.yml/badge.svg)](${repoUrl}/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

${app.intro}

[![Watch the demo video](docs/poster.png)](${site}docs/demo.mp4)

**[Watch the demo video](${site}docs/demo.mp4)** · **[Open the live demo](${site})** · No sign-up, no install. Sample data loads on first visit.

## Try the live demo

| Screen | What it shows | Open |
|---|---|---|
${app.screens.map((s) => `| ${s.name} | ${s.text} | [Open](${site}${s.path}) |`).join('\n')}

Tip: ${app.tip}

## Screenshots

${shots.map((s) => `**${s.caption}**\n\n![${s.caption}](docs/screenshots/${s.file})`).join('\n\n')}

## Features

${app.features.map((f) => `- **${f.title}:** ${f.text}`).join('\n')}

## How it works

${app.howItWorks.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Who it is for

${app.audience}

## Run it on your own computer

It is plain HTML, CSS and JavaScript with no build step and no server code.

1. Download or clone this repository: \`git clone ${repoUrl}.git\`
2. In the folder, start any static file server, for example \`python -m http.server 8000\`
3. Open \`http://localhost:8000/\` in your browser.

To change the sample data, menu or settings, edit ${app.customize}

## What this demo leaves out

${app.limits}

## Need a custom version?

[Aymeetech](https://aymeetech.com) builds this kind of system for real businesses, with a real database, staff accounts, online payments, your own branding and support.

## FAQ

${faq.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

${app.credits?.length ? `## Credits\n\n${app.credits.map((c) => `- [${c.name}](${c.url}), ${c.license} license, bundled in \`${c.path}\``).join('\n')}\n\n` : ''}## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Run \`npm test\` before you open a pull request.

## License

MIT. Made by [Muhammad Asim Saleem](https://www.asimsaleem.dev). More free projects: [${owner}.github.io](https://${owner}.github.io/).
`;
write('README.md', readme);

// ---------- landing page ----------
const icon = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='${encodeURIComponent(accent)}'/%3E%3Cpath d='M9 17l5 5 9-12' stroke='white' stroke-width='3.5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E`;
const ld = [
  { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: app.title, description: app.description, url: site, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true, license: 'https://opensource.org/licenses/MIT', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@type': 'Person', name: 'Muhammad Asim Saleem', url: 'https://www.asimsaleem.dev' }, codeRepository: repoUrl, image: `${site}docs/social.png`, screenshot: shots.map((s) => `${site}docs/screenshots/${s.file}`) },
  { '@context': 'https://schema.org', '@type': 'VideoObject', name: `${app.title} demo`, description: app.description, thumbnailUrl: `${site}docs/poster.png`, contentUrl: `${site}docs/demo.mp4`, uploadDate: app.videoDate },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') } })) },
];
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(app.title)}: free, open-source ${esc(app.headline)}</title>
<meta name="description" content="${esc(app.intro.split('. ')[0].replace(/\.$/, ''))}.">
<link rel="canonical" href="${site}">
<link rel="icon" href="${icon}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(app.title)}: free, open-source demo">
<meta property="og:description" content="${esc(app.description)}">
<meta property="og:url" content="${site}">
<meta property="og:image" content="${site}docs/social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(app.title)} share card">
<meta property="og:video" content="${site}docs/demo.mp4">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="landing.css">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n')}
</head>
<body>
<header class="hero"><div class="wrap">
<p class="kicker">Free open-source demo</p>
<h1>${esc(app.title)}</h1>
<p class="lead">${inline(app.intro)}</p>
<p class="actions">${app.screens.map((s, i) => `<a class="btn${i ? ' ghost' : ''}" href="${s.path}">${esc(s.name)}</a>`).join(' ')}</p>
<p class="small">No sign-up. Sample data loads on first visit and stays in your browser.</p>
</div></header>
<main class="wrap">
<section class="video"><video controls muted playsinline preload="metadata" poster="docs/poster.png" src="docs/demo.mp4"></video></section>
<section><h2>Screens</h2><div class="screens">
${app.screens.map((s) => `<a class="screen" href="${s.path}"><img src="docs/screenshots/${s.shot}" alt="${esc(s.name)}" loading="lazy"><b>${esc(s.name)}</b><span>${inline(s.text)}</span></a>`).join('\n')}
</div><p class="small">Tip: ${inline(app.tip)}</p></section>
<section><h2>Features</h2><ul class="features">${app.features.map((f) => `<li><b>${esc(f.title)}</b><span>${inline(f.text)}</span></li>`).join('')}</ul></section>
<section><h2>How it works</h2><ol>${app.howItWorks.map((s) => `<li>${inline(s)}</li>`).join('')}</ol></section>
<section><h2>Who it is for</h2><p>${inline(app.audience)}</p></section>
<section><h2>More screenshots</h2><div class="gallery">${shots.map((s) => `<figure><img src="docs/screenshots/${s.file}" alt="${esc(s.caption)}" loading="lazy"><figcaption>${esc(s.caption)}</figcaption></figure>`).join('')}</div></section>
<section><h2>What this demo leaves out</h2><p>${inline(app.limits)}</p><p><b>Need a custom version?</b> <a href="https://aymeetech.com">Aymeetech</a> builds this kind of system for real businesses, with a real database, staff accounts, online payments and your branding.</p></section>
<section class="faq"><h2>FAQ</h2>${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${mdLinks(inline(f.a))}</p></details>`).join('')}</section>
<section><h2>Get the code</h2><p>MIT licensed. <a href="${repoUrl}">Source code on GitHub</a>. Plain HTML, CSS and JavaScript, no build step.</p></section>
</main>
<footer class="wrap">MIT license. Made by <a href="https://www.asimsaleem.dev">Muhammad Asim Saleem</a>, Founder of <a href="https://aymeetech.com">Aymeetech</a>. More: <a href="https://${owner}.github.io/">all free projects</a>.</footer>
</body>
</html>
`;
write('index.html', html);
write('landing.css', `:root{--accent:${accent};--ink:#17202a;--muted:#5b6672;--line:#e3e7eb;--bg:#f6f8f9}
*{box-sizing:border-box}
body{margin:0;font:17px/1.6 "Segoe UI",system-ui,-apple-system,sans-serif;color:var(--ink);background:var(--bg)}
a{color:var(--accent)}
.wrap{width:100%;padding:0 clamp(16px,4vw,56px)}
header.hero{background:var(--accent);color:#fff;padding:48px 0 40px}
header.hero a{color:#fff}
.kicker{text-transform:uppercase;letter-spacing:.12em;font-weight:700;font-size:13px;opacity:.85;margin:0}
h1{font-size:clamp(32px,5vw,52px);line-height:1.1;margin:10px 0 16px}
.lead{font-size:19px}
.actions{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-block;padding:11px 18px;border-radius:8px;background:#fff;color:var(--accent)!important;font-weight:600;text-decoration:none}
.btn.ghost{background:transparent;border:2px solid #fff;color:#fff!important}
.small{font-size:14px;opacity:.85}
main section{padding:28px 0;border-bottom:1px solid var(--line)}
h2{font-size:26px;margin:0 0 16px}
.video video{width:100%;max-height:80vh;background:#111;border-radius:12px;display:block}
.screens{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.screen{display:flex;flex-direction:column;gap:6px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px;text-decoration:none;color:var(--ink)}
.screen img{width:100%;height:220px;object-fit:cover;object-position:top;border-radius:8px;border:1px solid var(--line)}
.screen span{color:var(--muted);font-size:15px}
.features{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.features li{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px;display:flex;flex-direction:column}
.features span{color:var(--muted);font-size:15px}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.gallery figure{margin:0;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px}
.gallery img{width:100%;border-radius:6px}
.gallery figcaption{font-size:14px;color:var(--muted);margin-top:6px}
details{background:#fff;border:1px solid var(--line);border-radius:8px;padding:12px 16px;margin:8px 0}
summary{font-weight:600;cursor:pointer}
code{background:#eef1f3;padding:1px 5px;border-radius:4px;font-size:.92em}
footer{padding:32px 0;color:var(--muted)}
`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${site}</loc></url>
<url><loc>${site}${app.screens[0].path.split('#')[0]}</loc></url>
</urlset>
`);
write('llms.txt', `# ${app.title}

> ${app.intro}

- [Live demo](${site})
${app.screens.map((s) => `- [${s.name}](${site}${s.path}): ${s.text}`).join('\n')}
- [Demo video](${site}docs/demo.mp4)
- [Source code](${repoUrl})

## Features

${app.features.map((f) => `- ${f.title}: ${f.text}`).join('\n')}

## Limits

${app.limits}
`);
if (pkg.description !== app.description) {
  if (check) stale.push('package.json description'); else { pkg.description = app.description; writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n'); }
}
if (check && stale.length) { console.error('Out of date, run npm run build: ' + stale.join(', ')); process.exit(1); }
console.log(check ? 'everything up to date' : 'built README.md, index.html, landing.css, sitemap.xml, llms.txt');
