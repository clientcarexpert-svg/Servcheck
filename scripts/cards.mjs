import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { imagePath } from "../src/lib/search.js";

export async function makeCards(pages) {
  mkdirSync("dist/social", { recursive: true });
  if (!GlobalFonts.registerFromPath("node_modules/@fontsource/inter/files/inter-latin-700-normal.woff", "ServFont")) {
    throw new Error("Unable to load card font");
  }
  const icon = await loadImage("public/favicon.svg");
  for (const size of [192, 512]) {
    const tile = createCanvas(size, size);
    tile.getContext("2d").drawImage(icon, 0, 0, size, size);
    writeFileSync(`dist/icon-${size}.png`, tile.toBuffer("image/png"));
  }
  for (const [path, page] of pages) {
    const card = createCanvas(1200, 630), ctx = card.getContext("2d");
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, 1200, 630);
    ctx.strokeStyle = "#243048";
    ctx.lineWidth = 2;
    for (let r=130; r<550; r+=25) {
      ctx.beginPath();
      ctx.arc(1170, 650, r, 0, Math.PI*2);
      ctx.stroke();
    }
    ctx.drawImage(icon, 56, 48, 88, 88);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 48px ServFont";
    ctx.fillText("ServCheck", 150, 110);
    ctx.font = "bold 72px ServFont";
    const lines = [""];
    for (const word of page.title.split(" ")) {
      const candidate = (lines.at(-1) + " " + word).trim();
      if (ctx.measureText(candidate).width > 1030) lines.push(word);
      else lines[lines.length-1] = candidate;
    }
    if (lines.length > 3) throw new Error("Social title too long " + path);
    lines.forEach((line, i) => ctx.fillText(line, 72, 355 - (lines.length - 1)*43 + i*86));
    ctx.fillStyle = "#fb923c";
    ctx.font = "bold 29px ServFont";
    ctx.fillText(page.article ? "AUSTRALIAN DRIVER GUIDES" : "SERVCHECK AUSTRALIA", 76, 555);
    ctx.fillRect(0, 616, 1200, 14);
    writeFileSync("dist" + imagePath(path), card.toBuffer("image/png"));
  }
}
