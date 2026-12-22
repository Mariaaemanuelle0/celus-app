// Gera a logo do JOURNAL B. (o "b" minúsculo em favos de colmeia, nas cores do Brasil)
// e os ícones do app a partir dela. Rodar com: node scripts/gerar-logo.cjs
// Usa o Playwright que já está no projeto para transformar o SVG em PNG.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PUB = path.join(__dirname, '..', 'public');
const RF = 17, LARG = Math.sqrt(3) * RF, ALT = 1.5 * RF;
// mesma forma e mesmas cores da abertura (src/pages/Entrar.tsx)
const LETRA_B = [[1, -1], [0, 0], [1, 1], [0, 2], [1, 3], [3, 3], [5, 3], [0, 4], [6, 4], [1, 5], [5, 5], [0, 6], [2, 6], [4, 6]];
const MISTURA = ['#009C3B', '#FFDF00', '#002776', '#FFDF00', '#009C3B', '#FFFFFF', '#FFDF00', '#002776', '#009C3B', '#FFDF00', '#FFDF00', '#002776', '#009C3B', '#FFDF00'];
const MEL = '#E2701F', PAPEL = '#F4F1EA';

const hex = (r) => Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 90);
  return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

function favos() {
  const mx = 3, my = 2.5; // centro da forma em meias colunas e linhas
  return LETRA_B.map(([m, l], i) => {
    const x = ((m - mx) * LARG) / 2, y = (l - my) * ALT;
    return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">`
      + `<polygon points="${hex(RF - 5.4)}" fill="${MISTURA[i]}"/>`
      + `<polygon points="${hex(RF - 0.8)}" fill="none" stroke="${MEL}" stroke-width="2.4" stroke-linejoin="round"/>`
      + `<polygon points="${hex(RF - 3.4)}" fill="none" stroke="${MEL}" stroke-width="1.2" stroke-linejoin="round"/>`
      + '</g>';
  }).join('');
}

// a logo sozinha, com fundo transparente
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -110 128 220">${favos()}</svg>`;
// o ícone do app: papel do jornal com o b no meio (dentro da área segura dos ícones adaptáveis)
const icone = (escala) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-160 -160 320 320">`
  + `<rect x="-160" y="-160" width="320" height="320" fill="${PAPEL}"/>`
  + `<g transform="scale(${escala})">${favos()}</g></svg>`;

(async () => {
  fs.writeFileSync(path.join(PUB, 'logo-b.svg'), logo);
  const b = await chromium.launch();
  const p = await b.newPage();
  const foto = async (svg, w, h, arquivo, transparente = false) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${w}" height="${h}" `)}</body></html>`);
    await p.screenshot({ path: path.join(PUB, arquivo), omitBackground: transparente });
    console.log('ok', arquivo);
  };
  await foto(logo, 256, 440, 'logo-b.png', true);
  await foto(icone(1.0), 512, 512, 'icon-512.png');
  await foto(icone(1.0), 192, 192, 'icon-192.png');
  await foto(icone(1.0), 180, 180, 'apple-touch-icon.png');
  await foto(icone(1.25), 64, 64, 'favicon.png');

  // prévia do link (Instagram, WhatsApp e outros): 1200 x 630, papel, o b e o nome
  const fonte = (arq) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, '..', 'node_modules', '@fontsource', arq)).toString('base64');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><head><style>
    @font-face { font-family: F; font-weight: 900; src: url(${fonte('fraunces/files/fraunces-latin-900-normal.woff2')}); }
    @font-face { font-family: F; font-weight: 400; font-style: italic; src: url(${fonte('fraunces/files/fraunces-latin-400-italic.woff2')}); }
    @font-face { font-family: M; font-weight: 500; src: url(${fonte('ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')}); }
    body { margin: 0; width: 1200px; height: 630px; background: ${PAPEL}; display: flex; align-items: center; gap: 60px; padding: 0 80px; box-sizing: border-box; color: #0B0B0B; }
    .b { width: 270px; height: 470px; flex: none; }
    .rot { font: 500 24px M; letter-spacing: .14em; color: #6B675F; }
    .nome { font: 900 106px/1 F; letter-spacing: -.02em; margin: 18px 0 14px; white-space: nowrap; }
    .nome i { color: #E63B2E; font-style: normal; }
    .fio { border-top: 3px solid #0B0B0B; border-bottom: 3px solid #0B0B0B; height: 5px; margin: 0 0 22px; }
    .slogan { font: italic 400 40px F; color: #2B2925; }
  </style></head><body>
    <div class="b">${logo.replace('<svg ', '<svg width="270" height="470" ')}</div>
    <div><div class="rot">O JORNAL VIVO DA SUA CIDADE</div><div class="nome">JOURNAL B<i>.</i></div><div class="fio"></div><div class="slogan">O mundo por outra perspectiva.</div></div>
  </body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(PUB, 'og-journal-b.png') });
  console.log('ok', 'og-journal-b.png');
  await b.close();
})();
