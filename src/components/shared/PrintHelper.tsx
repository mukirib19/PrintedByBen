import { useState, useRef, useEffect } from 'react';

interface PrintHelperProps {
  isDuplex?: boolean;
}

export function PrintHelper({ isDuplex = false }: PrintHelperProps) {
  const [showHelper, setShowHelper] = useState(false);
  const helperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (helperRef.current && !helperRef.current.contains(e.target as Node)) {
        setShowHelper(false);
      }
    };
    if (showHelper) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showHelper]);

  return (
    <div className="relative" ref={helperRef}>
      <button
        onClick={() => setShowHelper(!showHelper)}
        className={`p-3 rounded-xl border transition-colors flex-shrink-0 flex items-center justify-center ${
          showHelper 
            ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
            : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50'
        }`}
        aria-label="How to print this"
        title="Print Settings Guide"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>

      {showHelper && (
        <div className="absolute bottom-full right-0 mb-2 w-64 p-4 bg-slate-800 text-slate-100 rounded-xl shadow-lg text-sm z-50">
          <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Crucial Print Settings
          </h4>
          <ul className="space-y-2 text-slate-300">
            <li className="flex items-start gap-2">
              <span className="text-slate-500 font-mono mt-0.5">&bull;</span>
              <span>Scale: <strong className="text-white">Actual Size (100%)</strong>. Never "Fit to Page"</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-slate-500 font-mono mt-0.5">&bull;</span>
              <span>Paper: Match the exact template size (e.g. 10x15cm, A4)</span>
            </li>
            {isDuplex && (
              <li className="flex items-start gap-2">
                <span className="text-slate-500 font-mono mt-0.5">&bull;</span>
                <span className="text-amber-300">Duplex Flow: Print the Fronts file first, flip the paper according to your printer's tray, then print the Backs file.</span>
              </li>
            )}
          </ul>
          <div className="absolute -bottom-2 right-4 border-8 border-transparent border-t-slate-800" />
        </div>
      )}
    </div>
  );
}
