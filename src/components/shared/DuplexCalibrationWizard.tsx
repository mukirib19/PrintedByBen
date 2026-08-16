import { useState } from 'react';

export type DuplexFlipMode = 'STANDARD_UPRIGHT' | 'STANDARD_INVERTED' | 'REVERSE_UPRIGHT' | 'REVERSE_INVERTED';

interface DuplexCalibrationWizardProps {
  onComplete: (mode: DuplexFlipMode) => void;
  onCancel: () => void;
}

export function DuplexCalibrationWizard({ onComplete, onCancel }: DuplexCalibrationWizardProps) {
  const [step, setStep] = useState<'intro' | 'step_a' | 'step_b'>('intro');
  const [pageOrder, setPageOrder] = useState<2 | 4 | null>(null);

  const handleGenerateTest = () => {
    // Generate the 4-page test PDF
    import('pdf-lib').then(async ({ PDFDocument, rgb, StandardFonts }) => {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      
      for (let i = 1; i <= 4; i++) {
        const page = pdfDoc.addPage([595.28, 841.89]); // A4
        page.drawText(`Page ${i}`, { x: 200, y: 400, size: 72, font, color: rgb(0, 0, 0) });
        // Draw TOP marker
        page.drawText(`↑ TOP`, { x: 250, y: 780, size: 36, font, color: rgb(0.8, 0.1, 0.1) });
      }
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Duplex-Calibration-Test.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setStep('step_a');
    });
  };

  const handleStepA = (answer: 2 | 4 | 'unsure') => {
    if (answer === 'unsure') {
      alert("Calibration skipped. Please print a 2-sheet test job manually to find your printer's settings.");
      onCancel();
      return;
    }
    setPageOrder(answer);
    setStep('step_b');
  };

  const handleStepB = (isUpright: boolean) => {
    if (!pageOrder) return;
    
    let mode: DuplexFlipMode;
    if (pageOrder === 2) {
      mode = isUpright ? 'STANDARD_UPRIGHT' : 'STANDARD_INVERTED';
    } else {
      mode = isUpright ? 'REVERSE_UPRIGHT' : 'REVERSE_INVERTED';
    }
    
    localStorage.setItem('printedbyben_duplex_calibration', mode);
    onComplete(mode);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">Duplex Calibration</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div className="p-6">
          {step === 'intro' && (
            <div className="space-y-4">
              <p className="text-slate-600">
                To set up double-sided printing, we need to learn how your printer feeds paper.
              </p>
              <ol className="list-decimal list-inside text-sm text-slate-700 space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-100">
                <li>We will generate a 4-page test document.</li>
                <li>Print it using your normal double-sided process.</li>
                <li>Answer a quick question about the physical output.</li>
              </ol>
              <button 
                onClick={handleGenerateTest}
                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 transition-colors mt-4"
              >
                Download Test PDF & Continue
              </button>
            </div>
          )}

          {step === 'step_a' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div>
                <h3 className="font-bold text-lg text-slate-800 mb-2">Step 1: Page Order</h3>
                <p className="text-slate-600 text-sm">
                  Look at the physical paper that has <strong>Page 1</strong> on the front.<br/>
                  Flip it over. Which page number is printed on the back?
                </p>
              </div>
              
              <div className="space-y-3">
                <button onClick={() => handleStepA(2)} className="w-full text-left p-4 rounded-lg border-2 border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors font-bold text-slate-700">
                  Page 2 is on the back
                </button>
                <button onClick={() => handleStepA(4)} className="w-full text-left p-4 rounded-lg border-2 border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors font-bold text-slate-700">
                  Page 4 is on the back
                </button>
                <button onClick={() => handleStepA('unsure')} className="w-full text-left p-4 rounded-lg border-2 border-slate-200 hover:border-slate-300 transition-colors text-slate-500 italic">
                  Not sure / Something else
                </button>
              </div>
            </div>
          )}

          {step === 'step_b' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
              <div>
                <h3 className="font-bold text-lg text-slate-800 mb-2">Step 2: Orientation</h3>
                <p className="text-slate-600 text-sm">
                  Looking at that same back page (Page {pageOrder}), is the text right-side up or upside down?
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => handleStepB(true)} className="flex flex-col items-center p-6 rounded-lg border-2 border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors">
                  <span className="text-4xl mb-3 text-indigo-600">↑</span>
                  <span className="font-bold text-slate-700 text-center">Right-side up<br/><span className="text-xs text-slate-500 font-normal">TOP marker is at the top</span></span>
                </button>
                <button onClick={() => handleStepB(false)} className="flex flex-col items-center p-6 rounded-lg border-2 border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors">
                  <span className="text-4xl mb-3 text-rose-500">↓</span>
                  <span className="font-bold text-slate-700 text-center">Upside down<br/><span className="text-xs text-slate-500 font-normal">TOP marker is at the bottom</span></span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
