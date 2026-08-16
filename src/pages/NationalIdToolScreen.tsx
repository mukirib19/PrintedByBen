import { useEffect, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { SheetCanvas } from '../components/SheetCanvas';
import { UploadDropzone } from '../components/shared/UploadDropzone';
import { ExportButton } from '../components/shared/ExportButton';
import { ViewOptionsToggle } from '../components/shared/ViewOptionsToggle';
import { UndoRedoControls } from '../components/shared/UndoRedoControls';
import { exportSheetPdf, downloadPdf } from '../engine/pdfExport';
import documentSpecs from '../data/documentSpecs.json';
import type { Slot, DocumentSpec } from '../types';

const SHEET_SIZES = [
  { id: '10x15', label: '10x15cm (Standard Photo Paper)', widthMm: 100, heightMm: 150, slotCount: 2 },
  { id: 'a4', label: 'A4 (210x297mm)', widthMm: 210, heightMm: 297, slotCount: 10 },
];

export function NationalIdToolScreen() {
  const { state, dispatch } = useProject();
  const [selectedSizeId, setSelectedSizeId] = useState('10x15');

  const spec = (documentSpecs as DocumentSpec[]).find(s => s.id === 'iso_id_card')!;

  // Initialize ISO ID Card project if not active
  useEffect(() => {
    if (!state.present || state.present.templateId !== 'iso_id_card') {
      const defaultSize = SHEET_SIZES[0];
      // We also want to ensure cut guides default to ON (they are in initial state, 
      // but in case it was toggled off in another tool, we could toggle it on, 
      // but state.cutGuidesVisible is global. Let's just create the project)
      dispatch({ 
        type: 'SET_ID_SHEET_SIZE', 
        widthMm: defaultSize.widthMm, 
        heightMm: defaultSize.heightMm,
        spec
      });
    }
  }, [state.present, dispatch, spec]);

  // Keep selectedSizeId synced with the actual project sheet size
  // in case of undo/redo or loading from history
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
      const confirm = window.confirm(`Switching will remove images from ${populatedCount - newSize.slotCount} slots — continue?`);
      if (!confirm) {
        return; // User cancelled, do not update state
      }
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
            <h2 className="text-xl font-bold text-slate-900 mb-1">National ID Card</h2>
            <p className="text-sm text-slate-500 mb-4">Print physical ISO ID cards (85.6×54mm).</p>
            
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
            <UploadDropzone showApplyToAllHint={true} />
          </div>

          <div className="mt-auto flex flex-col gap-6">
            <ViewOptionsToggle />

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
               <div className="flex justify-between items-center mb-3">
                 <span className="text-sm font-medium text-slate-700">Slots filled</span>
                 <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{populatedCount} / {totalCount}</span>
               </div>
               
               <button
                 onClick={handleApplyToAll}
                 disabled={!canApplyToAll}
                 className="w-full py-2 px-4 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
               >
                 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                 </svg>
                 Fill all slots
               </button>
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
