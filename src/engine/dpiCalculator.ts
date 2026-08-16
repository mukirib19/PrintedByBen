import type { Slot, ImageAsset, DpiStatus } from '../types';
import { PRINT_DPI } from '../data/constants';

/**
 * Computes the effective DPI for a populated slot, accounting for zoom.
 *
 * At zoom=1 (cover fit), the image is scaled so that its smallest dimension
 * exactly fills the slot. Zooming in (zoom > 1) means we use fewer source
 * pixels to fill the same physical area, reducing effective DPI.
 */
export function computeEffectiveDpi(
  slot: Slot,
  image: ImageAsset,
): DpiStatus {
  // Cover fit: scale at which image fills the slot
  const coverScaleW = slot.widthMm / ((image.naturalWidthPx / PRINT_DPI) * 25.4);
  const coverScaleH = slot.heightMm / ((image.naturalHeightPx / PRINT_DPI) * 25.4);
  const coverScale = Math.max(coverScaleW, coverScaleH);

  // Effective pixels at current zoom
  const effectiveWidthPx = image.naturalWidthPx / (coverScale * slot.crop.zoom);
  const effectiveHeightPx = image.naturalHeightPx / (coverScale * slot.crop.zoom);

  const widthDpi = (effectiveWidthPx / slot.widthMm) * 25.4;
  const heightDpi = (effectiveHeightPx / slot.heightMm) * 25.4;

  return {
    widthDpi: Math.round(widthDpi),
    heightDpi: Math.round(heightDpi),
    sufficient: widthDpi >= PRINT_DPI && heightDpi >= PRINT_DPI,
  };
}

/**
 * Returns the minimum effective DPI across both axes.
 */
export function getMinEffectiveDpi(slot: Slot, image: ImageAsset): number {
  const status = computeEffectiveDpi(slot, image);
  return Math.min(status.widthDpi, status.heightDpi);
}
