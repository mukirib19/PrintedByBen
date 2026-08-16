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
import documentSpecs from '../data/documentSpecs.json';
import type { Slot, DocumentSpec } from '../types';

const SHEET_SIZES = [
  { id: '10x15', label: '10x15cm Photo Paper (2 ID Cards)', widthMm: 100, heightMm: 150, slotCount: 2 },
  { id: 'a4', label: 'A4 Standard Paper (10 ID Cards)', widthMm: 210, heightMm: 297, slotCount: 10 },
];

export function NationalIdToolScreen() {
  const { state, dispatch } = useProject();
  const [selectedSizeId, setSelectedSizeId] = useState('10x15');

  const spec = (documentSpecs as DocumentSpec[]).find(s => s.id === 'iso_id_card')!;

  // Initialize ISO ID Card project if not active
  useEffect(() => {
    if (!state.present || state.present.templateId !== 'iso_id_card') {
      const defaultSize = SHEET_SIZES[0];
      dispatch({ 
        type: 'SET_ID_SHEET_SIZE', 
        widthMm: defaultSize.widthMm, 
        heightMm: defaultSize.heightMm,
        spec
      });
    }
  }, [state.present, dispatch, spec]);

  // Keep selectedSizeId synced with project
  useEffect(() => {
    if (state.present) {
      const sheet = state.present.sheets[state.activeSheetIndex];
      if (sheet) {
        if (Math.abs(sheet.widthMm - 210) < 1) {
          setSelectedSizeId('a4');
        } else {
          setSelectedSizeId('10x15');
        }
      }
    }
  }, [state.present, state.activeSheetIndex]);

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
    if (!state.present) return;
    
    const sizeId = e.target.value;
    const newSize = SHEET_SIZES.find(s => s.id === sizeId);
    if (!newSize) return;

    const oldSheet = state.present.sheets[state.activeSheetIndex];
    const populatedCount = oldSheet.slots.filter((s: Slot) => s.imageId).length;
    
    if (populatedCount > newSize.slotCount) {
      const confirm = window.confirm(`Switching sheet size will truncate ${populatedCount - newSize.slotCount} cards — continue?`);
      if (!confirm) return;
    }

    dispatch({ 
      type: 'SET_ID_SHEET_SIZE', 
      widthMm: newSize.widthMm, 
      heightMm: newSize.heightMm,
      spec
    });
  };

  if (!state.present || state.present.templateId !== 'iso_id_card') return null;

  const currentSheet = state.present.sheets[state.activeSheetIndex];
  const populatedCount = currentSheet.slots.filter((s: Slot) => s.imageId).length;
  const totalCount = currentSheet.slots.length;

  const firstPopulatedSlot = currentSheet.slots.find((s: Slot) => s.imageId);
  const canApplyToAll = !!firstPopulatedSlot;

  const handleApplyToAll = () => {
    if (firstPopulatedSlot) {
      dispatch({ type: 'APPLY_TO_ALL', sourceSlotId: firstPopulatedSlot.id });
    }
  };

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

      {/* Side Panel Controls */}
      <aside className="w-full md:w-84 lg:w-96 flex-shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col z-20 shadow-xl max-h-[45vh] md:max-h-screen overflow-y-auto">
        <div className="p-5 md:p-6 flex-1 flex flex-col gap-6">
          
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-bold text-slate-900">National ID Card</h2>
              <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">85.6×54mm</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Print exact ISO/IEC 7810 ID card dimensions on photo paper or A4.</p>
            
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Print Paper Size</label>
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

            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Upload ID Photos</label>
            <UploadDropzone showApplyToAllHint={true} />
          </div>

          {/* Image Library Tray */}
          <ImageTray />

          <div className="mt-auto flex flex-col gap-5 pt-2 border-t border-slate-100">
            <ViewOptionsToggle />

            {/* Quick Fill Status */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-xs font-semibold text-slate-700">Slots filled</span>
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                  {populatedCount} of {totalCount} slots
                </span>
              </div>
              
              <button
                onClick={handleApplyToAll}
                disabled={!canApplyToAll}
                className="w-full py-2 px-3 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 shadow-sm"
              >
                <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Fill all slots with 1st photo
              </button>
            </div>

            {/* Export Section */}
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
