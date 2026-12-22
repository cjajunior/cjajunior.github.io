// Monta a pasta publicada (site/) a partir de fonte/.
import { build } from 'esbuild';
import fs from 'fs';
import crypto from 'crypto';
const F = 'fonte/', S = process.argv[2] || 'site/';
fs.mkdirSync(S + 'letras', { recursive: true });
const letra = (de, para) => fs.copyFileSync(`node_modules/@fontsource/${de}`, `${S}letras/${para}`);
letra('shrikhand/files/shrikhand-latin-400-normal.woff2', 'shrikhand.woff2');
for (const p of [500, 700, 900]) letra(`gabarito/files/gabarito-latin-${p}-normal.woff2`, `gabarito-${p}.woff2`);
const r = await build({ entryPoints: [F + 'principal.js'], bundle: true, minify: true, format: 'esm', target: ['es2020', 'safari15'], outfile: S + 'jogo.js', alias: { 'three/addons': './node_modules/three/examples/jsm' }, legalComments: 'none', metafile: true, logLevel: 'warning', banner: { js: '/* Na Berlinda. Usa three.js, Preact, htm e realtime-js (licença MIT; htm: Apache 2.0). Código em /quiz/codigo. */' } });
const css = await build({ entryPoints: [F + 'estilo.css'], bundle: true, minify: true, outfile: S + 'estilo.css', external: ['*.woff2'], target: ['es2020', 'safari15'], logLevel: 'warning' });
const v = crypto.createHash('sha1').update(fs.readFileSync(S + 'jogo.js')).update(fs.readFileSync(S + 'estilo.css')).digest('hex').slice(0, 8);
fs.writeFileSync(S + 'index.html', fs.readFileSync(F + 'index.html', 'utf8').replaceAll('__V__', v));
fs.copyFileSync(F + 'manifest.webmanifest', S + 'manifest.webmanifest');
console.log(v, 'jogo.js', (fs.statSync(S + 'jogo.js').size / 1024).toFixed(0) + ' KB');
