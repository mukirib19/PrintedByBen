// scratch/calculateIdCards.mjs

function computeGridMetrics(photoW, photoH, sheetW, sheetH, margin, gutter) {
  const usableW = sheetW - 2 * margin;
  const usableH = sheetH - 2 * margin;

  const cols = Math.max(0, Math.floor((usableW + gutter) / (photoW + gutter)));
  const rows = Math.max(0, Math.floor((usableH + gutter) / (photoH + gutter)));

  const gridW = cols * photoW + Math.max(0, cols - 1) * gutter;
  const gridH = rows * photoH + Math.max(0, rows - 1) * gutter;

  const offsetX = (sheetW - gridW) / 2;
  const offsetY = (sheetH - gridH) / 2;

  return { cols, rows, totalSlots: cols * rows, gridW, gridH, offsetX, offsetY };
}

const margin = 3;
const gutter = 3;
const cardW = 85.6;
const cardH = 54.0;

console.log("=== National ID Card Layouts ===");
console.log(`Card Size: ${cardW}x${cardH}mm`);
console.log(`Margin: ${margin}mm, Gutter: ${gutter}mm\n`);

function printMetrics(name, sheetW, sheetH) {
  console.log(`-- ${name} (${sheetW}x${sheetH}mm) --`);
  const portrait = computeGridMetrics(cardW, cardH, sheetW, sheetH, margin, gutter);
  const landscape = computeGridMetrics(cardW, cardH, sheetH, sheetW, margin, gutter);
  
  console.log(`Portrait Sheet:  ${portrait.cols} cols × ${portrait.rows} rows = ${portrait.totalSlots} slots`);
  console.log(`Landscape Sheet: ${landscape.cols} cols × ${landscape.rows} rows = ${landscape.totalSlots} slots`);
  console.log(`Details Portrait:  Grid ${portrait.gridW.toFixed(1)}x${portrait.gridH.toFixed(1)}mm, Offsets X:${portrait.offsetX.toFixed(1)} Y:${portrait.offsetY.toFixed(1)}`);
  console.log(`Details Landscape: Grid ${landscape.gridW.toFixed(1)}x${landscape.gridH.toFixed(1)}mm, Offsets X:${landscape.offsetX.toFixed(1)} Y:${landscape.offsetY.toFixed(1)}`);
  console.log("");
}

// 1. 10x15cm (100x150)
printMetrics("10x15cm (Standard Photo Paper)", 100, 150);

// 2. A4
printMetrics("A4", 210, 297);
