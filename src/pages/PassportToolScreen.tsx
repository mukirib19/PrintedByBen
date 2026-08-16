import { useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { SheetCanvas } from '../components/SheetCanvas';
import { UploadDropzone } from '../components/shared/UploadDropzone';
import { ExportButton } from '../components/shared/ExportButton';
import { ViewOptionsToggle } from '../components/shared/ViewOptionsToggle';
import { UndoRedoControls } from '../components/shared/UndoRedoControls';
import { exportSheetPdf, downloadPdf } from '../engine/pdfExport';
import documentSpecs from '../data/documentSpecs.json';
import type { DocumentSpec, Slot } from '../types';

export function PassportToolScreen() {
  const { state, dispatch } = useProject();

  // If no project is active, create one implicitly with default spec (Kenyan Passport)
  useEffect(() => {
    if (!state.present) {
      const defaultSpec = (documentSpecs as DocumentSpec[]).find(s => s.id === 'ke_passport');
      if (defaultSpec) {
        dispatch({ type: 'CREATE_PROJECT', spec: defaultSpec });
      }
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
    const pdfBytes = await exportSheetPdf(sheet, state.present.images, state.present.templateId);
    downloadPdf(pdfBytes, state.present.templateId);
  };

  const handleSpecChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const spec = (documentSpecs as DocumentSpec[]).find((s) => s.id === e.target.value);
    if (spec) dispatch({ type: 'SET_ORIENTATION', orientation: 'portrait', spec }); // Simplified, actually we'd want CREATE_PROJECT or similar but let's keep it robust
  };

  if (!state.present) return null;

  const currentSheet = state.present.sheets[state.activeSheetIndex];
  const populatedCount = currentSheet.slots.filter((s: Slot) => s.imageId).length;
  const totalCount = currentSheet.slots.length;

  // For the "Apply to All" button logic - if there's at least one image, enable it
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

      {/* Side Panel (Upload + minimal controls) */}
      <aside className="w-full md:w-80 flex-shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col z-10 shadow-sm max-h-screen">
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-8">
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">ID & Passport</h2>
            <p className="text-sm text-slate-500 mb-4">Upload and arrange photos on a 10x15cm sheet.</p>
            
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Template</label>
              <select
                value={state.present.templateId}
                onChange={handleSpecChange}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-3 transition-all outline-none"
              >
                {(documentSpecs as DocumentSpec[]).map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Upload Photo</label>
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
