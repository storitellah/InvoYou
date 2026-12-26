// Joins src/ into the single index.html that gets served. Run: node build.mjs
import { readFileSync as r, writeFileSync, readdirSync } from 'node:fs';
const js = ['data.js', 'rules.js', 'engine.js', 'app.js'].map(f => r('src/' + f, 'utf8')).join('\n');
const icon = k => new RegExp(`\\b${k}: ic\\('([^']+)'\\)`).exec(js)[1];
const fonts = 'const FONT_DATA = {' + readdirSync('src/fonts').filter(f => f.endsWith('.ttf')).sort().map(f => `"${f.slice(0, -4)}":"${r('src/fonts/' + f).toString('base64')}"`).join(',\n') + '};';
let h = r('src/index.html', 'utf8').replace('/*CSS*/', () => r('src/app.css', 'utf8')).replace('/*FONTS*/', () => fonts).replace('/*JS*/', () => js);
h = h.replace(/<!--i:(\w+)-->/g, (_, k) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon(k)}</svg>`);
writeFileSync('index.html', h); console.log('index.html', Math.round(h.length / 1024) + ' KB');
