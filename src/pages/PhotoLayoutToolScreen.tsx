import { useEffect, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { SheetCanvas } from '../components/SheetCanvas';
import { UploadDropzone } from '../components/shared/UploadDropzone';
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
    // We pass borderVisible down to the export layer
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
    <div className="flex-1 flex flex-col md:flex-row bg-slate-100 overflow-hidden relative">
      {/* Back button layer */}
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="inline-flex items-center justify-center p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-slate-500 hover:text-indigo-600 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
      </div>

      {/* Editor Canvas */}
      <main className="flex-1 p-4 md:p-8 flex items-center justify-center relative overflow-hidden">
        <SheetCanvas />
        <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur rounded-lg p-1 shadow-sm border border-slate-200 flex items-center">
           <UndoRedoControls />
        </div>
      </main>

      {/* Side Panel */}
      <aside className="w-full md:w-80 flex-shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col z-10 shadow-sm max-h-screen">
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-8">
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Photo Layout</h2>
            <p className="text-sm text-slate-500 mb-4">Print 4 different photos in a perfect grid.</p>
            
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Sheet Size</label>
              <select
                value={selectedSizeId}
                onChange={handleSizeChange}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-3 transition-all outline-none"
              >
                {SHEET_SIZES.map((size) => (
                  <option key={size.id} value={size.id}>
                    {size.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Upload Photos</label>
            <UploadDropzone showApplyToAllHint={false} />
          </div>

          <div className="mt-auto flex flex-col gap-6">
            <ViewOptionsToggle />

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
               <div className="flex justify-between items-center mb-1">
                 <span className="text-sm font-medium text-slate-700">Slots filled</span>
                 <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{populatedCount} / {totalCount}</span>
               </div>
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
