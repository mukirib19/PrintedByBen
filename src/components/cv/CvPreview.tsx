import { useLayoutEffect, useRef, useState } from 'react';
import { useProject } from '../../state/ProjectContext';
import type { CVConfig } from '../../types';

export function CvPreview() {
  const { state } = useProject();
  const cvConfig = state.present?.cvConfig;

  // We render the full flow invisibly, measure it, and then split it into pages.
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<React.ReactNode[][]>([]);

  useLayoutEffect(() => {
    if (!measureRef.current || !cvConfig) return;

    // A4 page height in mm is 297. At 1mm = 3.78px (roughly, depending on screen), 
    // it's easier to use a fixed pixel dimension for A4 layout rendering, e.g. 794px x 1123px (at 96 DPI).
    // Let's assume our page container is 210mm x 297mm. The inner height minus padding (e.g. 20mm top/bottom) is 257mm.
    // In pixels: 257mm * 3.78px/mm ≈ 971px. Let's just read the actual DOM height of the page container.
    // However, since we rely on standard CSS, we'll assign an explicit height to `.page-container` and measure relative to that.

    const A4_HEIGHT_PX = 1122; // 297mm at 96dpi
    const PAGE_PADDING_PX = 75; // ~20mm
    const USABLE_HEIGHT = A4_HEIGHT_PX - (PAGE_PADDING_PX * 2);

    const children = Array.from(measureRef.current.children);
    
    let currentHeight = 0;
    let currentPageIndex = 0;
    const newPages: React.ReactNode[][] = [[]];

    children.forEach((child, index) => {
      const el = child as HTMLElement;
      const elHeight = el.offsetHeight;
      
      // Add margin bottom if any (roughly computed)
      const style = window.getComputedStyle(el);
      const marginBottom = parseFloat(style.marginBottom) || 0;
      const marginTop = parseFloat(style.marginTop) || 0;
      const totalBlockHeight = elHeight + marginTop + marginBottom;

      if (currentHeight + totalBlockHeight > USABLE_HEIGHT && currentHeight > 0) {
        // Break to new page
        currentPageIndex++;
        newPages[currentPageIndex] = [];
        currentHeight = 0;
      }
      
      // Store the index so we can map it back to the React nodes
      newPages[currentPageIndex].push(index);
      currentHeight += totalBlockHeight;
    });

    // Map DOM indices back to React blocks
    const allBlocks = generateCvBlocks(cvConfig);
    const reactPages = newPages.map(pageIndices => 
      pageIndices.map(idx => allBlocks[idx as number])
    );

    setPages(reactPages);
  }, [cvConfig]);

  if (!cvConfig) return null;

  // Generate blocks as a flat array of nodes so we can measure them and split them
  const generateCvBlocks = (config: CVConfig) => {
    const blocks: React.ReactNode[] = [];

    // Block 0: Header (Contact Info)
    blocks.push(
      <div key="header" className="mb-8 border-b-2 border-slate-800 pb-6">
        <h1 className="text-4xl font-bold text-slate-900 tracking-tight uppercase mb-2">{config.contactInfo.fullName || 'YOUR NAME'}</h1>
        <h2 className="text-xl text-slate-600 mb-4">{config.role || 'Professional Title'}</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
          {config.contactInfo.email && <div>✉️ {config.contactInfo.email}</div>}
          {config.contactInfo.phoneNumber && <div>📞 {config.contactInfo.phoneNumber}</div>}
          {config.contactInfo.linkedIn && <div>💼 {config.contactInfo.linkedIn}</div>}
          {config.contactInfo.portfolio && <div>🌐 {config.contactInfo.portfolio}</div>}
          {config.contactInfo.github && <div>💻 {config.contactInfo.github}</div>}
        </div>
      </div>
    );

    // Block 1: Profile
    if (config.personalProfile) {
      blocks.push(
        <div key="profile" className="mb-8">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-3">Professional Profile</h3>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{config.personalProfile}</p>
        </div>
      );
    }

    // Block 2: Experience
    if (config.experience.length > 0) {
      blocks.push(
        <div key="exp-header" className="mb-4 mt-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-300 pb-2">Work Experience</h3>
        </div>
      );
      config.experience.forEach((exp) => {
        blocks.push(
          <div key={`exp-${exp.id}`} className="mb-6">
            <div className="flex justify-between items-baseline mb-1">
              <h4 className="font-bold text-slate-900">{exp.role}</h4>
              <span className="text-xs font-semibold text-slate-500">{exp.period}</span>
            </div>
            <div className="text-sm text-slate-600 font-medium mb-2">{exp.organization}</div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap mb-2">{exp.duties}</p>
            {exp.referees && <div className="text-xs text-slate-500 italic">Referees: {exp.referees}</div>}
          </div>
        );
      });
    }

    // Block 3: Education
    if (config.education.length > 0) {
      blocks.push(
        <div key="edu-header" className="mb-4 mt-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-300 pb-2">Education</h3>
        </div>
      );
      config.education.forEach((edu) => {
        blocks.push(
          <div key={`edu-${edu.id}`} className="mb-4">
            <div className="flex justify-between items-baseline mb-1">
              <h4 className="font-bold text-slate-900">{edu.qualification}</h4>
              <span className="text-xs font-semibold text-slate-500">{edu.period}</span>
            </div>
            <div className="text-sm text-slate-600 font-medium mb-1">{edu.school}</div>
            {edu.referee && <div className="text-xs text-slate-500 italic">Referee: {edu.referee}</div>}
          </div>
        );
      });
    }

    // Block 4: Skills, Languages, Hobbies
    const hasLists = config.skills.length > 0 || config.languages.length > 0 || config.hobbies.length > 0;
    if (hasLists) {
      blocks.push(
        <div key="lists-header" className="mb-4 mt-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest border-b border-slate-300 pb-2">Additional Information</h3>
        </div>
      );
      
      if (config.skills.length > 0) {
        blocks.push(
          <div key="skills" className="mb-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase mb-1">Skills</h4>
            <p className="text-sm text-slate-700">{config.skills.join(' • ')}</p>
          </div>
        );
      }
      if (config.languages.length > 0) {
        blocks.push(
          <div key="languages" className="mb-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase mb-1">Languages</h4>
            <p className="text-sm text-slate-700">{config.languages.join(' • ')}</p>
          </div>
        );
      }
      if (config.hobbies.length > 0) {
        blocks.push(
          <div key="hobbies" className="mb-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase mb-1">Hobbies</h4>
            <p className="text-sm text-slate-700">{config.hobbies.join(' • ')}</p>
          </div>
        );
      }
    }

    return blocks;
  };

  const allBlocks = generateCvBlocks(cvConfig);

  return (
    <div className="w-full h-full bg-slate-200 overflow-auto py-8 flex flex-col items-center gap-8">
      
      {/* INVISIBLE MEASUREMENT CONTAINER */}
      <div 
        ref={measureRef}
        className="absolute opacity-0 pointer-events-none -z-50 bg-white"
        style={{ width: '794px', padding: '75px' }}
      >
        {allBlocks}
      </div>

      {/* VISIBLE PAGES */}
      <div id="cv-export-container" className="flex flex-col gap-8 items-center">
        {pages.map((pageBlocks, pageIndex) => (
          <div 
            key={pageIndex}
            className="cv-page bg-white shadow-lg flex flex-col"
            style={{ width: '210mm', height: '297mm', padding: '20mm', overflow: 'hidden' }}
          >
            {pageBlocks}
          </div>
        ))}
        {pages.length === 0 && (
          <div 
            className="cv-page bg-white shadow-lg flex flex-col"
            style={{ width: '210mm', height: '297mm', padding: '20mm' }}
          >
            {/* Fallback if measurement hasn't completed yet */}
            {allBlocks}
          </div>
        )}
      </div>

    </div>
  );
}
