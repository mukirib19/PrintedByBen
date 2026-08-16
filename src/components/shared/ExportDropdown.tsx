import { useState, useRef, useEffect } from 'react';
import { PrintHelper } from './PrintHelper';

interface ExportDropdownProps {
  onExport: (format: 'pdf' | 'docx' | 'jpg' | 'webp' | 'svg') => void;
  disabled: boolean;
}

export function ExportDropdown({ onExport, disabled }: ExportDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex gap-2">
      <div className="relative flex-1" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full py-4 px-6 bg-indigo-600 text-white font-bold rounded-xl shadow-md hover:bg-indigo-700 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
      >
        Export Worksheet
        <svg className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && !disabled && (
        <div className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden z-50 transform origin-bottom animate-in fade-in slide-in-from-bottom-2">
          <div className="p-2 space-y-1">
            <button onClick={() => { setIsOpen(false); onExport('pdf'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs">PDF</div>
              <div>
                <div className="font-semibold text-slate-800">Printable PDF</div>
                <div className="text-xs text-slate-500">Selectable text, high quality</div>
              </div>
            </button>
            <button onClick={() => { setIsOpen(false); onExport('docx'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">DOC</div>
              <div>
                <div className="font-semibold text-slate-800">Word Document</div>
                <div className="text-xs text-slate-500">Fully editable layout</div>
              </div>
            </button>
            <button onClick={() => { setIsOpen(false); onExport('jpg'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-yellow-50 text-yellow-600 flex items-center justify-center font-bold text-xs">JPG</div>
              <div>
                <div className="font-semibold text-slate-800">Image (JPG)</div>
                <div className="text-xs text-slate-500">Standard picture format</div>
              </div>
            </button>
            <button onClick={() => { setIsOpen(false); onExport('webp'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">WEBP</div>
              <div>
                <div className="font-semibold text-slate-800">Image (WEBP)</div>
                <div className="text-xs text-slate-500">High quality, small size</div>
              </div>
            </button>
            <button onClick={() => { setIsOpen(false); onExport('svg'); }} className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-lg flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xs">SVG</div>
              <div>
                <div className="font-semibold text-slate-800">Vector SVG</div>
                <div className="text-xs text-slate-500">Web-friendly markup</div>
              </div>
            </button>
          </div>
        </div>
        )}
      </div>
      <PrintHelper />
    </div>
  );
}
