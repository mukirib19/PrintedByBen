import { useState } from 'react';
import { exportCv } from '../../engine/cvExport';
import type { CVConfig } from '../../types';
import type { DuplexFlipMode } from './DuplexCalibrationWizard';

interface DuplexPrintModalProps {
  format: 'pdf' | 'jpg' | 'webp' | 'svg';
  config: CVConfig;
  onClose: () => void;
  totalPages: number;
}

export function DuplexPrintModal({ format, config, onClose, totalPages }: DuplexPrintModalProps) {
  const [pass, setPass] = useState<'fronts' | 'backs'>('fronts');
  const [isExporting, setIsExporting] = useState(false);
  const [resumeIndex, setResumeIndex] = useState(0); // 0-based index of the physical sheet to resume from
  const [showResume, setShowResume] = useState(false);
  const [resumeInput, setResumeInput] = useState(1);

  const flipMode = (localStorage.getItem('printedbyben_duplex_calibration') || 'STANDARD_UPRIGHT') as DuplexFlipMode;

  const handleExport = async (currentPass: 'fronts' | 'backs') => {
    setIsExporting(true);
    try {
      await exportCv(format, config, { pass: currentPass, flipMode, resumeIndex });
      if (currentPass === 'fronts') {
        setPass('backs');
      } else {
        onClose();
      }
    } catch (e) {
      console.error(e);
      alert("Export failed.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleResume = () => {
    // Input is 1-based sheet number, convert to 0-based index
    // e.g. Sheet 6 -> resumeIndex 5.
    // This resets the flow to the 'fronts' pass for the remaining sheets.
    setResumeIndex(Math.max(0, resumeInput - 1));
    setPass('fronts');
    setShowResume(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">Duplex Print Flow</h2>
          {!isExporting && <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>}
        </div>

        <div className="p-6">
          {showResume ? (
            <div className="space-y-4">
              <h3 className="font-bold text-lg">Jam Recovery</h3>
              <p className="text-sm text-slate-600">
                If your printer jammed, throw away the jammed sheet and any sheets printed after it. 
                Enter the sheet number where the jam occurred, and we will restart the duplex flow from that sheet onwards.
              </p>
              <div className="flex gap-2 items-center">
                <label className="text-sm font-bold">Resume from Sheet N:</label>
                <input 
                  type="number" 
                  min={1} 
                  max={Math.ceil(totalPages / 2)}
                  value={resumeInput}
                  onChange={e => setResumeInput(parseInt(e.target.value) || 1)}
                  className="border rounded p-2 w-20 text-center"
                />
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setShowResume(false)} className="px-4 py-2 bg-slate-200 rounded font-bold text-slate-700 hover:bg-slate-300">Cancel</button>
                <button onClick={handleResume} className="px-4 py-2 bg-indigo-600 rounded font-bold text-white hover:bg-indigo-700">Set Resume Point</button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className={`flex-1 p-4 rounded-xl border-2 text-center transition-colors ${pass === 'fronts' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-slate-50 opacity-50'}`}>
                  <div className="font-bold text-lg mb-1">Pass 1: Fronts</div>
                  <div className="text-sm text-slate-500">Print odd pages</div>
                </div>
                <svg className="w-6 h-6 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                <div className={`flex-1 p-4 rounded-xl border-2 text-center transition-colors ${pass === 'backs' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-slate-50 opacity-50'}`}>
                  <div className="font-bold text-lg mb-1">Pass 2: Backs</div>
                  <div className="text-sm text-slate-500">Print even pages</div>
                </div>
              </div>

              {pass === 'fronts' && (
                <div className="space-y-4">
                  <p className="text-slate-600">
                    <strong>Step 1:</strong> Download and print the Fronts. 
                    {resumeIndex > 0 && <span className="text-amber-600 ml-1">Resuming from physical sheet {resumeIndex + 1}.</span>}
                  </p>
                  <button 
                    onClick={() => handleExport('fronts')}
                    disabled={isExporting}
                    className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {isExporting ? 'Generating...' : 'Download Fronts'}
                  </button>
                </div>
              )}

              {pass === 'backs' && (
                <div className="space-y-4">
                  <p className="text-slate-600">
                    <strong>Step 2:</strong> Wait for the Fronts to finish printing. Take the printed stack, flip it according to your printer's tray, and reinsert it.
                  </p>
                  <button 
                    onClick={() => handleExport('backs')}
                    disabled={isExporting}
                    className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {isExporting ? 'Generating...' : 'Download Backs'}
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                <button 
                  onClick={() => setShowResume(true)} 
                  className="text-sm text-amber-600 font-bold hover:underline"
                >
                  Jam Recovery
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
