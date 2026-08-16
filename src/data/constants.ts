// ── Sheet geometry ──────────────────────────────────────────────
export const SHEET_SHORT_MM = 100;
export const SHEET_LONG_MM = 150;
export const SHEET_MARGIN_MM = 3;
export const SLOT_GUTTER_MM = 2;

// ── Conversion constants ───────────────────────────────────────
export const SCREEN_PX_PER_MM = 3.78;   // 96 DPI screen reference
export const PDF_PT_PER_MM = 72 / 25.4; // 2.834645669... PDF points per mm
export const PRINT_DPI = 300;           // target print resolution

// ── Conversion helpers ─────────────────────────────────────────
export const mmToPx = (mm: number): number => mm * SCREEN_PX_PER_MM;
export const pxToMm = (px: number): number => px / SCREEN_PX_PER_MM;
export const mmToPt = (mm: number): number => mm * PDF_PT_PER_MM;

// ── Image upload constraints ───────────────────────────────────
export const MAX_IMAGE_LONG_EDGE_PX = 2000;
export const IMAGE_QUALITY = 0.85; // JPEG quality for downscaled images

// ── localStorage keys ──────────────────────────────────────────
export const STORAGE_KEY = 'printedbyben_project_v1';

// ── Zoom limits ────────────────────────────────────────────────
export const MIN_ZOOM = 1.0;  // cover fit (no empty gaps)
export const MAX_ZOOM = 5.0;
