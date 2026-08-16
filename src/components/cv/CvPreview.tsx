import React, { useLayoutEffect, useRef, useState } from 'react';
import { useProject } from '../../state/ProjectContext';
import type { CVConfig } from '../../types';

export function CvPreview() {
  const { state } = useProject();
  const cvConfig = state.present?.cvConfig;

  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<React.ReactNode[][]>([]);

  useLayoutEffect(() => {
    if (!measureRef.current || !cvConfig) return;

    const A4_HEIGHT_PX = 1122; // 297mm at standard 96dpi
    const PAGE_PADDING_PX = 60; // 16mm padding top/bottom
    const USABLE_HEIGHT = A4_HEIGHT_PX - (PAGE_PADDING_PX * 2);

    const children = Array.from(measureRef.current.children);
    
    let currentHeight = 0;
    let currentPageIndex = 0;
    const newPages: React.ReactNode[][] = [[]];

    children.forEach((child, index) => {
      const el = child as HTMLElement;
      const elHeight = el.offsetHeight;
      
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

  const generateCvBlocks = (config: CVConfig) => {
    const blocks: React.ReactNode[] = [];

    // ── Block 0: Executive Header ─────────────────────────────────────
    blocks.push(
      <div key="header" className="mb-6 pb-5 border-b border-slate-300">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight uppercase mb-1">
              {config.contactInfo.fullName || 'FULL NAME'}
            </h1>
            <h2 className="text-base font-semibold text-indigo-700 tracking-wide uppercase mb-3">
              {config.role || 'Professional Role Title'}
            </h2>
          </div>
        </div>

        {/* Clean Vector Contact Details */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 font-medium">
          {config.contactInfo.email && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span>{config.contactInfo.email}</span>
            </div>
          )}

          {config.contactInfo.phoneNumber && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span>{config.contactInfo.phoneNumber}</span>
            </div>
          )}

          {config.contactInfo.linkedIn && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
                <circle cx="4" cy="4" r="2" strokeWidth={2} />
              </svg>
              <span>{config.contactInfo.linkedIn}</span>
            </div>
          )}

          {config.contactInfo.portfolio && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
              <span>{config.contactInfo.portfolio}</span>
            </div>
          )}

          {config.contactInfo.github && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
              <span>{config.contactInfo.github}</span>
            </div>
          )}
        </div>
      </div>
    );

    // ── Block 1: Professional Profile Summary ──────────────────────────
    if (config.personalProfile) {
      blocks.push(
        <div key="profile" className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Professional Summary</h3>
            <div className="flex-1 h-px bg-slate-200"></div>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed text-justify whitespace-pre-wrap">
            {config.personalProfile}
          </p>
        </div>
      );
    }

    // ── Block 2: Work Experience ───────────────────────────────────────
    if (config.experience.length > 0) {
      blocks.push(
        <div key="exp-header" className="mb-3 mt-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Work Experience</h3>
            <div className="flex-1 h-px bg-slate-200"></div>
          </div>
        </div>
      );

      config.experience.forEach((exp) => {
        blocks.push(
          <div key={`exp-${exp.id}`} className="mb-4 pl-3 border-l-2 border-slate-200">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className="text-xs font-bold text-slate-900">{exp.role}</h4>
              <span className="text-[11px] font-semibold text-slate-500">{exp.period}</span>
            </div>
            <div className="text-xs text-indigo-700 font-semibold mb-1.5">{exp.organization}</div>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap mb-1">
              {exp.duties}
            </p>
            {exp.referees && (
              <div className="text-[11px] text-slate-500 font-medium bg-slate-50 p-1.5 rounded mt-1 border border-slate-100">
                <span className="font-semibold text-slate-600">Referee:</span> {exp.referees}
              </div>
            )}
          </div>
        );
      });
    }

    // ── Block 3: Education & Qualifications ───────────────────────────
    if (config.education.length > 0) {
      blocks.push(
        <div key="edu-header" className="mb-3 mt-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Education</h3>
            <div className="flex-1 h-px bg-slate-200"></div>
          </div>
        </div>
      );

      config.education.forEach((edu) => {
        blocks.push(
          <div key={`edu-${edu.id}`} className="mb-3 pl-3 border-l-2 border-slate-200">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className="text-xs font-bold text-slate-900">{edu.qualification}</h4>
              <span className="text-[11px] font-semibold text-slate-500">{edu.period}</span>
            </div>
            <div className="text-xs text-slate-600 font-medium">{edu.school}</div>
            {edu.referee && (
              <div className="text-[11px] text-slate-500 font-medium bg-slate-50 p-1.5 rounded mt-1 border border-slate-100">
                <span className="font-semibold text-slate-600">Referee:</span> {edu.referee}
              </div>
            )}
          </div>
        );
      });
    }

    // ── Block 4: Skills, Languages & Interests ─────────────────────────
    const hasLists = config.skills.length > 0 || config.languages.length > 0 || config.hobbies.length > 0;
    if (hasLists) {
      blocks.push(
        <div key="lists-header" className="mb-3 mt-4">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Skills & Competencies</h3>
            <div className="flex-1 h-px bg-slate-200"></div>
          </div>
        </div>
      );
      
      if (config.skills.length > 0) {
        blocks.push(
          <div key="skills" className="mb-3">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">Core Skills</h4>
            <div className="flex flex-wrap gap-1.5">
              {config.skills.map((skill, i) => (
                <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-medium rounded-md border border-slate-200">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        );
      }

      if (config.languages.length > 0) {
        blocks.push(
          <div key="languages" className="mb-3">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">Languages</h4>
            <div className="flex flex-wrap gap-1.5">
              {config.languages.map((lang, i) => (
                <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-medium rounded-md border border-slate-200">
                  {lang}
                </span>
              ))}
            </div>
          </div>
        );
      }

      if (config.hobbies.length > 0) {
        blocks.push(
          <div key="hobbies" className="mb-3">
            <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">Interests & Activities</h4>
            <div className="flex flex-wrap gap-1.5">
              {config.hobbies.map((hobby, i) => (
                <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-medium rounded-md border border-slate-200">
                  {hobby}
                </span>
              ))}
            </div>
          </div>
        );
      }
    }

    return blocks;
  };

  const allBlocks = generateCvBlocks(cvConfig);

  return (
    <div className="w-full h-full bg-slate-800/40 overflow-auto py-8 px-4 flex flex-col items-center gap-8">
      
      {/* Invisible measurement container */}
      <div 
        ref={measureRef}
        className="absolute opacity-0 pointer-events-none -z-50 bg-white"
        style={{ width: '794px', padding: '60px' }}
      >
        {allBlocks}
      </div>

      {/* Rendered A4 Document Pages */}
      <div id="cv-export-container" className="flex flex-col gap-8 items-center">
        {pages.map((pageBlocks, pageIndex) => (
          <div 
            key={pageIndex}
            className="cv-page bg-white shadow-2xl rounded-sm flex flex-col relative transition-all"
            style={{ 
              width: '210mm', 
              minHeight: '297mm', 
              maxHeight: '297mm', 
              padding: '18mm 20mm', 
              overflow: 'hidden',
              boxSizing: 'border-box'
            }}
          >
            {pageBlocks}
            
            {/* Page number badge */}
            <div className="absolute bottom-3 right-6 text-[10px] text-slate-400 font-mono">
              Page {pageIndex + 1} of {pages.length}
            </div>
          </div>
        ))}

        {pages.length === 0 && (
          <div 
            className="cv-page bg-white shadow-2xl rounded-sm flex flex-col relative"
            style={{ 
              width: '210mm', 
              minHeight: '297mm', 
              maxHeight: '297mm', 
              padding: '18mm 20mm', 
              overflow: 'hidden',
              boxSizing: 'border-box' 
            }}
          >
            {allBlocks}
          </div>
        )}
      </div>

    </div>
  );
}
