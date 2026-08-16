import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { WorksheetEditor } from '../components/WorksheetEditor';
import { UploadDropzone } from '../components/shared/UploadDropzone';
import { ExportDropdown } from '../components/shared/ExportDropdown';
import { UndoRedoControls } from '../components/shared/UndoRedoControls';
import { exportWorksheet } from '../engine/worksheetExport';
import type { WorksheetConfig } from '../types';

const TEMPLATES: Array<{ id: WorksheetConfig['layoutTemplate'], label: string }> = [
  { id: 'grid_classic', label: 'Grid Labels (Classic)' },
  { id: 'cascade', label: 'Cascade Row' },
  { id: 'two_row', label: 'Two-Row Centered' },
  { id: 'polaroid', label: 'Polaroid Grid' },
  { id: 'compact_list', label: 'Compact List' },
  { id: 'custom', label: 'Custom Grid (3 cols)' },
];

export function CbcPortfolioToolScreen() {
  const { state, dispatch } = useProject();
  const [selectedTemplate, setSelectedTemplate] = useState<WorksheetConfig['layoutTemplate']>('grid_classic');

  useEffect(() => {
    if (!state.present || state.present.templateId !== 'cbc_portfolio' || !state.present.worksheet) {
      dispatch({ 
        type: 'SET_WORKSHEET_TEMPLATE', 
        templateId: 'cbc_portfolio',
        layoutTemplate: 'grid_classic' 
      });
    }
  }, [state.present, dispatch]);

  useEffect(() => {
    if (state.present?.worksheet) {
      setSelectedTemplate(state.present.worksheet.layoutTemplate);
    }
  }, [state.present?.worksheet]);

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const template = e.target.value as WorksheetConfig['layoutTemplate'];
    setSelectedTemplate(template);
    dispatch({ 
      type: 'SET_WORKSHEET_TEMPLATE', 
      templateId: 'cbc_portfolio',
      layoutTemplate: template,
      customConfig: template === 'custom' ? { cols: 3, rows: 4, labelPosition: 'bottom' } : undefined
    });
  };

  const togglePageNumbering = () => {
    if (state.present?.worksheet) {
      dispatch({ 
        type: 'UPDATE_WORKSHEET_TEXT', 
        pageNumberingEnabled: !state.present.worksheet.pageNumberingEnabled 
      });
    }
  };

  const handleExport = async (format: 'pdf' | 'docx' | 'jpg' | 'webp' | 'svg') => {
    if (!state.present || !state.present.worksheet) return;
    const sheet = state.present.sheets[state.activeSheetIndex];
    const images = state.present.images;
    const worksheetConfig = state.present.worksheet;
    await exportWorksheet(format, sheet, images, worksheetConfig);
  };

  if (!state.present || state.present.templateId !== 'cbc_portfolio' || !state.present.worksheet) {
    return null;
  }

  const worksheet = state.present.worksheet;
  const sheet = state.present.sheets[state.activeSheetIndex];
  const populatedCount = sheet.slots.filter(s => s.imageId).length;
  const totalCount = sheet.slots.length;

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-slate-100 overflow-hidden relative">
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="inline-flex items-center justify-center p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-slate-500 hover:text-indigo-600 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
      </div>

      <main className="flex-1 p-0 flex relative overflow-hidden">
        <WorksheetEditor />
        <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur rounded-lg p-1 shadow-sm border border-slate-200 flex items-center">
           <UndoRedoControls />
        </div>
      </main>

      <aside className="w-full md:w-80 flex-shrink-0 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col z-10 shadow-sm max-h-screen">
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-8">
          
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Portfolio Builder</h2>
            <p className="text-sm text-slate-500 mb-4">Create labeled worksheets and portfolios.</p>
            
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Layout Template</label>
              <select
                value={selectedTemplate}
                onChange={handleTemplateChange}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-3 transition-all outline-none"
              >
                {TEMPLATES.map((tmpl) => (
                  <option key={tmpl.id} value={tmpl.id}>
                    {tmpl.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Upload Photos</label>
            <UploadDropzone showApplyToAllHint={false} />
          </div>

          <div className="mt-auto flex flex-col gap-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-3">
              <div className="flex justify-between items-center">
                 <span className="text-sm font-medium text-slate-700">Page Numbering</span>
                 <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={worksheet.pageNumberingEnabled} onChange={togglePageNumbering} />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-500"></div>
                 </label>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700">Slots filled</span>
                <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{populatedCount} / {totalCount}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <ExportDropdown 
                  onExport={handleExport} 
                  disabled={sheet.slots.filter(s => s.imageId).length === 0}
                />
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
