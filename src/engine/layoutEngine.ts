import { v4 as uuidv4 } from 'uuid';
import type { DocumentSpec, Slot, Sheet, CropTransform, LayoutResult, SheetOrientation } from '../types';
import {
  SHEET_SHORT_MM,
  SHEET_LONG_MM,
  SHEET_MARGIN_MM,
  SLOT_GUTTER_MM,
} from '../data/constants';

/**
 * Creates a default (identity) crop transform.
 */
export function createDefaultCrop(): CropTransform {
  return {
    offsetXmm: 0,
    offsetYmm: 0,
    zoom: 1.0,
    rotationDeg: 0,
  };
}

/**
 * Computes how many slots of `photoW × photoH` fit in a `sheetW × sheetH` area
 * with the given margin and gutter.  Returns full layout metrics.
 */
export function computeGridMetrics(
  photoW: number,
  photoH: number,
  sheetW: number,
  sheetH: number,
  margin: number,
  gutter: number,
): { cols: number; rows: number; gridW: number; gridH: number; offsetX: number; offsetY: number } {
  const usableW = sheetW - 2 * margin;
  const usableH = sheetH - 2 * margin;

  const cols = Math.max(0, Math.floor((usableW + gutter) / (photoW + gutter)));
  const rows = Math.max(0, Math.floor((usableH + gutter) / (photoH + gutter)));

  const gridW = cols * photoW + Math.max(0, cols - 1) * gutter;
  const gridH = rows * photoH + Math.max(0, rows - 1) * gutter;

  // Centre the grid within the sheet
  const offsetX = (sheetW - gridW) / 2;
  const offsetY = (sheetH - gridH) / 2;

  return { cols, rows, gridW, gridH, offsetX, offsetY };
}

/**
 * Picks the best orientation (portrait vs landscape) for the given spec.
 * Returns a LayoutResult with the chosen orientation's metrics.
 */
export function pickBestOrientation(
  spec: DocumentSpec,
  preference: SheetOrientation | 'auto' = 'auto',
  sheetSize?: { widthMm: number; heightMm: number }
): LayoutResult {
  const portraitW = sheetSize ? sheetSize.widthMm : SHEET_SHORT_MM;
  const portraitH = sheetSize ? sheetSize.heightMm : SHEET_LONG_MM;
  const landscapeW = sheetSize ? sheetSize.heightMm : SHEET_LONG_MM; // if overriding, long side is height in portrait, so width in landscape
  const landscapeH = sheetSize ? sheetSize.widthMm : SHEET_SHORT_MM;

  const pMetrics = computeGridMetrics(
    spec.photoWidthMm, spec.photoHeightMm,
    portraitW, portraitH,
    SHEET_MARGIN_MM, SLOT_GUTTER_MM,
  );
  const lMetrics = computeGridMetrics(
    spec.photoWidthMm, spec.photoHeightMm,
    landscapeW, landscapeH,
    SHEET_MARGIN_MM, SLOT_GUTTER_MM,
  );

  const pSlots = pMetrics.cols * pMetrics.rows;
  const lSlots = lMetrics.cols * lMetrics.rows;

  let chosen: SheetOrientation;
  if (preference === 'portrait' || preference === 'landscape') {
    chosen = preference;
  } else {
    // auto: pick whichever yields more slots; portrait wins ties
    chosen = lSlots > pSlots ? 'landscape' : 'portrait';
  }

  const metrics = chosen === 'portrait' ? pMetrics : lMetrics;
  const sheetW = chosen === 'portrait' ? portraitW : landscapeW;
  const sheetH = chosen === 'portrait' ? portraitH : landscapeH;

  return {
    orientation: chosen,
    cols: metrics.cols,
    rows: metrics.rows,
    totalSlots: metrics.cols * metrics.rows,
    sheetWidthMm: sheetW,
    sheetHeightMm: sheetH,
    gridWidthMm: metrics.gridW,
    gridHeightMm: metrics.gridH,
    offsetXMm: metrics.offsetX,
    offsetYMm: metrics.offsetY,
  };
}

/**
 * Generates Slot objects in a grid, centred on the sheet.
 */
export function generateSlots(
  spec: DocumentSpec,
  layout: LayoutResult,
): Slot[] {
  const slots: Slot[] = [];

  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      const xMm = layout.offsetXMm + col * (spec.photoWidthMm + SLOT_GUTTER_MM);
      const yMm = layout.offsetYMm + row * (spec.photoHeightMm + SLOT_GUTTER_MM);

      slots.push({
        id: uuidv4(),
        xMm,
        yMm,
        widthMm: spec.photoWidthMm,
        heightMm: spec.photoHeightMm,
        imageId: null,
        crop: createDefaultCrop(),
        locked: false,
      });
    }
  }

  return slots;
}

/**
 * Creates a fully populated Sheet from a DocumentSpec.
 */
export function createSheet(
  spec: DocumentSpec,
  orientation: SheetOrientation | 'auto' = 'auto',
  sheetSize?: { widthMm: number; heightMm: number }
): { sheet: Sheet; layout: LayoutResult } {
  const layout = pickBestOrientation(spec, orientation, sheetSize);
  const slots = generateSlots(spec, layout);

  const sheet: Sheet = {
    id: uuidv4(),
    widthMm: layout.sheetWidthMm,
    heightMm: layout.sheetHeightMm,
    slots,
  };

  return { sheet, layout };
}

/**
 * Creates a strictly 2x2 quadrant layout for Photo Layout tool
 */
export function createQuadrantSheet(
  sheetWidthMm: number,
  sheetHeightMm: number,
  marginMm: number = 3,
  gutterMm: number = 3
): { sheet: Sheet; layout: LayoutResult } {
  const usableW = sheetWidthMm - 2 * marginMm;
  const usableH = sheetHeightMm - 2 * marginMm;

  const photoW = (usableW - gutterMm) / 2;
  const photoH = (usableH - gutterMm) / 2;

  const layout: LayoutResult = {
    orientation: sheetWidthMm > sheetHeightMm ? 'landscape' : 'portrait',
    cols: 2,
    rows: 2,
    totalSlots: 4,
    sheetWidthMm: sheetWidthMm,
    sheetHeightMm: sheetHeightMm,
    gridWidthMm: usableW,
    gridHeightMm: usableH,
    offsetXMm: marginMm,
    offsetYMm: marginMm,
  };

  const slots: Slot[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      slots.push({
        id: uuidv4(),
        xMm: layout.offsetXMm + col * (photoW + gutterMm),
        yMm: layout.offsetYMm + row * (photoH + gutterMm),
        widthMm: photoW,
        heightMm: photoH,
        imageId: null,
        crop: createDefaultCrop(),
        locked: false,
      });
    }
  }

  const sheet: Sheet = {
    id: uuidv4(),
    widthMm: sheetWidthMm,
    heightMm: sheetHeightMm,
    slots,
  };

  return { sheet, layout };
}
