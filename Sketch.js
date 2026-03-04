// FULL p5.js CODE
// Page 1: Pixel button
// Page 2: Marquee + houses + WASD stick figure + pixel trail
// Page 3: inside.png + sticker tray + EXIT button
//
// FIXES INCLUDED:
// - Pixel font includes I, X, F, Y so marquee + EXIT + FAMILY + POPPYS render.
// - normalizeForFont() allows those letters.
// - NEW: Pixel WASD controls widget appears ONLY on the gallery page (the moving person page),
//        bottom-left, using your same pixel typeface + button style.

let state = "start";

let btn = { x: 0, y: 0, w: 0, h: 80, hover: false };
let exitBtn = { x: 0, y: 0, w: 0, h: 0, hover: false };

let pixelSize = 5;
let title = "Welcome to Hudson avenue";

// marquee
const MARQUEE_MSG =
  "WELCOME TO HUDSON AVENUE THIS IS WHERE POPPYS FAMILY LIVES COME DECORATE THE INTERIOR OF EACH HOUSE";
let marqueeX = 0;
let marqueeSpeed = 2.2;

// images
let grandmaImg, familyImg, papaImg;
let familyFixed;
let insideImg;

// ---------------- PLAYER ----------------
let player = { x: 0, y: 0 };
let playerSpeed = 2.2;
let step = 0;
let walking = false;

// pixel trail
let trail = [];
let maxTrail = 320;
let trailPixel = 6;

// house hitboxes + hover
let houseRects = { grandma: null, family: null, papa: null };
let hoverHouse = null;

// enter button
let enterBtn = { x: 0, y: 0, w: 0, h: 0, hover: false };

// ---------------- INTERIOR: STICKERS ----------------
let trayH = 180;
let trayPad = 18;
let trayTop = 0;

let stickerImgs = {};
let palette = [];
let placed = [];
let dragging = null;
let insideRect = { x: 0, y: 0, w: 0, h: 0 };

function preload() {
  grandmaImg = loadImage("grandma.png");
  familyImg = loadImage("family.png");
  papaImg = loadImage("papa.png");
  insideImg = loadImage("inside.png");

  // sticker assets
  stickerImgs.TV = loadImage("TV.png");
  stickerImgs.chair = loadImage("chair.png");
  stickerImgs.kitchen = loadImage("kitchen.png");
  stickerImgs.picture = loadImage("picture.png");
  stickerImgs.plant1 = loadImage("plant1.png");
  stickerImgs.plant2 = loadImage("plant2.png");
  stickerImgs.plant3 = loadImage("plant3.png");
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  noSmooth();

  layoutButton();
  layoutEnterButton();
  layoutExitButton();

  // pixel-process family image
  familyFixed = bwPixelateKeepTransparencyAsWhite(familyImg, 4, 190);

  resetPlayer();
  layoutStickerTray();

  marqueeX = 0;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  layoutButton();
  layoutEnterButton();
  layoutExitButton();
  layoutStickerTray();
}

function draw() {
  if (state === "start") drawStart();
  else if (state === "gallery") drawGallery();
  else if (state === "interior") drawInterior();
}

/* ---------------- PAGE 1 ---------------- */

function layoutButton() {
  const scale = 3;
  let textW = getPixelTextWidth(title.toUpperCase(), scale);

  btn.w = textW + 70;
  btn.h = 90;

  btn.x = width / 2 - btn.w / 2;
  btn.y = height / 2 - btn.h / 2;
}

function drawStart() {
  background(255);

  btn.hover =
    mouseX > btn.x &&
    mouseX < btn.x + btn.w &&
    mouseY > btn.y &&
    mouseY < btn.y + btn.h;

  drawPixelButton(btn.x, btn.y, btn.w, btn.h, btn.hover);

  drawPixelText(
    title.toUpperCase(),
    width / 2,
    btn.y + btn.h / 2,
    3,
    btn.hover ? 255 : 0
  );

  drawPixelText("PRESS TO ENTER", width / 2, btn.y + btn.h + 34, 2, 0);
}

/* ---------------- INPUT ---------------- */

function mousePressed() {
  if (state === "start" && btn.hover) {
    state = "gallery";
    marqueeX = 0;

    resetPlayer();
    trail = [];
    step = 0;
    return;
  }

  if (state === "gallery" && hoverHouse) {
    const insideEnter =
      mouseX > enterBtn.x &&
      mouseX < enterBtn.x + enterBtn.w &&
      mouseY > enterBtn.y &&
      mouseY < enterBtn.y + enterBtn.h;

    if (insideEnter) {
      state = "interior";
      layoutStickerTray();
      layoutExitButton();
      return;
    }
  }

  if (state === "interior") {
    // EXIT button
    if (exitBtn.hover) {
      state = "gallery";
      dragging = null;
      return;
    }

    // 1) pick up placed sticker (topmost first)
    for (let i = placed.length - 1; i >= 0; i--) {
      const s = placed[i];
      if (pointInRect(mouseX, mouseY, s.x, s.y, s.w, s.h)) {
        dragging = {
          from: "placed",
          name: s.name,
          img: s.img,
          x: s.x,
          y: s.y,
          w: s.w,
          h: s.h,
          offX: mouseX - s.x,
          offY: mouseY - s.y,
          placedIndex: i,
          prevX: s.x,
          prevY: s.y,
        };
        // bring to front
        placed.push(placed.splice(i, 1)[0]);
        dragging.placedIndex = placed.length - 1;
        return;
      }
    }

    // 2) pick up palette sticker (create new)
    for (let item of palette) {
      if (pointInRect(mouseX, mouseY, item.x, item.y, item.w, item.h)) {
        dragging = {
          from: "palette",
          name: item.name,
          img: item.img,
          w: item.w,
          h: item.h,
          x: mouseX - item.w / 2,
          y: mouseY - item.h / 2,
          offX: item.w / 2,
          offY: item.h / 2,
        };
        return;
      }
    }
  }
}

function mouseDragged() {
  if (state !== "interior") return;
  if (!dragging) return;

  dragging.x = mouseX - dragging.offX;
  dragging.y = mouseY - dragging.offY;

  if (dragging.from === "placed") {
    placed[dragging.placedIndex].x = dragging.x;
    placed[dragging.placedIndex].y = dragging.y;
  }
}

function mouseReleased() {
  if (state !== "interior") return;
  if (!dragging) return;

  const dropX = dragging.x;
  const dropY = dragging.y;

  const droppedOnInside = rectsOverlap(
    dropX,
    dropY,
    dragging.w,
    dragging.h,
    insideRect.x,
    insideRect.y,
    insideRect.w,
    insideRect.h
  );

  if (dragging.from === "palette") {
    if (droppedOnInside) {
      const pos = clampStickerToInside(dropX, dropY, dragging.w, dragging.h);
      placed.push({
        name: dragging.name,
        img: dragging.img,
        x: pos.x,
        y: pos.y,
        w: dragging.w,
        h: dragging.h,
      });
    }
  } else if (dragging.from === "placed") {
    if (droppedOnInside) {
      const pos = clampStickerToInside(
        placed[dragging.placedIndex].x,
        placed[dragging.placedIndex].y,
        placed[dragging.placedIndex].w,
        placed[dragging.placedIndex].h
      );
      placed[dragging.placedIndex].x = pos.x;
      placed[dragging.placedIndex].y = pos.y;
    } else {
      placed[dragging.placedIndex].x = dragging.prevX;
      placed[dragging.placedIndex].y = dragging.prevY;
    }
  }

  dragging = null;
}

/* ---------------- ENTER BUTTON (GALLERY) ---------------- */

function layoutEnterButton() {
  const scale = 3;
  let textW = getPixelTextWidth("ENTER", scale);

  enterBtn.w = textW + 70;
  enterBtn.h = 90;

  enterBtn.x = width / 2 - enterBtn.w / 2;
  enterBtn.y = height - enterBtn.h - 30;
}

function drawEnterButton() {
  enterBtn.hover =
    mouseX > enterBtn.x &&
    mouseX < enterBtn.x + enterBtn.w &&
    mouseY > enterBtn.y &&
    mouseY < enterBtn.y + enterBtn.h;

  drawPixelButton(enterBtn.x, enterBtn.y, enterBtn.w, enterBtn.h, enterBtn.hover);

  drawPixelText(
    "ENTER",
    width / 2,
    enterBtn.y + enterBtn.h / 2,
    3,
    enterBtn.hover ? 255 : 0
  );
}

/* ---------------- EXIT BUTTON (INTERIOR) ---------------- */

function layoutExitButton() {
  const scale = 2;
  const textW = getPixelTextWidth("EXIT", scale);

  exitBtn.w = textW + 50;
  exitBtn.h = 60;

  exitBtn.x = 22;
  exitBtn.y = 18;
}

function drawExitButton() {
  exitBtn.hover =
    mouseX > exitBtn.x &&
    mouseX < exitBtn.x + exitBtn.w &&
    mouseY > exitBtn.y &&
    mouseY < exitBtn.y + exitBtn.h;

  drawPixelButton(exitBtn.x, exitBtn.y, exitBtn.w, exitBtn.h, exitBtn.hover);

  drawPixelText(
    "EXIT",
    exitBtn.x + exitBtn.w / 2,
    exitBtn.y + exitBtn.h / 2,
    2,
    exitBtn.hover ? 255 : 0
  );
}

/* ---------------- PLAYER ---------------- */

function resetPlayer() {
  const rightBound = width - 30;
  const bottomBound = height - 45;

  player.x = rightBound;
  player.y = bottomBound;
}

function updatePlayer(barH) {
  walking = false;

  if (keyIsDown(65)) { player.x -= playerSpeed; walking = true; } // A
  if (keyIsDown(68)) { player.x += playerSpeed; walking = true; } // D
  if (keyIsDown(87)) { player.y -= playerSpeed; walking = true; } // W
  if (keyIsDown(83)) { player.y += playerSpeed; walking = true; } // S

  const leftBound = 30;
  const rightBound = width - 30;
  const topBound = barH + 55;
  const bottomBound = height - 45;

  player.x = constrain(player.x, leftBound, rightBound);
  player.y = constrain(player.y, topBound, bottomBound);

  if (walking) {
    step += 0.2;
    trail.push({ x: player.x, y: player.y });
    if (trail.length > maxTrail) trail.shift();
  }
}

function drawPixelTrail() {
  noStroke();
  fill(0);

  for (let t of trail) {
    rect(
      floor(t.x / trailPixel) * trailPixel,
      floor(t.y / trailPixel) * trailPixel,
      trailPixel,
      trailPixel
    );
  }
}

function drawStickFigure(px, py) {
  stroke(0);
  strokeWeight(3);
  noFill();

  push();
  translate(px, py);

  circle(0, -40, 20);
  line(0, -30, 0, 10);

  let armSwing = sin(step) * 15;
  let legSwing = sin(step) * 15;

  line(0, -20, -15 + armSwing, 0);
  line(0, -20,  15 - armSwing, 0);

  line(0, 10, -15 - legSwing, 40);
  line(0, 10,  15 + legSwing, 40);

  pop();
}

/* ---------------- PAGE 2 ---------------- */

function drawGallery() {
  background(255);

  const barH = 86;

  // black bar
  fill(0);
  noStroke();
  rect(0, 0, width, barH);

  // marquee
  const msg = normalizeForFont(MARQUEE_MSG);
  const scale = 2;
  const yText = barH / 2;

  const gap = scale * 20;
  const msgW = getPixelTextWidth(msg, scale) + gap;

  marqueeX -= marqueeSpeed;
  if (marqueeX <= -msgW) marqueeX += msgW;

  let startX = marqueeX;
  while (startX > -msgW) startX -= msgW;

  for (let x = startX; x < width + msgW; x += msgW) {
    drawPixelText(msg, x + msgW / 2, yText, scale, 255);
  }

  // houses
  const gapBelowBar = 6;
  const topY = barH + gapBelowBar;

  const thirdW = width / 3;
  const targetH = height * 0.78;
  const maxW = thirdW * 0.99;

  const cx1 = thirdW * 0.5;
  const cx2 = thirdW * 1.5;
  const cx3 = thirdW * 2.5;

  const middleOffset = height * 0.015;

  drawImageWithFixedHeight(grandmaImg, cx1, topY, targetH, maxW, "grandma");
  drawImageWithFixedHeight(familyFixed, cx2, topY + middleOffset, targetH, maxW, "family");
  drawImageWithFixedHeight(papaImg, cx3, topY, targetH, maxW, "papa");

  // player
  updatePlayer(barH);
  drawPixelTrail();
  drawStickFigure(player.x, player.y);

  // NEW: WASD widget (ONLY on gallery page)
  // panel height is about 204px with current sizing; anchor it to bottom-left.
  drawWASDWidget(22, height - 22 - 204);

  // hover + enter button
  hoverHouse = getHouseUnderPlayer(player.x, player.y);
  if (hoverHouse) drawEnterButton();
}

/* ---------------- PAGE 3 ---------------- */

function drawInterior() {
  background(255);
  if (!insideImg) return;

  trayTop = height - trayH;
  const availableH = height - trayH;

  const s = min(width / insideImg.width, availableH / insideImg.height);

  const drawW = insideImg.width * s;
  const drawH = insideImg.height * s;

  const drawX = (width - drawW) / 2;
  const drawY = 0;

  insideRect.x = drawX;
  insideRect.y = drawY;
  insideRect.w = drawW;
  insideRect.h = drawH;

  imageMode(CORNER);
  image(insideImg, drawX, drawY, drawW, drawH);

  for (let st of placed) {
    imageMode(CORNER);
    image(st.img, st.x, st.y, st.w, st.h);
  }

  if (dragging && dragging.from === "palette") {
    imageMode(CORNER);
    image(dragging.img, dragging.x, dragging.y, dragging.w, dragging.h);
  }

  drawExitButton();
  drawStickerTray();
}

/* ---------------- STICKER TRAY ---------------- */

function layoutStickerTray() {
  trayH = max(150, min(220, height * 0.22));
  trayTop = height - trayH;

  const names = ["TV", "chair", "kitchen", "picture", "plant1", "plant2", "plant3"];
  palette = [];

  const n = names.length;
  const spacing = 14;
  const usableW = width - trayPad * 2;
  const cellW = (usableW - spacing * (n - 1)) / n;

  const iconH = min(trayH - trayPad * 2, cellW);

  let x = trayPad;
  const y = trayTop + (trayH - iconH) / 2;

  for (let name of names) {
    const img = stickerImgs[name];
    if (!img) continue;

    const aspect = img.width / img.height;
    let w = iconH * aspect;
    let h = iconH;

    if (w > cellW) {
      w = cellW;
      h = w / aspect;
    }

    palette.push({ name, img, x: x + (cellW - w) / 2, y: y + (iconH - h) / 2, w, h });
    x += cellW + spacing;
  }
}

function drawStickerTray() {
  noStroke();
  fill(245);
  rect(0, trayTop, width, trayH);

  fill(0);
  rect(0, trayTop, width, 3);

  for (let item of palette) {
    fill(255);
    noStroke();
    rect(item.x - 8, item.y - 8, item.w + 16, item.h + 16, 8);

    imageMode(CORNER);
    image(item.img, item.x, item.y, item.w, item.h);
  }
}

/* ---------------- NEW: WASD WIDGET ---------------- */

function drawWASDWidget(x, y) {
  const p = pixelSize;

  // sizing
  const keySize = 54;
  const gap = 10;
  const labelScale = 2;
  const captionScale = 2;

  // pixel-snap
  x = floor(x / p) * p;
  y = floor(y / p) * p;

  // layout (T shape)
  const wX = x + keySize + gap;
  const wY = y;

  const aX = x;
  const aY = y + keySize + gap;

  const sX = x + keySize + gap;
  const sY = y + keySize + gap;

  const dX = x + (keySize + gap) * 2;
  const dY = y + keySize + gap;

  // panel behind
  const panelPad = 14;
  const panelW = keySize * 3 + gap * 2 + panelPad * 2;
  const panelH = keySize * 2 + gap + 58 + panelPad * 2; // ~204

  // panel fill
  noStroke();
  fill(255);
  rect(x - panelPad, y - panelPad, panelW, panelH);

  // panel border (pixel)
  fill(0);
  rect(x - panelPad, y - panelPad, panelW, p);
  rect(x - panelPad, y + panelH - panelPad - p, panelW, p);
  rect(x - panelPad, y - panelPad, p, panelH);
  rect(x + panelW - panelPad - p, y - panelPad, p, panelH);

  // key blocks (black fill + white border from drawPixelButton hover=true)
  drawPixelButton(wX, wY, keySize, keySize, true);
  drawPixelButton(aX, aY, keySize, keySize, true);
  drawPixelButton(sX, sY, keySize, keySize, true);
  drawPixelButton(dX, dY, keySize, keySize, true);

  // letters (white)
  drawPixelText("W", wX + keySize / 2, wY + keySize / 2, labelScale, 255);
  drawPixelText("A", aX + keySize / 2, aY + keySize / 2, labelScale, 255);
  drawPixelText("S", sX + keySize / 2, sY + keySize / 2, labelScale, 255);
  drawPixelText("D", dX + keySize / 2, dY + keySize / 2, labelScale, 255);

  // caption (black)
  const caption = normalizeForFont("USE WASD TO MOVE");
  const cx = x + (keySize * 3 + gap * 2) / 2;
  const cy = y + (keySize * 2) + gap + 34;
  drawPixelText(caption, cx, cy, captionScale, 0);
}

/* ---------------- MARQUEE HELPERS ---------------- */

// Safe set includes: A B C D E F H I L M N O P R S T U V W X Y space ?
function normalizeForFont(str) {
  str = str.toUpperCase();

  const allowed = new Set([
    "A","B","C","D","E","F",
    "H","I","L","M","N",
    "O","P","R","S","T",
    "U","V","W","X","Y",
    " ","?"
  ]);

  let out = "";
  for (let ch of str) out += allowed.has(ch) ? ch : " ";
  out = out.replace(/\s+/g, " ").trim();
  return out;
}

/* ---------------- STICKER HELPERS ---------------- */

function clampStickerToInside(x, y, w, h) {
  const minX = insideRect.x;
  const minY = insideRect.y;
  const maxX = insideRect.x + insideRect.w - w;
  const maxY = insideRect.y + insideRect.h - h;

  return {
    x: constrain(x, minX, maxX),
    y: constrain(y, minY, maxY),
  };
}

function pointInRect(px, py, x, y, w, h) {
  return px >= x && px <= x + w && py >= y && py <= y + h;
}

function rectsOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

/* ---------------- HOUSE HITBOXES ---------------- */

function getHouseUnderPlayer(px, py) {
  const footX = px;
  const footY = py + 35;

  for (let key of ["grandma", "family", "papa"]) {
    const r = houseRects[key];
    if (!r) continue;

    const inside =
      footX >= r.x &&
      footX <= r.x + r.w &&
      footY >= r.y &&
      footY <= r.y + r.h;

    if (inside) return key;
  }
  return null;
}

/* ---------------- IMAGE DRAW ---------------- */

function drawImageWithFixedHeight(img, centerX, topY, fixedH, maxW, keyName) {
  if (!img) return;

  const aspect = img.width / img.height;

  let w = fixedH * aspect;
  let h = fixedH;

  if (w > maxW) {
    w = maxW;
    h = w / aspect;
  }

  const cy = topY + h / 2;

  imageMode(CENTER);
  image(img, centerX, cy, w, h);

  if (keyName) {
    houseRects[keyName] = {
      x: centerX - w / 2,
      y: cy - h / 2,
      w: w,
      h: h,
    };
  }
}

/* ---------------- FAMILY FIX ---------------- */

function bwPixelateKeepTransparencyAsWhite(srcImg, blockSize, threshold) {
  const w = srcImg.width;
  const h = srcImg.height;

  let src = srcImg.get();
  src.loadPixels();

  let dst = createImage(w, h);
  dst.loadPixels();

  const alphaCutoff = 10;

  for (let y = 0; y < h; y += blockSize) {
    for (let x = 0; x < w; x += blockSize) {
      let sum = 0;
      let count = 0;

      for (let yy = y; yy < min(y + blockSize, h); yy++) {
        for (let xx = x; xx < min(x + blockSize, w); xx++) {
          const i = 4 * (yy * w + xx);

          const r = src.pixels[i];
          const g = src.pixels[i + 1];
          const b = src.pixels[i + 2];
          const a = src.pixels[i + 3];

          if (a < alphaCutoff) sum += 255;
          else sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;

          count++;
        }
      }

      const avg = sum / count;
      const bw = avg < threshold ? 0 : 255;

      for (let yy = y; yy < min(y + blockSize, h); yy++) {
        for (let xx = x; xx < min(x + blockSize, w); xx++) {
          const i = 4 * (yy * w + xx);

          dst.pixels[i] = bw;
          dst.pixels[i + 1] = bw;
          dst.pixels[i + 2] = bw;
          dst.pixels[i + 3] = 255;
        }
      }
    }
  }

  dst.updatePixels();
  return dst;
}

/* ---------------- PIXEL BUTTON ---------------- */

function drawPixelButton(x, y, w, h, isHover) {
  let p = pixelSize;

  x = floor(x / p) * p;
  y = floor(y / p) * p;
  w = floor(w / p) * p;
  h = floor(h / p) * p;

  fill(isHover ? 0 : 255);
  noStroke();
  rect(x, y, w, h);

  fill(isHover ? 255 : 0);
  rect(x, y, w, p);
  rect(x, y + h - p, w, p);
  rect(x, y, p, h);
  rect(x + w - p, y, p, h);
}

/* ---------------- PIXEL TEXT ---------------- */

function getPixelTextWidth(str, scale) {
  let cols = 0;

  for (let ch of str) {
    let glyph = font[ch] || font["?"];
    cols += glyph[0].length + 1;
  }

  cols--;
  return cols * scale;
}

function drawPixelText(str, cx, cy, scale, col) {
  str = str.toUpperCase();

  let totalW = getPixelTextWidth(str, scale);

  let x = cx - totalW / 2;
  let y = cy - (7 * scale) / 2;

  fill(col);
  noStroke();

  for (let ch of str) {
    let glyph = font[ch] || font["?"];

    for (let row = 0; row < 7; row++) {
      for (let c = 0; c < glyph[row].length; c++) {
        if (glyph[row][c] == "1") {
          rect(x + c * scale, y + row * scale, scale, scale);
        }
      }
    }

    x += (glyph[0].length + 1) * scale;
  }
}

/* ---------------- FONT ---------------- */

const font = {
  "A": ["01110","10001","10001","11111","10001","10001","10001"],
  "B": ["11110","10001","10001","11110","10001","10001","11110"],
  "C": ["01111","10000","10000","10000","10000","10000","01111"],
  "D": ["11110","10001","10001","10001","10001","10001","11110"],
  "E": ["11111","10000","10000","11110","10000","10000","11111"],
  "F": ["11111","10000","10000","11110","10000","10000","10000"],
  "H": ["10001","10001","10001","11111","10001","10001","10001"],
  "I": ["11111","00100","00100","00100","00100","00100","11111"],
  "L": ["10000","10000","10000","10000","10000","10000","11111"],
  "M": ["10001","11011","10101","10101","10001","10001","10001"],
  "N": ["10001","11001","10101","10011","10001","10001","10001"],
  "O": ["01110","10001","10001","10001","10001","10001","01110"],
  "P": ["11110","10001","10001","11110","10000","10000","10000"],
  "R": ["11110","10001","10001","11110","10100","10010","10001"],
  "S": ["01111","10000","10000","01110","00001","00001","11110"],
  "T": ["11111","00100","00100","00100","00100","00100","00100"],
  "U": ["10001","10001","10001","10001","10001","10001","01110"],
  "V": ["10001","10001","10001","10001","10001","01010","00100"],
  "W": ["10001","10001","10001","10101","10101","11011","10001"],
  "X": ["10001","01010","00100","00100","00100","01010","10001"],
  "Y": ["10001","01010","00100","00100","00100","00100","00100"],
  " ": ["0","0","0","0","0","0","0"],
  "?": ["01110","10001","00010","00100","00100","00000","00100"],
};