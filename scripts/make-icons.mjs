// Draws the app icon (a gold crown on black) as SVG and PNG files. Run once: node scripts/make-icons.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const crown = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0b0b0b"/>
<g transform="translate(256 262) scale(${pad}) translate(-256 -256)"><path d="M96 380 L72 176 L170 252 L256 120 L342 252 L440 176 L416 380 Z" fill="#d4a03a"/>
<rect x="96" y="396" width="320" height="34" rx="10" fill="#d4a03a"/><circle cx="72" cy="170" r="22" fill="#d4a03a"/><circle cx="256" cy="108" r="24" fill="#d4a03a"/><circle cx="440" cy="170" r="22" fill="#d4a03a"/></g></svg>`;
writeFileSync("public/icon.svg", crown(1).replace('<rect width="512" height="512" fill="#0b0b0b"/>', '<rect width="512" height="512" rx="96" fill="#0b0b0b"/>'));
for (const [file, size, pad] of [["icon-192.png", 192, 1], ["icon-512.png", 512, 1], ["icon-maskable-512.png", 512, 0.7], ["apple-touch-icon.png", 180, 0.85]]) {
  await sharp(Buffer.from(crown(pad))).resize(size, size).png().toFile(`public/icons/${file}`);
}
console.log("icons written");
