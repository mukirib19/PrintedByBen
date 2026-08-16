import { useEffect, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { SheetCanvas } from '../components/SheetCanvas';
import { UploadDropzone } from '../components/shared/UploadDropzone';
import { ImageTray } from '../components/shared/ImageTray';
import { ExportButton } from '../components/shared/ExportButton';
import { ViewOptionsToggle } from '../components/shared/ViewOptionsToggle';
import { UndoRedoControls } from '../components/shared/UndoRedoControls';
import { exportSheetPdf, downloadPdf } from '../engine/pdfExport';
import type { Slot } from '../types';

const SHEET_SIZES = [
  { id: 'a4', label: 'A4 (210 × 297mm)', widthMm: 210, heightMm: 297 },
  { id: '4x6', label: '4 × 6 in (102 × 152mm)', widthMm: 101.6, heightMm: 152.4 },
  { id: '5x7', label: '5 × 7 in (127 × 178mm)', widthMm: 127, heightMm: 178 },
];

export function PhotoLayoutToolScreen() {
  const { state, dispatch } = useProject();
  const [selectedSizeId, setSelectedSizeId] = useState('a4');

  // Initialize Quadrant project if not active or if coming from another tool
  useEffect(() => {
    if (!state.present || state.present.templateId !== 'photo_layout') {
      const defaultSize = SHEET_SIZES[0];
      dispatch({ 
        type: 'CREATE_QUADRANT_PROJECT', 
        widthMm: defaultSize.widthMm, 
        heightMm: defaultSize.heightMm 
      });
    }
  }, [state.present, dispatch]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!state.activeSlotId || !state.present) return;
      const arrowKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (!arrowKeys.includes(e.key)) return;

      e.preventDefault();
      const sheet = state.present.sheets[state.activeSheetIndex];
      const slot = sheet?.slots.find((s: Slot) => s.id === state.activeSlotId);
      if (!slot || !slot.imageId) return;

      const step = e.shiftKey ? 5 : 1;
      let deltaXmm = 0; let deltaYmm = 0;

      switch (e.key) {
        case 'ArrowLeft': deltaXmm = -step; break;
        case 'ArrowRight': deltaXmm = step; break;
        case 'ArrowUp': deltaYmm = -step; break;
        case 'ArrowDown': deltaYmm = step; break;
      }

      dispatch({
        type: 'UPDATE_SLOT_CROP',
        slotId: slot.id,
        crop: {
          ...slot.crop,
          offsetXmm: slot.crop.offsetXmm + deltaXmm,
          offsetYmm: slot.crop.offsetYmm + deltaYmm,
        },
      });
    },
    [state.activeSlotId, state.present, state.activeSheetIndex, dispatch],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleExport = async () => {
    if (!state.present) return;
    const sheet = state.present.sheets[state.activeSheetIndex];
    const pdfBytes = await exportSheetPdf(sheet, state.present.images, state.present.templateId, state.borderVisible);
    downloadPdf(pdfBytes, state.present.templateId);
  };

  const handleSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sizeId = e.target.value;
    setSelectedSizeId(sizeId);
    const size = SHEET_SIZES.find(s => s.id === sizeId);
    if (size) {
      dispatch({ type: 'SET_SHEET_SIZE', widthMm: size.widthMm, heightMm: size.heightMm });
    }
  };

  if (!state.present || state.present.templateId !== 'photo_layout') return null;

  const currentSheet = state.present.sheets[state.activeSheetIndex];
  const populatedCount = currentSheet.slots.filter((s: Slot) => s.imageId).length;
  const totalCount = currentSheet.slots.length;

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-slate-900 overflow-hidden relative h-screen">
      {/* Back button layer */}
      <div className="absolute top-4 left-4 z-20">
        <Link 
          to="/" 
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl shadow-md border border-slate-700 backdrop-blur-sm transition-all text-xs font-semibold"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Hub</span>
        </Link>
      </div>

      {/* Editor Canvas Area */}
      <main className="flex-1 h-[55vh] md:h-full p-3 md:p-6 flex items-center justify-center relative overflow-hidden bg-slate-950/60">
        <SheetCanvas />
        <div className="absolute bottom-4 right-4 bg-slate-800/90 backdrop-blur rounded-xl p-1.5 shadow-lg border border-slate-700 flex items-center z-30">
          <UndoRedoControls />
        </div>
      </main>

      {/* Side Panel */}
      <aside className="w-full md:w-84 lg:w-96 flex-shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col z-20 shadow-xl max-h-[45vh] md:max-h-screen overflow-y-auto">
        <div className="p-5 md:p-6 flex-1 flex flex-col gap-6">
          
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-bold text-slate-900">Photo Layout (Quarters)</h2>
              <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">4-Grid Sheet</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Print 4 distinct photos in a clean, equidistant 2×2 quadrant layout.</p>
            
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Sheet Dimensions</label>
              <select
                value={selectedSizeId}
                onChange={handleSizeChange}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm font-medium rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 transition-all outline-none"
              >
                {SHEET_SIZES.map((size) => (
                  <option key={size.id} value={size.id}>
                    {size.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Upload Photos</label>
            <UploadDropzone showApplyToAllHint={false} />
          </div>

          {/* Image Library Tray */}
          <ImageTray />

          <div className="mt-auto flex flex-col gap-5 pt-2 border-t border-slate-100">
            <ViewOptionsToggle />

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-700">Grid Slots Filled</span>
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                {populatedCount} of {totalCount} slots
              </span>
            </div>

            <ExportButton 
              onExport={handleExport} 
              disabled={populatedCount === 0}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
