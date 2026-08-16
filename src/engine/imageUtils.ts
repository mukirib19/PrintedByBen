import { v4 as uuidv4 } from 'uuid';
import type { ImageAsset } from '../types';
import { MAX_IMAGE_LONG_EDGE_PX, IMAGE_QUALITY } from '../data/constants';

/**
 * Loads an image file, downscales to max 2000px long edge (JPEG q0.85),
 * and returns an ImageAsset with the data URL and natural dimensions.
 */
export async function processUploadedImage(file: File): Promise<ImageAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const { naturalWidth, naturalHeight } = img;
        const longEdge = Math.max(naturalWidth, naturalHeight);

        // If already within limits, use as-is
        if (longEdge <= MAX_IMAGE_LONG_EDGE_PX) {
          resolve({
            id: uuidv4(),
            dataUrl: reader.result as string,
            naturalWidthPx: naturalWidth,
            naturalHeightPx: naturalHeight,
          });
          return;
        }

        // Downscale
        const scale = MAX_IMAGE_LONG_EDGE_PX / longEdge;
        const newW = Math.round(naturalWidth * scale);
        const newH = Math.round(naturalHeight * scale);

        const canvas = document.createElement('canvas');
        canvas.width = newW;
        canvas.height = newH;
        const ctx = canvas.getContext('2d')!;

        // Use high-quality resampling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, newW, newH);

        const dataUrl = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);

        resolve({
          id: uuidv4(),
          dataUrl,
          naturalWidthPx: newW,
          naturalHeightPx: newH,
        });
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = reader.result as string;
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
