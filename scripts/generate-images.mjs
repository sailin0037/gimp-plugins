import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'images/plugins');
const plugins = JSON.parse(fs.readFileSync(path.join(root, 'data/plugins.json'), 'utf8'));

fs.mkdirSync(outDir, { recursive: true });

const W = 640;
const H = 360;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PAL = {
  fx:        { a: '#4d8dff', b: '#1f293d', c: '#293750', glow: '#4d8dff' },
  retouch:   { a: '#5cc8a1', b: '#1c2b29', c: '#253937', glow: '#4cc38a' },
  batch:     { a: '#7c9eff', b: '#1d2438', c: '#26304b', glow: '#6b8fff' },
  raw:       { a: '#f0a458', b: '#2b241d', c: '#392f25', glow: '#e69b4f' },
  transform: { a: '#6cb6ff', b: '#1c2633', c: '#243244', glow: '#58a6ff' },
  ai:        { a: '#9e8cff', b: '#232036', c: '#2f2b48', glow: '#8b78ff' },
  export:    { a: '#4cc38a', b: '#1b2926', c: '#233631', glow: '#3fb67f' },
  script:    { a: '#73b3ff', b: '#1a2330', c: '#223042', glow: '#5ca3f5' },
  paint:     { a: '#e6b451', b: '#2a261d', c: '#363125', glow: '#d9a13d' },
  correct:   { a: '#67b8d6', b: '#1b262d', c: '#23333d', glow: '#54a9c9' },
  anim:      { a: '#e57c85', b: '#2c2023', c: '#3a292d', glow: '#e06771' },
  ui:        { a: '#8baef0', b: '#1d2330', c: '#273042', glow: '#6b96e8' }
};

const mountainScene = (x, y, w, h, id, tint = '#6c85a6', sun = '#e8c98e') => `
  <defs>
    <clipPath id="clip-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/></clipPath>
    <linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2c3a4f"/><stop offset="100%" stop-color="#1d2430"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#clip-${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sky-${id})"/>
    <circle cx="${x + w * 0.78}" cy="${y + h * 0.28}" r="${Math.min(w, h) * 0.11}" fill="${sun}" opacity="0.82"/>
    <path d="M${x} ${y + h * 0.72} L${x + w * 0.24} ${y + h * 0.42} L${x + w * 0.46} ${y + h * 0.64} L${x + w * 0.68} ${y + h * 0.36} L${x + w} ${y + h * 0.66} V${y + h} H${x}Z" fill="${tint}" opacity="0.55"/>
    <path d="M${x} ${y + h * 0.84} L${x + w * 0.34} ${y + h * 0.56} L${x + w * 0.58} ${y + h * 0.76} L${x + w * 0.82} ${y + h * 0.52} L${x + w} ${y + h * 0.72} V${y + h} H${x}Z" fill="#18202c" opacity="0.85"/>
  </g>
`;

const slider = (x, y, w, val, accent) => `
  <rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="#3a3f4a"/>
  <rect x="${x}" y="${y}" width="${Math.round(w * val)}" height="4" rx="2" fill="${accent}"/>
  <circle cx="${x + Math.round(w * val)}" cy="${y + 2}" r="5.5" fill="#f0f2f6"/>
`;

const winFrame = (x, y, w, h, title) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#181a1f" stroke="#363b45" stroke-width="1.5"/>
  <path d="M${x} ${y + 30} H${x + w}" stroke="#2b303a" stroke-width="1"/>
  <circle cx="${x + 16}" cy="${y + 15}" r="3.5" fill="#464d5b"/>
  <circle cx="${x + 28}" cy="${y + 15}" r="3.5" fill="#464d5b"/>
  <circle cx="${x + 40}" cy="${y + 15}" r="3.5" fill="#464d5b"/>
  <text x="${x + 56}" y="${y + 19}" fill="#a4aab8" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600">${esc(title)}</text>
`;

function artFor(p, pal) {
  const { id } = p;
  switch (id) {
    case 'gmic':
      return `
        ${winFrame(46, 36, 548, 256, "G'MIC-Qt — 600+ Filters")}
        <rect x="62" y="78" width="166" height="198" rx="6" fill="#20242c" stroke="#2f3542"/>
        ${['Black &amp; White', 'Film Emulation', 'Repair / Inpaint', 'Denoise', 'Sharpen', 'Stylize'].map((t, i) => `
          <rect x="70" y="${88 + i * 30}" width="150" height="24" rx="5" fill="${i === 1 ? pal.a : 'transparent'}" opacity="${i === 1 ? '0.24' : '1'}"/>
          <text x="80" y="${104 + i * 30}" fill="${i === 1 ? '#ffffff' : '#9aa2b1'}" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="${i === 1 ? '600' : '400'}">${t}</text>
        `).join('')}
        ${mountainScene(242, 78, 336, 198, id, '#5c84c4', '#f0cf8c')}
        <line x1="410" y1="78" x2="410" y2="276" stroke="${pal.a}" stroke-width="2"/>
        <rect x="424" y="244" width="140" height="22" rx="5" fill="#141820" opacity="0.88"/>
        <text x="434" y="259" fill="#dce6ff" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="600">Film: Portra 400</text>
      `;
    case 'gegl-effects':
      return `
        <defs>
          <filter id="gegl-sh" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#4d8dff" flood-opacity="0.55"/>
          </filter>
          <linearGradient id="gegl-tx" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#9ec3ff"/>
          </linearGradient>
        </defs>
        ${winFrame(46, 36, 548, 256, 'GEGL Effects — Non-Destructive Layer Styles')}
        <rect x="64" y="80" width="320" height="194" rx="8" fill="#12161d" stroke="#2c3340"/>
        <text x="224" y="190" text-anchor="middle" fill="url(#gegl-tx)" font-family="Inter,system-ui,sans-serif" font-size="60" font-weight="900" letter-spacing="-2" stroke="#2b5ec7" stroke-width="2" filter="url(#gegl-sh)">GEGL</text>
        <text x="224" y="220" text-anchor="middle" fill="#89a8e8" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="600" letter-spacing="3">LAYER EFFECTS</text>
        <rect x="402" y="80" width="174" height="194" rx="8" fill="#1e222b" stroke="#2f3542"/>
        ${['Bevel &amp; Emboss', 'Outer Glow', 'Stroke Outline', 'Drop Shadow'].map((t, i) => `
          <rect x="414" y="${96 + i * 42}" width="150" height="32" rx="6" fill="#262c38" stroke="${i === 1 ? pal.a : '#323947'}"/>
          <rect x="424" y="${106 + i * 42}" width="12" height="12" rx="3" fill="${pal.a}"/>
          <text x="444" y="${116 + i * 42}" fill="#e2e6ee" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="500">${t}</text>
        `).join('')}
      `;
    case 'resynthesizer':
      return `
        ${winFrame(46, 36, 548, 256, 'Resynthesizer — Heal Selection')}
        ${mountainScene(66, 80, 244, 194, id + 'a', '#648d7e', '#e7cf9a')}
        <ellipse cx="164" cy="204" rx="40" ry="24" fill="#151a1f" opacity="0.65"/>
        <ellipse cx="164" cy="204" rx="46" ry="30" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="6 5"/>
        <path d="M316 178 H342 M334 170 L342 178 L334 186" stroke="${pal.a}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${mountainScene(350, 80, 224, 194, id + 'b', '#648d7e', '#e7cf9a')}
        <rect x="350" y="80" width="224" height="194" rx="6" fill="none" stroke="${pal.a}" stroke-width="2"/>
        <rect x="478" y="246" width="84" height="20" rx="4" fill="#14181e" opacity="0.86"/>
        <text x="520" y="260" text-anchor="middle" fill="#a7f3d0" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="600">Healed</text>
      `;
    case 'bimp':
      return `
        ${winFrame(46, 36, 548, 256, 'BIMP — Batch Image Manipulation')}
        <rect x="64" y="80" width="234" height="194" rx="7" fill="#20242d" stroke="#2f3542"/>
        ${['IMG_0142.jpg', 'IMG_0143.jpg', 'IMG_0144.jpg', 'IMG_0145.jpg', 'IMG_0146.jpg'].map((f, i) => `
          <rect x="76" y="${94 + i * 33}" width="210" height="26" rx="5" fill="#272c37"/>
          <rect x="85" y="${101 + i * 33}" width="12" height="12" rx="3" fill="${pal.a}"/>
          <text x="106" y="${111 + i * 33}" fill="#d0d6e2" font-family="ui-monospace,monospace" font-size="10.5">${f}</text>
        `).join('')}
        <rect x="316" y="80" width="260" height="194" rx="7" fill="#20242d" stroke="#2f3542"/>
        ${['1. Resize → 1600 px', '2. Watermark — bottom right', '3. Convert → WebP q85', '4. Rename → gallery_{n}'].map((s, i) => `
          <text x="334" y="${112 + i * 30}" fill="#c6cedd" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="500">${s}</text>
        `).join('')}
        <rect x="334" y="224" width="224" height="34" rx="7" fill="${pal.a}"/>
        <text x="446" y="245" text-anchor="middle" fill="#101522" font-family="Inter,system-ui,sans-serif" font-size="12.5" font-weight="700">Apply queue</text>
      `;
    case 'darktable':
      return `
        ${winFrame(46, 36, 548, 256, 'darktable — 16-bit RAW Pipeline')}
        ${mountainScene(64, 80, 320, 194, id, '#b88c63', '#f5d293')}
        <rect x="400" y="80" width="176" height="194" rx="7" fill="#1f2228" stroke="#303540"/>
        <rect x="412" y="92" width="152" height="58" rx="5" fill="#14171c"/>
        <path d="M416 144 Q436 142 452 118 T490 128 T530 106 T560 144 Z" fill="${pal.a}" opacity="0.32"/>
        <path d="M416 144 Q436 142 452 118 T490 128 T530 106 T560 144" fill="none" stroke="${pal.a}" stroke-width="1.8"/>
        <text x="412" y="170" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10">Exposure  +0.45 EV</text>
        ${slider(412, 178, 152, 0.62, pal.a)}
        <text x="412" y="206" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10">Highlights  −36</text>
        ${slider(412, 214, 152, 0.34, pal.a)}
        <text x="412" y="242" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10">Color Balance</text>
        ${slider(412, 250, 152, 0.56, pal.a)}
      `;
    case 'openvino':
      return `
        ${winFrame(46, 36, 548, 256, 'OpenVINO AI — Local Super-Resolution & Inpaint')}
        <g opacity="0.72">${mountainScene(64, 80, 256, 194, id + 'l', '#5f558c', '#c8b8f0')}</g>
        <g stroke="#2a243d" stroke-width="1" opacity="0.55">
          ${Array.from({ length: 8 }, (_, i) => `<line x1="${64 + i * 32}" y1="80" x2="${64 + i * 32}" y2="274"/>`).join('')}
          ${Array.from({ length: 6 }, (_, i) => `<line x1="64" y1="${80 + i * 32}" x2="320" y2="${80 + i * 32}"/>`).join('')}
        </g>
        ${mountainScene(320, 80, 256, 194, id + 'r', '#8574db', '#e2d7ff')}
        <line x1="320" y1="80" x2="320" y2="274" stroke="${pal.a}" stroke-width="2.5"/>
        <circle cx="320" cy="177" r="14" fill="#181a24" stroke="${pal.a}" stroke-width="2"/>
        <text x="320" y="181" text-anchor="middle" fill="#e6e0ff" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="700">4×</text>
        <rect x="76" y="246" width="84" height="20" rx="4" fill="#141820" opacity="0.86"/>
        <text x="118" y="260" text-anchor="middle" fill="#c7d0de" font-family="Inter,system-ui,sans-serif" font-size="10">Input 512px</text>
        <rect x="478" y="246" width="86" height="20" rx="4" fill="#141820" opacity="0.86"/>
        <text x="521" y="260" text-anchor="middle" fill="#ded6ff" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="600">Local GPU/CPU</text>
      `;
    case 'photogimp':
      return `
        ${winFrame(46, 36, 548, 256, 'PhotoGIMP — Familiar Dark Workspace')}
        <rect x="60" y="80" width="38" height="194" rx="5" fill="#20242c"/>
        ${Array.from({ length: 7 }, (_, i) => `<rect x="69" y="${90 + i * 26}" width="20" height="18" rx="4" fill="${i === 2 ? pal.a : '#353c49'}"/>`).join('')}
        ${mountainScene(110, 80, 322, 194, id, '#6c8bd0', '#f0cf8c')}
        <rect x="444" y="80" width="134" height="194" rx="5" fill="#20242c"/>
        <text x="456" y="100" fill="#9ea7b8" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="700">LAYERS</text>
        ${['Highlights', 'Curves 1', 'Subject', 'Background'].map((t, i) => `
          <rect x="454" y="${112 + i * 36}" width="114" height="28" rx="4" fill="${i === 1 ? '#2e3c57' : '#272c36'}"/>
          <rect x="462" y="${119 + i * 36}" width="18" height="14" rx="2" fill="#53688c"/>
          <text x="488" y="${130 + i * 36}" fill="#dbe1ee" font-family="Inter,system-ui,sans-serif" font-size="10.5">${t}</text>
        `).join('')}
      `;
    case 'wavelet-decompose':
      return `
        ${winFrame(46, 36, 548, 256, 'Wavelet Decompose — Frequency Scales')}
        ${['Residual', 'Scale 3', 'Scale 2', 'Scale 1 — Detail'].map((l, i) => {
          const x = 90 + i * 62;
          const y = 118 - i * 11;
          return `<rect x="${x}" y="${y}" width="248" height="142" rx="7" fill="#1d222a" stroke="${i === 3 ? pal.a : '#3a4250'}" stroke-width="1.6"/>
            <g opacity="${0.35 + i * 0.2}">${mountainScene(x + 8, y + 8, 232, 108, id + i, '#4cc38a', '#dcefdc')}</g>
            <text x="${x + 12}" y="${y + 132}" fill="${i === 3 ? '#c6f6e0' : '#9ca5b5'}" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="600">${l}</text>`;
        }).join('')}
      `;
    case 'export-layers':
      return `
        ${winFrame(46, 36, 548, 256, 'Export Layers — Stack to Files')}
        <rect x="64" y="80" width="210" height="194" rx="7" fill="#20242d" stroke="#2f3542"/>
        ${['hero.png', 'card-hover.png', 'icon-set.png', 'badge.png'].map((t, i) => `
          <rect x="76" y="${96 + i * 42}" width="186" height="32" rx="5" fill="#282f3c"/>
          <rect x="86" y="${104 + i * 42}" width="24" height="16" rx="3" fill="${pal.a}" opacity="${0.5 + i * 0.12}"/>
          <text x="120" y="${116 + i * 42}" fill="#d6dce8" font-family="ui-monospace,monospace" font-size="11">${t}</text>
        `).join('')}
        <path d="M294 176 H344 M334 166 L344 176 L334 186" stroke="${pal.a}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="364" y="80" width="212" height="194" rx="7" fill="#20242d" stroke="#2f3542"/>
        <rect x="386" y="102" width="76" height="62" rx="6" fill="#2b3342" stroke="${pal.a}"/>
        <rect x="478" y="102" width="76" height="62" rx="6" fill="#2b3342" stroke="#3c4658"/>
        <rect x="386" y="178" width="76" height="62" rx="6" fill="#2b3342" stroke="#3c4658"/>
        <rect x="478" y="178" width="76" height="62" rx="6" fill="#2b3342" stroke="#3c4658"/>
        <text x="424" y="137" text-anchor="middle" fill="#a7f3d0" font-family="ui-monospace,monospace" font-size="10">PNG</text>
        <text x="516" y="137" text-anchor="middle" fill="#b4becf" font-family="ui-monospace,monospace" font-size="10">WebP</text>
        <text x="424" y="213" text-anchor="middle" fill="#b4becf" font-family="ui-monospace,monospace" font-size="10">JPEG</text>
        <text x="516" y="213" text-anchor="middle" fill="#b4becf" font-family="ui-monospace,monospace" font-size="10">TIFF</text>
      `;
    case 'ofnuts':
    case 'akkana':
      return `
        ${winFrame(46, 36, 548, 256, id === 'ofnuts' ? 'Ofnuts Tools — Path & Precision Utilities' : "Akkana's Scripts — Python 3 Workflow Helpers")}
        ${mountainScene(64, 80, 512, 194, id, '#5a8fd4', '#f0cf8c')}
        <line x1="150" y1="226" x2="310" y2="146" stroke="${pal.a}" stroke-width="3" stroke-linecap="round"/>
        <path d="M294 146 L310 146 L301 160" fill="none" stroke="${pal.a}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="130" y1="248" x2="460" y2="248" stroke="#eef2f9" stroke-width="1.6"/>
        <line x1="130" y1="240" x2="130" y2="256" stroke="#eef2f9" stroke-width="1.6"/>
        <line x1="460" y1="240" x2="460" y2="256" stroke="#eef2f9" stroke-width="1.6"/>
        <rect x="260" y="236" width="74" height="22" rx="4" fill="#141820" opacity="0.9"/>
        <text x="297" y="251" text-anchor="middle" fill="#dbe6ff" font-family="ui-monospace,monospace" font-size="10.5">${id === 'ofnuts' ? '330.0 px' : 'arrow.py'}</text>
      `;
    case 'lensfun':
      return `
        ${winFrame(46, 36, 548, 256, 'GIMP Lensfun — Optical Distortion Correction')}
        ${mountainScene(64, 80, 512, 194, id, '#56a4c2', '#e8d7a6')}
        <g fill="none" stroke="${pal.a}" stroke-width="1.5" opacity="0.88">
          ${Array.from({ length: 7 }, (_, i) => {
            const x = 128 + i * 64;
            const bend = (i - 3) * 10;
            return `<path d="M${x} 80 Q${x + bend} 177 ${x} 274"/>`;
          }).join('')}
          ${Array.from({ length: 4 }, (_, i) => {
            const y = 118 + i * 40;
            const bend = (i - 1.5) * 10;
            return `<path d="M64 ${y} Q320 ${y + bend} 576 ${y}"/>`;
          }).join('')}
        </g>
      `;
    case 'paint-studio':
    case 'deevad':
      return `
        ${winFrame(46, 36, 548, 256, id === 'deevad' ? 'Deevad Brush Kit — Sketch & Paint Tips' : 'GIMP Paint Studio — Natural Media')}
        <rect x="64" y="80" width="512" height="194" rx="7" fill="#e9e4d9"/>
        <path d="M108 214 Q230 100 368 184 T534 134" fill="none" stroke="#2d2924" stroke-width="20" stroke-linecap="round" opacity="0.88"/>
        <path d="M126 142 Q266 248 418 144 T540 218" fill="none" stroke="#7a6d58" stroke-width="11" stroke-linecap="round" opacity="0.72"/>
        <path d="M104 246 Q290 214 528 242" fill="none" stroke="#b59449" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
        <circle cx="122" cy="108" r="7" fill="#2d2924"/>
        <circle cx="148" cy="108" r="10" fill="#5e5447"/>
        <circle cx="180" cy="108" r="13" fill="#9a8248"/>
      `;
    case 'mathmap':
      return `
        ${winFrame(46, 36, 548, 256, 'MathMap — Expression Pixel Compiler')}
        <rect x="64" y="80" width="512" height="194" rx="7" fill="#151b26"/>
        ${Array.from({ length: 12 }, (_, i) => `<ellipse cx="320" cy="177" rx="${34 + i * 24}" ry="${16 + i * 10}" fill="none" stroke="${pal.a}" stroke-width="1.5" opacity="${0.85 - i * 0.055}" transform="rotate(${i * 11} 320 177)"/>`).join('')}
        <rect x="82" y="238" width="184" height="24" rx="5" fill="#12161e" opacity="0.9"/>
        <text x="94" y="254" fill="#bcd5ff" font-family="ui-monospace,monospace" font-size="11">f(x, y, r, a) = sin(r)</text>
      `;
    case 'save-for-web':
      return `
        ${winFrame(46, 36, 548, 256, 'Save for Web — Live Compression Preview')}
        ${mountainScene(64, 80, 256, 194, id + 'a', '#4aa881', '#e8d7a6')}
        <g opacity="0.68">${mountainScene(320, 80, 256, 194, id + 'b', '#4aa881', '#e8d7a6')}</g>
        <line x1="320" y1="80" x2="320" y2="274" stroke="${pal.a}" stroke-width="2"/>
        <rect x="78" y="94" width="110" height="22" rx="4" fill="#14181e" opacity="0.88"/>
        <text x="133" y="109" text-anchor="middle" fill="#e2e8f0" font-family="ui-monospace,monospace" font-size="10.5">Original</text>
        <rect x="448" y="94" width="112" height="22" rx="4" fill="#14181e" opacity="0.88"/>
        <text x="504" y="109" text-anchor="middle" fill="#a7f3d0" font-family="ui-monospace,monospace" font-size="10.5">Q60 · WebP</text>
        <rect x="336" y="232" width="224" height="30" rx="6" fill="#14181e" opacity="0.88"/>
        ${slider(350, 245, 196, 0.6, pal.a)}
      `;
    case 'liquid-rescale':
      return `
        ${winFrame(46, 36, 548, 256, 'Liquid Rescale — Seam Carving')}
        ${mountainScene(64, 80, 512, 194, id, '#4d92d9', '#e8cf9a')}
        <g fill="none" stroke="${pal.a}" stroke-width="2" opacity="0.9">
          <path d="M220 80 C240 130 198 180 232 225 S212 260 226 274"/>
          <path d="M264 80 C244 135 288 185 256 230 S274 260 262 274" opacity="0.55"/>
          <path d="M398 80 C416 125 382 178 412 226 S396 260 408 274" opacity="0.72"/>
        </g>
        <rect x="80" y="96" width="136" height="22" rx="4" fill="#141820" opacity="0.88"/>
        <text x="148" y="111" text-anchor="middle" fill="#cde4ff" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="600">Seam Carving</text>
      `;
    case 'pandora':
      return `
        ${winFrame(46, 36, 548, 256, 'Pandora — Panorama Control Points')}
        ${mountainScene(64, 80, 310, 194, id + 'a', '#5f9ae0', '#f0cf8c')}
        <g opacity="0.82">${mountainScene(266, 80, 310, 194, id + 'b', '#4d82bf', '#f0cf8c')}</g>
        <line x1="320" y1="80" x2="320" y2="274" stroke="${pal.a}" stroke-width="2" stroke-dasharray="6 5"/>
        ${[[294, 132], [344, 178], [306, 232]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="6" fill="${pal.a}" stroke="#fff" stroke-width="2"/>`).join('')}
      `;
    case 'gap':
      return `
        ${winFrame(46, 36, 548, 256, 'GIMP Animation Package — Frame Timeline')}
        <rect x="64" y="80" width="512" height="194" rx="7" fill="#181518"/>
        ${Array.from({ length: 12 }, (_, i) => `<rect x="${76 + i * 42}" y="88" width="22" height="12" rx="2" fill="#322a2e"/><rect x="${76 + i * 42}" y="254" width="22" height="12" rx="2" fill="#322a2e"/>`).join('')}
        ${[0, 1, 2, 3].map((i) => `<g opacity="${0.65 + (i === 1 ? 0.35 : 0)}">${mountainScene(78 + i * 124, 112, 110, 130, id + i, '#cf6a74', '#f1d096')}<rect x="${78 + i * 124}" y="112" width="110" height="130" rx="6" fill="none" stroke="${i === 1 ? pal.a : '#45383e'}" stroke-width="${i === 1 ? 2.5 : 1.5}"/></g>`).join('')}
      `;
    case 'dds':
      return `
        ${winFrame(46, 36, 548, 256, 'DDS Plugin — Textures & Mipmaps')}
        <rect x="64" y="80" width="512" height="194" rx="7" fill="#16201f"/>
        ${[[88, 108, 148, 140], [264, 136, 110, 104], [402, 160, 80, 76], [508, 182, 50, 48]].map(([x, y, w, h], i) => `
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#213532" stroke="${i === 0 ? pal.a : '#3c5e58'}" stroke-width="1.8"/>
          <path d="M${x} ${y + h / 2} H${x + w} M${x + w / 2} ${y} V${y + h}" stroke="#33544e" stroke-width="1"/>
          <text x="${x + w / 2}" y="${y + h + 16}" text-anchor="middle" fill="#a7e6cb" font-family="ui-monospace,monospace" font-size="9.5">Mip ${i}</text>
        `).join('')}
      `;
    case 'refocus-it':
      return `
        ${winFrame(46, 36, 548, 256, 'Refocus-it — Iterative Deconvolution')}
        <g opacity="0.58">${mountainScene(64, 80, 256, 194, id + 'a', '#5ca2bf', '#d9d3a9')}</g>
        ${mountainScene(320, 80, 256, 194, id + 'b', '#5ca2bf', '#f0e2a8')}
        <line x1="320" y1="80" x2="320" y2="274" stroke="${pal.a}" stroke-width="2"/>
        <rect x="78" y="244" width="76" height="20" rx="4" fill="#14181e" opacity="0.88"/>
        <text x="116" y="258" text-anchor="middle" fill="#cbd5e1" font-family="Inter,system-ui,sans-serif" font-size="10">Blurred</text>
        <rect x="478" y="244" width="84" height="20" rx="4" fill="#14181e" opacity="0.88"/>
        <text x="520" y="258" text-anchor="middle" fill="#bae6fd" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="600">Refocused</text>
      `;
    case 'photoflow':
      return `
        ${winFrame(46, 36, 548, 256, 'PhotoFlow — Node Graph RAW Layer')}
        ${mountainScene(64, 80, 512, 194, id, '#c48f5a', '#f2cf8c')}
        <rect x="268" y="182" width="292" height="76" rx="8" fill="#151920" opacity="0.92" stroke="#36404f"/>
        <line x1="336" y1="220" x2="378" y2="220" stroke="${pal.a}" stroke-width="2"/>
        <line x1="448" y1="220" x2="486" y2="220" stroke="${pal.a}" stroke-width="2"/>
        ${[[284, 'RAW'], [378, 'Tone'], [486, 'Out']].map(([x, lbl]) => `
          <rect x="${x}" y="204" width="60" height="32" rx="6" fill="#252c38" stroke="${pal.a}"/>
          <text x="${x + 30}" y="224" text-anchor="middle" fill="#f0d9bc" font-family="ui-monospace,monospace" font-size="11" font-weight="600">${lbl}</text>
        `).join('')}
      `;
    case 'ufraw':
      return `
        ${winFrame(46, 36, 548, 256, 'UFRaw — Legacy RAW Importer')}
        ${mountainScene(64, 80, 314, 194, id, '#b88c63', '#f0cf8c')}
        <rect x="394" y="80" width="182" height="194" rx="7" fill="#1e2127" stroke="#313640"/>
        <text x="410" y="108" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10.5">White Balance</text>
        ${slider(410, 118, 150, 0.52, pal.a)}
        <text x="410" y="150" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10.5">Exposure</text>
        ${slider(410, 160, 150, 0.64, pal.a)}
        <text x="410" y="192" fill="#a8b0be" font-family="Inter,system-ui,sans-serif" font-size="10.5">Tone Curve</text>
        <path d="M410 250 Q456 238 485 218 T560 202" fill="none" stroke="${pal.a}" stroke-width="2"/>
      `;
    case 'gutenprint':
      return `
        ${winFrame(46, 36, 548, 256, 'Gutenprint — Photo Printer Profiles')}
        <rect x="64" y="80" width="270" height="194" rx="7" fill="#e9edf1"/>
        ${mountainScene(84, 100, 230, 154, id, '#4a9e7f', '#e8cf9a')}
        <rect x="352" y="80" width="224" height="194" rx="7" fill="#1f2529" stroke="#323d42"/>
        <text x="370" y="108" fill="#d0dae0" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600">Epson SC-P800</text>
        <text x="370" y="128" fill="#8b99a3" font-family="Inter,system-ui,sans-serif" font-size="10.5">Premium Luster · 2880 dpi</text>
        <text x="370" y="166" fill="#a8b5be" font-family="Inter,system-ui,sans-serif" font-size="10">Ink Density</text>
        ${slider(370, 176, 188, 0.66, pal.a)}
        <text x="370" y="206" fill="#a8b5be" font-family="Inter,system-ui,sans-serif" font-size="10">Color Balance</text>
        ${slider(370, 216, 188, 0.5, pal.a)}
        <rect x="370" y="236" width="188" height="28" rx="6" fill="${pal.a}"/>
        <text x="464" y="254" text-anchor="middle" fill="#0d1f18" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="700">Print</text>
      `;
    case 'fx-foundry':
    case 'elsamuko':
      return `
        ${winFrame(46, 36, 548, 256, id === 'fx-foundry' ? 'FX Foundry — 100+ Script-Fu Effects' : 'Elsamuko — Film & Mood Scripts')}
        ${[['#6486c2', 'Lomo'], ['#8a7ac7', 'Fade'], ['#5aa89a', 'Cyan'], ['#c78f5c', 'Warm'], ['#7e98ad', 'Matte'], ['#c96f7b', 'Tone']].map(([c, lbl], i) => {
          const x = 68 + (i % 3) * 172;
          const y = 84 + Math.floor(i / 3) * 98;
          return `${mountainScene(x, y, 160, 86, id + i, c, '#f0d8a8')}<rect x="${x + 6}" y="${y + 62}" width="46" height="18" rx="4" fill="#14181e" opacity="0.82"/><text x="${x + 29}" y="${y + 74}" text-anchor="middle" fill="#e5eaf4" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="600">${lbl}</text>`;
        }).join('')}
      `;
    default: // dbp and any future entry
      return `
        ${winFrame(46, 36, 548, 256, p.name)}
        <rect x="64" y="80" width="512" height="194" rx="7" fill="#1e222b" stroke="#2f3542"/>
        ${['Resize', 'Rotate', 'Rename', 'Convert'].map((t, i) => `
          <rect x="86" y="${102 + i * 38}" width="210" height="28" rx="5" fill="#272d39"/>
          <rect x="96" y="${110 + i * 38}" width="12" height="12" rx="3" fill="${pal.a}"/>
          <text x="118" y="${120 + i * 38}" fill="#d6dce8" font-family="Inter,system-ui,sans-serif" font-size="11.5">${t}</text>
        `).join('')}
        <path d="M324 176 H368 M358 166 L368 176 L358 186" stroke="${pal.a}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="394" y="102" width="160" height="146" rx="8" fill="#252b36" stroke="${pal.a}" stroke-width="1.5"/>
        <text x="474" y="164" text-anchor="middle" fill="#eef2fa" font-family="Inter,system-ui,sans-serif" font-size="22" font-weight="800">${esc(p.kind)}</text>
        <text x="474" y="190" text-anchor="middle" fill="#9ca6b8" font-family="ui-monospace,monospace" font-size="11">${esc(p.lic)}</text>
      `;
  }
}

for (const p of plugins) {
  const pal = PAL[p.cat] || PAL.fx;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.name)}">
  <defs>
    <linearGradient id="bg-${p.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pal.c}"/><stop offset="100%" stop-color="${pal.b}"/>
    </linearGradient>
    <radialGradient id="gl-${p.id}" cx="18%" cy="12%" r="60%">
      <stop offset="0%" stop-color="${pal.glow}" stop-opacity="0.22"/><stop offset="100%" stop-color="${pal.glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg-${p.id})"/>
  <rect width="${W}" height="${H}" fill="url(#gl-${p.id})"/>
  ${artFor(p, pal)}
  <g transform="translate(46, 306)">
    <text x="0" y="18" fill="#f2f4f8" font-family="Inter,system-ui,sans-serif" font-size="22" font-weight="800" letter-spacing="-0.4">${esc(p.name)}</text>
    <rect x="472" y="1" width="76" height="24" rx="5" fill="#141820" stroke="${pal.a}" stroke-opacity="0.6"/>
    <text x="510" y="17" text-anchor="middle" fill="${pal.a}" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700">${esc(p.kind)}</text>
  </g>
</svg>
`;
  fs.writeFileSync(path.join(outDir, `${p.slug}.svg`), svg, 'utf8');
}

console.log(`Generated ${plugins.length} bespoke 16:9 SVG images in images/plugins/`);
