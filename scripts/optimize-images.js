const path = require("path");
const sharp = require("sharp");

const root = process.cwd();
const jobs = [
  {
    src: path.join(root, "assets", "raw", "login-hero.png"),
    outputs: [
      { name: "login-hero-mobile.webp", width: 768, quality: 72 },
      { name: "login-hero-tablet.webp", width: 1280, quality: 74 },
      { name: "login-hero-desktop.webp", width: 1920, quality: 76 }
    ]
  },
  {
    src: path.join(root, "assets", "raw", "main-bg.png"),
    outputs: [
      { name: "main-bg-mobile.webp", width: 768, quality: 70 },
      { name: "main-bg-tablet.webp", width: 1200, quality: 72 },
      { name: "main-bg-desktop.webp", width: 1600, quality: 74 }
    ]
  }
];

(async () => {
  for (const job of jobs) {
    for (const out of job.outputs) {
      const target = path.join(root, "assets", "images", out.name);
      await sharp(job.src)
        .resize({ width: out.width, withoutEnlargement: true })
        .webp({ quality: out.quality, effort: 6 })
        .toFile(target);
    }
  }

  console.log("done");
})();
