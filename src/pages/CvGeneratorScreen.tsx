import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../state/ProjectContext';
import { CvEditor } from '../components/cv/CvEditor';
import { CvPreview } from '../components/cv/CvPreview';
import { CustomTemplateView } from '../components/cv/CustomTemplateView';
import { UndoRedoControls } from '../components/shared/UndoRedoControls';
import { PrintHelper } from '../components/shared/PrintHelper';
import { DuplexCalibrationWizard } from '../components/shared/DuplexCalibrationWizard';
import type { DuplexFlipMode } from '../components/shared/DuplexCalibrationWizard';
import { DuplexPrintModal } from '../components/shared/DuplexPrintModal';
import { exportCv } from '../engine/cvExport';

export function CvGeneratorScreen() {
  const { state, dispatch } = useProject();
  const [activeTab, setActiveTab] = useState<'preview' | 'custom'>('preview');
  
  const [exportFormat, setExportFormat] = useState<'pdf' | 'docx' | 'jpg' | 'webp' | 'svg'>('pdf');
  const [isDuplex, setIsDuplex] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const [showDuplexModal, setShowDuplexModal] = useState(false);
  const [totalPages, setTotalPages] = useState(1);

  // Measure pages periodically since CvPreview mutates the DOM
  useEffect(() => {
    const interval = setInterval(() => {
      const pages = document.querySelectorAll('.cv-page');
      if (pages.length > 0) setTotalPages(pages.length);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!state.present || state.present.templateId !== 'cv_generator' || !state.present.cvConfig) {
      dispatch({ type: 'SET_CV_TEMPLATE' });
    }
  }, [state.present, dispatch]);

  const handleExportClick = () => {
    if (!state.present?.cvConfig) return;
    
    if (isDuplex && exportFormat !== 'docx' && totalPages > 1) {
      const savedMode = localStorage.getItem('printedbyben_duplex_calibration');
      if (!savedMode) {
        setShowCalibration(true);
      } else {
        setShowDuplexModal(true);
      }
    } else {
      exportCv(exportFormat, state.present.cvConfig);
    }
  };

  const handleCalibrationComplete = (_mode: DuplexFlipMode) => {
    setShowCalibration(false);
    setShowDuplexModal(true);
  };

  if (!state.present || state.present.templateId !== 'cv_generator' || !state.present.cvConfig) {
    return null;
  }

  const cvConfig = state.present.cvConfig;
  const isExportDisabled = !cvConfig.contactInfo.fullName && !cvConfig.role;

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-slate-100 overflow-hidden relative">
      <div className="absolute top-4 left-4 z-20">
        <Link to="/" className="inline-flex items-center justify-center p-2 bg-white rounded-lg shadow-sm border border-slate-200 text-slate-500 hover:text-indigo-600 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
      </div>

      <aside className="w-full md:w-[400px] flex-shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col z-10 shadow-sm max-h-[50vh] md:max-h-screen">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-1">CV Generator</h2>
          <p className="text-sm text-slate-500">Build and export a professional resume.</p>
        </div>
        <CvEditor />
        <div className="p-6 border-t border-slate-200 bg-slate-50 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-bold text-slate-700">Export Format</label>
            <select 
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as any)}
              className="w-full p-3 rounded-lg border border-slate-300 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="pdf">Printable PDF</option>
              <option value="docx">Word Document (.docx)</option>
              <option value="jpg">Image Archive (.zip of JPGs)</option>
              <option value="webp">Image Archive (.zip of WEBPs)</option>
              <option value="svg">Vector Archive (.zip of SVGs)</option>
            </select>
          </div>

          {exportFormat !== 'docx' && totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 shadow-sm">
              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isDuplex} 
                  onChange={(e) => setIsDuplex(e.target.checked)}
                  className="w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <span className="text-sm font-bold text-slate-700">Duplex Printing</span>
              </label>
              {isDuplex && (
                <button onClick={() => setShowCalibration(true)} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline">
                  Recalibrate
                </button>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button 
              onClick={handleExportClick}
              disabled={isExportDisabled}
              className="flex-1 py-4 px-6 bg-indigo-600 text-white font-bold rounded-xl shadow-md hover:bg-indigo-700 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Export CV
            </button>
            <PrintHelper isDuplex={isDuplex && exportFormat !== 'docx' && totalPages > 1} />
          </div>
          
          <div className="text-xs text-center text-slate-500 italic">
            JPG/WEBP/SVG exports will download as a .zip for multi-page CVs.
          </div>
        </div>
      </aside>

      <main className="flex-1 p-0 flex flex-col relative overflow-hidden bg-slate-200 h-[50vh] md:h-auto">
        <div className="flex bg-slate-100 border-b border-slate-200 px-4">
          <button 
            className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'preview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('preview')}
          >
            Built-in Preview
          </button>
          <button 
            className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'custom' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('custom')}
          >
            Custom Word Template
          </button>
        </div>
        
        <div className="flex-1 relative overflow-hidden flex">
          {activeTab === 'preview' ? <CvPreview /> : <CustomTemplateView />}
        </div>
        
        {activeTab === 'preview' && (
          <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur rounded-lg p-1 shadow-sm border border-slate-200 flex items-center">
             <UndoRedoControls />
          </div>
        )}
      </main>

      {showCalibration && (
        <DuplexCalibrationWizard 
          onComplete={handleCalibrationComplete}
          onCancel={() => setShowCalibration(false)}
        />
      )}

      {showDuplexModal && state.present.cvConfig && (
        <DuplexPrintModal 
          format={exportFormat as any}
          config={state.present.cvConfig}
          onClose={() => setShowDuplexModal(false)}
          totalPages={totalPages}
        />
      )}
    </div>
  );
}
