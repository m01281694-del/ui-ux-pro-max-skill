/** Compose les images de partage (1200×630) à partir de la photo du héros + typographie ZD AUTO. */
import fs from "node:fs";
import sharp from "sharp";

const W = 1200;
const H = 630;
const bg = await sharp("public/visuals/hero-2560.webp").resize(W, H, { fit: "cover", position: "right" }).toBuffer();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#08090B" stop-opacity=".95"/><stop offset=".55" stop-color="#08090B" stop-opacity=".35"/><stop offset="1" stop-color="#08090B" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <g transform="translate(64 64)"><path d="M9 15h11L10 33h11" fill="none" stroke="#FF6A00" stroke-width="3.4"/><path d="M24 15h7.5a9 9 0 0 1 0 18H24z" fill="none" stroke="#F5F5F3" stroke-width="3.4"/></g>
  <text x="64" y="330" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="104" fill="#F5F5F3" letter-spacing="2">ZD AUTO</text>
  <rect x="68" y="362" width="72" height="4" fill="#FF6A00"/>
  <text x="64" y="420" font-family="Arial, sans-serif" font-size="30" fill="#F5F5F3" fill-opacity=".8">Rachat de véhicules, quel que soit l’état · Marseille</text>
  <text x="64" y="560" font-family="Arial, sans-serif" font-size="20" letter-spacing="6" fill="#F5F5F3" fill-opacity=".55">ON RACHÈTE TOUT</text>
</svg>`;
await sharp(bg).composite([{ input: Buffer.from(svg) }]).png({ compressionLevel: 9 }).toFile("src/app/opengraph-image.png");
fs.copyFileSync("src/app/opengraph-image.png", "src/app/twitter-image.png");
console.log("✓ src/app/opengraph-image.png");
