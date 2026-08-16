import { useState, useRef } from 'react';
import { useProject } from '../../state/ProjectContext';
import { scanTemplateTokens, mergeCustomTemplate } from '../../engine/customTemplateEngine';
import type { TokenReport } from '../../engine/customTemplateEngine';
import { Document, Packer, Paragraph, TextRun } from 'docx'; // Just to generate an example template on the fly

export function CustomTemplateView() {
  const { state } = useProject();
  const cvConfig = state.present?.cvConfig;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [fileData, setFileData] = useState<ArrayBuffer | null>(null);
  const [report, setReport] = useState<TokenReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMerging, setIsMerging] = useState(false);

  const handleFileDrop = async (e: React.DragEvent<HTMLDivElement> | React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setReport(null);
    setFile(null);
    setFileData(null);

    let selectedFile: File | undefined;
    if ('dataTransfer' in e) {
      selectedFile = e.dataTransfer.files[0];
    } else if (e.target.files) {
      selectedFile = e.target.files[0];
    }

    if (!selectedFile) return;

    // PDF Guard
    if (selectedFile.type === 'application/pdf' || selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg("PDF files are not supported for custom templates. Please upload a Microsoft Word (.docx) file containing placeholder tokens.");
      return;
    }

    // DOCX Guard
    if (!selectedFile.name.toLowerCase().endsWith('.docx') && 
        selectedFile.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      setErrorMsg("Only .docx files are supported. Please upload a valid Microsoft Word template.");
      return;
    }

    setFile(selectedFile);
    try {
      const buffer = await selectedFile.arrayBuffer();
      const scanResult = await scanTemplateTokens(buffer);
      
      if (scanResult.foundTokens.length === 0) {
        setErrorMsg("We couldn't find any placeholder fields in this template. Make sure it uses tokens like {fullName} or {email}.");
      } else {
        setReport(scanResult);
        setFileData(buffer);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "This file appears to be corrupted or is not a valid .docx document.");
      setFile(null);
    }
  };

  const handleMergeAndDownload = async () => {
    if (!fileData || !cvConfig || !file) return;
    setIsMerging(true);
    setErrorMsg(null);

    try {
      const mergedBuffer = await mergeCustomTemplate(fileData, cvConfig);
      const blob = new Blob([mergedBuffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Merged-${file.name}`;
      link.click();
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred while merging the template.");
    } finally {
      setIsMerging(false);
    }
  };

  const downloadExampleTemplate = async () => {
    // Generate a basic template on the fly
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({ children: [new TextRun({ text: "{fullName}", bold: true, size: 48 })] }),
          new Paragraph({ text: "{role} | {email} | {phoneNumber}" }),
          new Paragraph({ text: "Profile", heading: "Heading1" }),
          new Paragraph({ text: "{personalProfile}" }),
          new Paragraph({ text: "Experience", heading: "Heading1" }),
          new Paragraph({ text: "{#experience}" }),
          new Paragraph({ children: [new TextRun({ text: "{role} at {organization}", bold: true })] }),
          new Paragraph({ text: "{period}" }),
          new Paragraph({ text: "{duties}" }),
          new Paragraph({ text: "{/experience}" }),
          new Paragraph({ text: "Education", heading: "Heading1" }),
          new Paragraph({ text: "{#education}" }),
          new Paragraph({ text: "{qualification} - {school} ({period})" }),
          new Paragraph({ text: "{/education}" }),
          new Paragraph({ text: "Skills (Inline)", heading: "Heading1" }),
          new Paragraph({ text: "{skills}" }),
          new Paragraph({ text: "Skills (Loop)", heading: "Heading1" }),
          new Paragraph({ text: "{#skillsList}" }),
          new Paragraph({ text: "• {.}" }),
          new Paragraph({ text: "{/skillsList}" }),
        ],
      }],
    });
    const blob = await Packer.toBlob(doc);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Example-CV-Template.docx';
    link.click();
  };

  return (
    <div className="w-full h-full bg-slate-200 overflow-y-auto p-8 flex flex-col items-center">
      <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Custom Word Template</h2>
            <p className="text-sm text-slate-500">Upload your own .docx containing placeholder tokens.</p>
          </div>
          <button 
            onClick={downloadExampleTemplate}
            className="text-xs bg-white border border-slate-300 text-slate-700 font-bold px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
          >
            ↓ Download Example Template
          </button>
        </div>

        <div className="p-6">
          <div 
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
              onChange={handleFileDrop}
            />
            <span className="text-4xl mb-3">📄</span>
            <p className="text-sm font-semibold text-slate-700">Click to upload or drag & drop a .docx file</p>
            <p className="text-xs text-slate-500 mt-1">PDFs are not supported. Only valid Word documents.</p>
          </div>

          {errorMsg && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 text-sm">
              {errorMsg}
            </div>
          )}

          {report && !errorMsg && (
            <div className="mt-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-50 p-3 border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-800">Template Scanning Report</h3>
                <p className="text-xs text-slate-500">We scanned your file for recognized tokens.</p>
              </div>
              <div className="p-4 space-y-4 text-sm">
                <div>
                  <div className="font-semibold text-emerald-600 mb-1">Found ({report.foundTokens.length})</div>
                  <div className="flex flex-wrap gap-1">
                    {report.foundTokens.map(t => (
                      <span key={t} className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded border border-emerald-100 font-mono text-xs">
                        {t}
                      </span>
                    ))}
                    {report.foundTokens.length === 0 && <span className="text-slate-500 italic text-xs">None</span>}
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-amber-600 mb-1">Missing from template ({report.missingTokens.length})</div>
                  <div className="flex flex-wrap gap-1">
                    {report.missingTokens.map(t => (
                      <span key={t} className="px-2 py-1 bg-amber-50 text-amber-700 rounded border border-amber-100 font-mono text-xs">
                        {t}
                      </span>
                    ))}
                    {report.missingTokens.length === 0 && <span className="text-slate-500 italic text-xs">None</span>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">These fields exist in your form, but no placeholder was found in the Word file.</p>
                </div>

                {report.unrecognizedTokens.length > 0 && (
                  <div>
                    <div className="font-semibold text-slate-600 mb-1">Unrecognized tokens ignored ({report.unrecognizedTokens.length})</div>
                    <div className="flex flex-wrap gap-1">
                      {report.unrecognizedTokens.map(t => (
                        <span key={t} className="px-2 py-1 bg-slate-100 text-slate-600 rounded border border-slate-200 font-mono text-xs">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col items-center">
                <button
                  onClick={handleMergeAndDownload}
                  disabled={isMerging}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-colors disabled:opacity-50"
                >
                  {isMerging ? 'Merging...' : 'Merge & Download DOCX'}
                </button>
                <div className="text-xs text-slate-500 mt-2 text-center">
                  Note: Custom templates cannot be exported directly to PDF from the browser.<br/>
                  Please download the .docx and use "Save as PDF" in Microsoft Word.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
