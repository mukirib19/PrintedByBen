export interface CropTransform {
  offsetXmm: number;   // crop offset within the slot, in mm
  offsetYmm: number;
  zoom: number;         // 1.0 = fit slot exactly (cover), >1 = zoomed in
  rotationDeg: number;
}

export interface Slot {
  id: string;
  xMm: number;          // position within the sheet
  yMm: number;
  widthMm: number;
  heightMm: number;
  imageId: string | null;   // references an uploaded image asset
  crop: CropTransform;
  locked: boolean;
  
  // NEW: The editable text beneath/beside the image.
  // Note: mm-coordinates (xMm, yMm, widthMm, heightMm) are ignored/unused 
  // in flow-based Worksheet layouts. They are set to 0.
  label?: string;
}

export interface Sheet {
  id: string;
  widthMm: number;       // 100 or 150 depending on orientation
  heightMm: number;      // 150 or 100 depending on orientation
  slots: Slot[];
}

export interface ImageAsset {
  id: string;
  dataUrl: string;       // base64 (downscaled to max 2000px long edge)
  naturalWidthPx: number;
  naturalHeightPx: number;
}

export interface DocumentSpec {
  id: string;
  label: string;
  photoWidthMm: number;
  photoHeightMm: number;
  headHeightPctRange: [number, number];
  background: 'white' | 'light-grey' | 'light-blue';
  orientationPreference?: 'portrait' | 'landscape' | 'auto';
}

export type SheetOrientation = 'portrait' | 'landscape';

export interface LayoutResult {
  orientation: SheetOrientation;
  cols: number;
  rows: number;
  totalSlots: number;
  sheetWidthMm: number;
  sheetHeightMm: number;
  gridWidthMm: number;
  gridHeightMm: number;
  offsetXMm: number;
  offsetYMm: number;
}

export interface WorksheetConfig {
  headerText: string;
  subheaderText: string;
  pageNumberingEnabled: boolean;
  layoutTemplate: 'grid_classic' | 'cascade' | 'two_row' | 'custom' | 'polaroid' | 'compact_list';
  customConfig?: {
    rows: number;
    cols: number;
    labelPosition: 'bottom' | 'left' | 'right';
  };
}

export interface CVConfig {
  contactInfo: {
    fullName: string;
    phoneNumber: string;
    email: string;
    linkedIn: string;
    portfolio: string;
    github: string;
  };
  role: string;
  personalProfile: string;
  languages: string[];
  skills: string[];
  hobbies: string[];
  education: CVEducationEntry[];
  experience: CVExperienceEntry[];
}

export interface CVEducationEntry {
  id: string;
  school: string;
  qualification: string;
  period: string;
  referee: string;
}

export interface CVExperienceEntry {
  id: string;
  organization: string;
  role: string;
  period: string;
  referees: string;
  duties: string;
}

export interface Project {
  id: string;
  templateId: string;     // which DocumentSpec was used
  sheets: Sheet[];
  images: ImageAsset[];
  orientation: SheetOrientation;
  worksheet?: WorksheetConfig; // NEW: Only populated for Worksheet builders
  cvConfig?: CVConfig;
  createdAt: string;
  updatedAt: string;
}

export interface DpiStatus {
  widthDpi: number;
  heightDpi: number;
  sufficient: boolean;
}
