// Génère toutes les images "Iron Log 2.0" à partir de dessins SVG décrits ci-dessous :
// icônes de l'appli (web + Expo), favicon, logo de l'écran de démarrage et texture de grain.
//
// À relancer seulement si on modifie le dessin :  node scripts/generate-icons.js
// (les PNG générés sont versionnés, ce script ne tourne PAS pendant le build Vercel).
//
// Outil : @resvg/resvg-js (devDependency) convertit le SVG en PNG sans rien installer sur
// la machine. La police Oswald est lue directement dans node_modules pour le mot "LOADUP".
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");

const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");
const imagesDir = path.join(root, "assets", "images");
const oswaldFile = path.join(
  root,
  "node_modules/@expo-google-fonts/oswald/600SemiBold/Oswald_600SemiBold.ttf"
);

// Mêmes valeurs que src/theme/colors.ts (dupliquées ici car ce script tourne sous Node, hors appli).
const ACCENT = "#FF4520";
const ACCENT_MID = "#FF7A1A";
const FLAME = "#FFB020";
const STROKE = "#12110F"; // traits de l'haltère
const BG = "#100F0D";
const INK = "#F3EFE7";

// Dégradé principal à 135° (coin haut-gauche → coin bas-droit).
const gradientDef = `
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${ACCENT}"/>
    <stop offset="0.5" stop-color="${ACCENT_MID}"/>
    <stop offset="1" stop-color="${FLAME}"/>
  </linearGradient>`;

// Haltère dessinée en traits épais à bouts ronds, sur une grille de 1024 px centrée.
// `scale` réduit le dessin autour du centre (utile pour les icônes "maskable" qui seront rognées).
function dumbbell(scale = 1) {
  return `
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)"
     stroke="${STROKE}" stroke-linecap="round" fill="none">
    <line x1="300" y1="512" x2="724" y2="512" stroke-width="48"/>   <!-- barre -->
    <line x1="330" y1="352" x2="330" y2="672" stroke-width="72"/>   <!-- grand disque gauche -->
    <line x1="694" y1="352" x2="694" y2="672" stroke-width="72"/>   <!-- grand disque droit -->
    <line x1="236" y1="412" x2="236" y2="612" stroke-width="60"/>   <!-- petit disque gauche -->
    <line x1="788" y1="412" x2="788" y2="612" stroke-width="60"/>   <!-- petit disque droit -->
  </g>`;
}

/**
 * Icône complète en SVG (grille 1024).
 * - rounded = true  : carré à coins arrondis sur fond transparent (favicon, icône "any").
 * - rounded = false : carré plein bord à bord (Apple / maskable : le système arrondit lui-même).
 */
function iconSvg({ rounded = true, scale = 1 } = {}) {
  const rx = rounded ? 230 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>${gradientDef}</defs>
  <rect width="1024" height="1024" rx="${rx}" fill="url(#g)"/>
  ${dumbbell(scale)}
</svg>`;
}

// Logo de l'écran de démarrage : l'icône au centre et "LOADUP" en Oswald espacé en dessous.
function splashSvg() {
  const width = 800;
  const height = 600;
  const iconSize = 400;
  const spacing = 34; // espacement des lettres
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>${gradientDef}</defs>
  <g transform="translate(${(width - iconSize) / 2} 0) scale(${iconSize / 1024})">
    <rect width="1024" height="1024" rx="230" fill="url(#g)"/>
    ${dumbbell()}
  </g>
  <!-- Le letter-spacing ajoute aussi un espace après le dernier "P" : on décale d'une demi-valeur pour recentrer. -->
  <text x="${width / 2 + spacing / 2}" y="${height - 30}" text-anchor="middle"
        font-family="Oswald" font-weight="600" font-size="120" letter-spacing="${spacing}"
        fill="${INK}">LOADUP</text>
</svg>`;
}

// Logo texte de l'en-tête : "LOADUP" en Oswald espacé, sur fond transparent (600 × 120).
function wordmarkSvg() {
  const spacing = 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="120" viewBox="0 0 600 120">
  <text x="${300 + spacing / 2}" y="100" text-anchor="middle"
        font-family="Oswald" font-weight="600" font-size="112" letter-spacing="${spacing}"
        fill="${INK}">LOADUP</text>
</svg>`;
}

// Texture de grain : points blancs dont la transparence suit un bruit fractal (feTurbulence).
// Seuls les "pics" du bruit restent visibles, ce qui donne un grain et non un voile uniforme.
// L'appli l'affiche en mosaïque avec une opacité d'environ 0.08, donc très discrète.
function grainSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
  <filter id="n" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/>
    <!-- Couleur forcée en blanc ; alpha = 3 × rouge − 1.2 (les zones sombres du bruit deviennent transparentes). -->
    <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3 0 0 0 -1.2"/>
  </filter>
  <rect width="128" height="128" fill="#000" filter="url(#n)"/>
</svg>`;
}

// Convertit un SVG en PNG de la largeur demandée.
function renderPng(svg, width) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles: [oswaldFile], loadSystemFonts: false, defaultFontFamily: "Oswald" },
  });
  return resvg.render().asPng();
}

function write(file, buffer) {
  fs.writeFileSync(file, buffer);
  console.log("Généré :", path.relative(root, file));
}

// Fichier .ico contenant plusieurs PNG (format accepté par tous les navigateurs récents).
function buildIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // réservé
  header.writeUInt16LE(1, 2); // type 1 = icône
  header.writeUInt16LE(pngs.length, 4);

  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // largeur (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // hauteur
    entry.writeUInt8(0, 2); // pas de palette
    entry.writeUInt8(0, 3); // réservé
    entry.writeUInt16LE(1, 4); // plans de couleur
    entry.writeUInt16LE(32, 6); // bits par pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

// --- Web (dossier public/, servi tel quel par Vercel) ---
write(path.join(publicDir, "icon-192.png"), renderPng(iconSvg(), 192));
write(path.join(publicDir, "icon-512.png"), renderPng(iconSvg(), 512));
// Maskable : plein cadre et haltère réduite pour rester dans la zone de sécurité (cercle de 80 %).
write(path.join(publicDir, "icon-maskable-512.png"), renderPng(iconSvg({ rounded: false, scale: 0.78 }), 512));
// Apple : iOS arrondit lui-même les coins, il faut donc un carré plein sans transparence.
write(path.join(publicDir, "apple-touch-icon.png"), renderPng(iconSvg({ rounded: false, scale: 0.9 }), 180));
write(
  path.join(publicDir, "favicon.ico"),
  buildIco([16, 32, 48].map((size) => ({ size, data: renderPng(iconSvg(), size) })))
);

// --- Expo (app.json) ---
write(path.join(imagesDir, "app-icon.png"), renderPng(iconSvg({ rounded: false, scale: 0.9 }), 1024));
// Android adaptive : premier plan plein cadre, haltère réduite (le système découpe la forme).
write(
  path.join(imagesDir, "adaptive-icon.png"),
  renderPng(iconSvg({ rounded: false, scale: 0.62 }), 1024)
);
write(path.join(imagesDir, "favicon.png"), renderPng(iconSvg(), 48));

// --- Écran de démarrage (natif + écran de chargement dans l'appli) ---
write(path.join(imagesDir, "splash-logo.png"), renderPng(splashSvg(), 800));

// --- Logo texte de l'en-tête ---
write(path.join(imagesDir, "wordmark.png"), renderPng(wordmarkSvg(), 600));

// --- Texture de grain du fond ---
write(path.join(imagesDir, "grain.png"), renderPng(grainSvg(), 128));

// Rappel : BG est la couleur de fond à utiliser autour du logo de démarrage (app.json, manifest).
console.log(`Fond de l'écran de démarrage à utiliser : ${BG}`);
