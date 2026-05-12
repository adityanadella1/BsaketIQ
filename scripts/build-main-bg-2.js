const sharp = require("sharp");
const path = require("path");
const root = process.cwd();
const src = path.join(root, "assets", "raw", "main-bg-2.png");
(async () => {
  await sharp(src).resize({ width: 768, withoutEnlargement: true }).webp({ quality: 72, effort: 6 }).toFile(path.join(root, "assets", "images", "main-bg-2-mobile.webp"));
  await sharp(src).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 74, effort: 6 }).toFile(path.join(root, "assets", "images", "main-bg-2-tablet.webp"));
  await sharp(src).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 76, effort: 6 }).toFile(path.join(root, "assets", "images", "main-bg-2-desktop.webp"));
  console.log("ok");
})();
