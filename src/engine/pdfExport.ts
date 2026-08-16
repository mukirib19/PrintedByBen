import type { Sheet, ImageAsset, CropTransform } from '../types';
import { mmToPt, PRINT_DPI } from '../data/constants';

/**
 * Renders a cropped/zoomed/rotated image region to an offscreen canvas
 * at the target print DPI. Returns the canvas as a PNG ArrayBuffer.
 */
async function renderCroppedSlotImage(
  image: ImageAsset,
  slotWidthMm: number,
  slotHeightMm: number,
  crop: CropTransform,
): Promise<ArrayBuffer> {
  // Target output size in pixels at 300 DPI
  const targetWidthPx = Math.round((slotWidthMm / 25.4) * PRINT_DPI);
  const targetHeightPx = Math.round((slotHeightMm / 25.4) * PRINT_DPI);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidthPx;
  canvas.height = targetHeightPx;
  const ctx = canvas.getContext('2d')!;

  // Load the image
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load image for PDF export'));
    img.src = image.dataUrl;
  });

  // Cover-fit scale at 300 DPI resolution
  const coverScale = Math.max(
    targetWidthPx / img.naturalWidth,
    targetHeightPx / img.naturalHeight,
  );

  // Apply zoom on top of cover scale
  const finalScale = coverScale * crop.zoom;

  // Convert mm offsets to pixels at 300 DPI
  const offsetXPx = (crop.offsetXmm / 25.4) * PRINT_DPI;
  const offsetYPx = (crop.offsetYmm / 25.4) * PRINT_DPI;

  // Image dimensions at final scale
  const renderedW = img.naturalWidth * finalScale;
  const renderedH = img.naturalHeight * finalScale;

  // Centre position (before offset)
  const cx = (targetWidthPx - renderedW) / 2;
  const cy = (targetHeightPx - renderedH) / 2;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidthPx, targetHeightPx);

  if (crop.rotationDeg !== 0) {
    ctx.save();
    ctx.translate(targetWidthPx / 2, targetHeightPx / 2);
    ctx.rotate((crop.rotationDeg * Math.PI) / 180);
    ctx.translate(-targetWidthPx / 2, -targetHeightPx / 2);
    ctx.drawImage(img, cx + offsetXPx, cy + offsetYPx, renderedW, renderedH);
    ctx.restore();
  } else {
    ctx.drawImage(img, cx + offsetXPx, cy + offsetYPx, renderedW, renderedH);
  }

  // Export as PNG ArrayBuffer
  return new Promise<ArrayBuffer>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Canvas export failed'));
        blob.arrayBuffer().then((buf) => resolve(buf));
      },
      'image/png',
    );
  });
}

/**
 * Exports a single Sheet as a print-ready PDF.
 *
 * Page size is exactly the sheet's mm dimensions (100×150 or 150×100).
 * Each slot's cropped image is placed at its mm position.
 * No fit-to-page scaling is ever applied.
 */
export async function exportSheetPdf(
  sheet: Sheet,
  images: ImageAsset[],
  _specId: string,
  drawBorders: boolean = false,
): Promise<Uint8Array> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();

  const pageWidthPt = mmToPt(sheet.widthMm);
  const pageHeightPt = mmToPt(sheet.heightMm);
  const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

  // Place each populated slot
  for (const slot of sheet.slots) {
    if (!slot.imageId) continue;

    const image = images.find((img) => img.id === slot.imageId);
    if (!image) continue;

    // Render the cropped image at 300 DPI
    const croppedPngBuffer = await renderCroppedSlotImage(
      image,
      slot.widthMm,
      slot.heightMm,
      slot.crop,
    );

    // Embed into PDF
    const pdfImage = await pdfDoc.embedPng(croppedPngBuffer);

    // Position in PDF points (origin = bottom-left)
    const xPt = mmToPt(slot.xMm);
    const yPt = pageHeightPt - mmToPt(slot.yMm) - mmToPt(slot.heightMm);

    page.drawImage(pdfImage, {
      x: xPt,
      y: yPt,
      width: mmToPt(slot.widthMm),
      height: mmToPt(slot.heightMm),
    });

    if (drawBorders) {
      page.drawRectangle({
        x: xPt,
        y: yPt,
        width: mmToPt(slot.widthMm),
        height: mmToPt(slot.heightMm),
        borderColor: rgb(0, 0, 0),
        borderWidth: 0.5,
      });
    }
  }

  return pdfDoc.save();
}

/**
 * Triggers a browser download of the exported PDF.
 */
export function downloadPdf(pdfBytes: Uint8Array, specId: string): void {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `${specId}-${timestamp}.pdf`;

  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
