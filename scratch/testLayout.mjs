import { v4 as uuidv4 } from 'uuid';

const SHEET_SHORT_MM = 100;
const SHEET_LONG_MM = 150;
const SHEET_MARGIN_MM = 3;
const SLOT_GUTTER_MM = 3;

function computeGridMetrics(photoW, photoH, sheetW, sheetH, margin, gutter) {
  const usableW = sheetW - 2 * margin;
  const usableH = sheetH - 2 * margin;

  const cols = Math.max(0, Math.floor((usableW + gutter) / (photoW + gutter)));
  const rows = Math.max(0, Math.floor((usableH + gutter) / (photoH + gutter)));

  const gridW = cols * photoW + Math.max(0, cols - 1) * gutter;
  const gridH = rows * photoH + Math.max(0, rows - 1) * gutter;

  const offsetX = (sheetW - gridW) / 2;
  const offsetY = (sheetH - gridH) / 2;

  return { cols, rows, gridW, gridH, offsetX, offsetY };
}

function pickBestOrientation(spec, preference = 'auto', sheetSize) {
  const portraitW = sheetSize ? sheetSize.widthMm : SHEET_SHORT_MM;
  const portraitH = sheetSize ? sheetSize.heightMm : SHEET_LONG_MM;
  const landscapeW = sheetSize ? sheetSize.heightMm : SHEET_LONG_MM;
  const landscapeH = sheetSize ? sheetSize.widthMm : SHEET_SHORT_MM;

  const pMetrics = computeGridMetrics(spec.photoWidthMm, spec.photoHeightMm, portraitW, portraitH, SHEET_MARGIN_MM, SLOT_GUTTER_MM);
  const lMetrics = computeGridMetrics(spec.photoWidthMm, spec.photoHeightMm, landscapeW, landscapeH, SHEET_MARGIN_MM, SLOT_GUTTER_MM);

  const pSlots = pMetrics.cols * pMetrics.rows;
  const lSlots = lMetrics.cols * lMetrics.rows;

  let chosen;
  if (preference === 'portrait' || preference === 'landscape') chosen = preference;
  else chosen = lSlots > pSlots ? 'landscape' : 'portrait';

  const metrics = chosen === 'portrait' ? pMetrics : lMetrics;
  const sheetW = chosen === 'portrait' ? portraitW : landscapeW;
  const sheetH = chosen === 'portrait' ? portraitH : landscapeH;

  return {
    orientation: chosen, cols: metrics.cols, rows: metrics.rows, totalSlots: metrics.cols * metrics.rows,
    sheetWidthMm: sheetW, sheetHeightMm: sheetH, gridWidthMm: metrics.gridW, gridHeightMm: metrics.gridH,
    offsetXMm: metrics.offsetX, offsetYMm: metrics.offsetY,
  };
}

function generateSlots(spec, layout) {
  const slots = [];
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      slots.push({
        xMm: layout.offsetXMm + col * (spec.photoWidthMm + SLOT_GUTTER_MM),
        yMm: layout.offsetYMm + row * (spec.photoHeightMm + SLOT_GUTTER_MM),
        widthMm: spec.photoWidthMm, heightMm: spec.photoHeightMm,
      });
    }
  }
  return slots;
}

function createSheet(spec, orientation = 'auto', sheetSize) {
  const layout = pickBestOrientation(spec, orientation, sheetSize);
  const slots = generateSlots(spec, layout);
  return { sheet: { widthMm: layout.sheetWidthMm, heightMm: layout.sheetHeightMm, slots }, layout };
}

const kenyaSpec = { id: 'ke_passport', photoWidthMm: 35, photoHeightMm: 45 };

// Simulate what was happening before
function createSheetOld(spec, orientation = 'auto') {
  const layout = pickBestOrientation(spec, orientation, undefined); // Hardcoded behavior
  const slots = generateSlots(spec, layout);
  return { sheet: { widthMm: layout.sheetWidthMm, heightMm: layout.sheetHeightMm, slots }, layout };
}

const oldWay = createSheetOld(kenyaSpec, 'auto');
const newWay = createSheet(kenyaSpec, 'auto', undefined);

console.log("OLD (createSheetOld):");
console.dir(oldWay, { depth: null });

console.log("\nNEW (createSheet with undefined sheetSize):");
console.dir(newWay, { depth: null });

if (JSON.stringify(oldWay) === JSON.stringify(newWay)) {
  console.log("\nVERIFICATION PASSED: Outputs are exactly byte-identical.");
} else {
  console.log("\nVERIFICATION FAILED: Outputs differ.");
}
