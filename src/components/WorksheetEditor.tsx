import { useState, useEffect, useRef } from 'react';
import { useProject } from '../state/ProjectContext';
import type { Slot } from '../types';

export function WorksheetEditor() {
  const { state, dispatch } = useProject();
  const worksheet = state.present?.worksheet;
  const sheet = state.present?.sheets[state.activeSheetIndex];
  const images = state.present?.images || [];

  const [localHeader, setLocalHeader] = useState('');
  const [localSubheader, setLocalSubheader] = useState('');
  const [localLabels, setLocalLabels] = useState<Record<string, string>>({});
  const editorRef = useRef<HTMLDivElement>(null);

  // Sync local state with global state when global state changes (e.g. undo/redo or load)
  useEffect(() => {
    if (worksheet) {
      setLocalHeader(worksheet.headerText);
      setLocalSubheader(worksheet.subheaderText);
    }
  }, [worksheet?.headerText, worksheet?.subheaderText]);

  useEffect(() => {
    if (sheet) {
      const labels: Record<string, string> = {};
      sheet.slots.forEach(slot => {
        labels[slot.id] = slot.label || '';
      });
      setLocalLabels(labels);
    }
  }, [sheet]);

  if (!worksheet || !sheet) return null;

  const handleHeaderBlur = () => {
    if (localHeader !== worksheet.headerText) {
      dispatch({ type: 'UPDATE_WORKSHEET_TEXT', header: localHeader });
    }
  };

  const handleSubheaderBlur = () => {
    if (localSubheader !== worksheet.subheaderText) {
      dispatch({ type: 'UPDATE_WORKSHEET_TEXT', subheader: localSubheader });
    }
  };

  const handleLabelBlur = (slotId: string) => {
    const originalLabel = sheet.slots.find(s => s.id === slotId)?.label || '';
    if (localLabels[slotId] !== originalLabel) {
      dispatch({ type: 'UPDATE_SLOT_LABEL', slotId, label: localLabels[slotId] });
    }
  };

  const handleLabelChange = (slotId: string, val: string) => {
    setLocalLabels(prev => ({ ...prev, [slotId]: val }));
  };

  // Helper to render an image based on slot.imageId
  const renderSlotImage = (slot: Slot, className: string = '') => {
    const image = images.find(img => img.id === slot.imageId);
    if (!image) {
      return (
        <div 
          className={`bg-slate-100 flex items-center justify-center text-slate-400 border-2 border-dashed border-slate-300 ${className}`}
          onClick={() => dispatch({ type: 'SET_ACTIVE_SLOT', slotId: slot.id })}
        >
          <svg className="w-8 h-8 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      );
    }

    // In a flow layout, we just use object-fit: cover for simplicity.
    // Full Konva crop mapping (zoom, offset, rotation) could be applied via CSS transforms if needed,
    // but for now, cover is usually sufficient for simple worksheet thumbnails.
    // If strict crop is needed, we'd calculate scale and translate here.
    return (
      <div 
        className={`relative overflow-hidden cursor-pointer ${className} ${state.activeSlotId === slot.id ? 'ring-2 ring-indigo-500' : ''}`}
        onClick={() => dispatch({ type: 'SET_ACTIVE_SLOT', slotId: slot.id })}
      >
        <img 
          src={image.dataUrl} 
          alt="" 
          className="w-full h-full object-cover"
          style={{
            transform: `scale(${slot.crop.zoom}) translate(${slot.crop.offsetXmm}px, ${slot.crop.offsetYmm}px) rotate(${slot.crop.rotationDeg}deg)`
          }}
          crossOrigin="anonymous"
        />
      </div>
    );
  };

  // Template renderers
  const renderGridClassic = () => (
    <div className="grid grid-cols-4 gap-6">
      {sheet.slots.map(slot => (
        <div key={slot.id} className="flex flex-col items-center gap-3">
          {renderSlotImage(slot, 'w-32 h-32 rounded-lg shadow-sm')}
          <input
            type="text"
            className="w-full text-center border-b border-slate-300 focus:border-indigo-500 outline-none px-2 py-1 text-slate-800 bg-transparent placeholder-slate-300"
            placeholder="Type label..."
            value={localLabels[slot.id] || ''}
            onChange={(e) => handleLabelChange(slot.id, e.target.value)}
            onBlur={() => handleLabelBlur(slot.id)}
          />
        </div>
      ))}
    </div>
  );

  const renderCascade = () => (
    <div className="flex flex-col gap-8 px-8">
      {sheet.slots.map((slot, i) => {
        const alignRight = i % 2 !== 0;
        return (
          <div key={slot.id} className={`flex items-center gap-6 ${alignRight ? 'flex-row-reverse self-end' : 'self-start'}`} style={{ marginLeft: !alignRight ? `${i * 20}px` : 0, marginRight: alignRight ? `${i * 20}px` : 0 }}>
            {renderSlotImage(slot, 'w-40 h-40 rounded-xl shadow-md')}
            <input
              type="text"
              className={`w-48 text-xl border-b-2 border-slate-300 focus:border-indigo-500 outline-none px-2 py-1 text-slate-800 bg-transparent placeholder-slate-300 ${alignRight ? 'text-right' : 'text-left'}`}
              placeholder="Label..."
              value={localLabels[slot.id] || ''}
              onChange={(e) => handleLabelChange(slot.id, e.target.value)}
              onBlur={() => handleLabelBlur(slot.id)}
            />
          </div>
        );
      })}
    </div>
  );

  const renderTwoRow = () => (
    <div className="grid grid-cols-3 gap-10 justify-center">
      {sheet.slots.slice(0, 6).map(slot => (
        <div key={slot.id} className="flex flex-col items-center gap-4">
          {renderSlotImage(slot, 'w-48 h-48 rounded-2xl shadow-md')}
          <input
            type="text"
            className="w-full text-center text-lg font-medium border-b-2 border-slate-300 focus:border-indigo-500 outline-none px-2 py-1 text-slate-800 bg-transparent placeholder-slate-300"
            placeholder="Type label..."
            value={localLabels[slot.id] || ''}
            onChange={(e) => handleLabelChange(slot.id, e.target.value)}
            onBlur={() => handleLabelBlur(slot.id)}
          />
        </div>
      ))}
    </div>
  );

  const renderPolaroid = () => (
    <div className="grid grid-cols-4 gap-8">
      {sheet.slots.map(slot => (
        <div key={slot.id} className="bg-white p-3 pb-4 rounded shadow-md flex flex-col items-center transform transition-transform hover:scale-105" style={{ rotate: `${(Math.random() - 0.5) * 4}deg` }}>
          {renderSlotImage(slot, 'w-32 h-32 mb-4 bg-slate-100')}
          <input
            type="text"
            className="w-full text-center font-handwriting text-xl text-slate-700 outline-none bg-transparent placeholder-slate-200"
            placeholder="Write here..."
            value={localLabels[slot.id] || ''}
            onChange={(e) => handleLabelChange(slot.id, e.target.value)}
            onBlur={() => handleLabelBlur(slot.id)}
          />
        </div>
      ))}
    </div>
  );

  const renderCompactList = () => (
    <div className="grid grid-cols-2 gap-x-12 gap-y-4 px-12">
      {sheet.slots.map(slot => (
        <div key={slot.id} className="flex items-center gap-4 border-b border-slate-200 pb-2">
          {renderSlotImage(slot, 'w-16 h-16 rounded-md flex-shrink-0')}
          <input
            type="text"
            className="flex-1 font-semibold text-lg text-slate-800 outline-none bg-transparent placeholder-slate-300"
            placeholder="Item name..."
            value={localLabels[slot.id] || ''}
            onChange={(e) => handleLabelChange(slot.id, e.target.value)}
            onBlur={() => handleLabelBlur(slot.id)}
          />
        </div>
      ))}
    </div>
  );

  const renderCustom = () => {
    const cols = worksheet.customConfig?.cols || 3;
    return (
      <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {sheet.slots.map(slot => (
          <div key={slot.id} className="flex flex-col items-center gap-2">
            {renderSlotImage(slot, 'w-full aspect-square rounded shadow-sm')}
            <input
              type="text"
              className="w-full text-center border-b border-slate-300 outline-none px-2 py-1 text-slate-800 bg-transparent placeholder-slate-300"
              placeholder="Label..."
              value={localLabels[slot.id] || ''}
              onChange={(e) => handleLabelChange(slot.id, e.target.value)}
              onBlur={() => handleLabelBlur(slot.id)}
            />
          </div>
        ))}
      </div>
    );
  };

  const renderContent = () => {
    switch (worksheet.layoutTemplate) {
      case 'grid_classic': return renderGridClassic();
      case 'cascade': return renderCascade();
      case 'two_row': return renderTwoRow();
      case 'polaroid': return renderPolaroid();
      case 'compact_list': return renderCompactList();
      case 'custom': return renderCustom();
      default: return renderGridClassic();
    }
  };

  // We wrap the editor in an A4 aspect ratio container to visualize the document
  return (
    <div className="w-full h-full flex items-center justify-center overflow-auto p-8 bg-slate-100">
      <div 
        id="worksheet-export-node"
        ref={editorRef}
        className="bg-white shadow-lg relative flex flex-col"
        style={{ width: '210mm', minHeight: '297mm', padding: '20mm' }}
      >
        <div className="mb-10 text-center">
          <input
            type="text"
            className="w-full text-4xl font-bold text-slate-900 text-center outline-none bg-transparent placeholder-slate-300 mb-2"
            placeholder="Worksheet Title"
            value={localHeader}
            onChange={(e) => setLocalHeader(e.target.value)}
            onBlur={handleHeaderBlur}
          />
          <input
            type="text"
            className="w-full text-lg italic text-slate-600 text-center outline-none bg-transparent placeholder-slate-300"
            placeholder="Add instructions here..."
            value={localSubheader}
            onChange={(e) => setLocalSubheader(e.target.value)}
            onBlur={handleSubheaderBlur}
          />
        </div>
        
        <div className="flex-1">
          {renderContent()}
        </div>

        {worksheet.pageNumberingEnabled && (
          <div className="absolute bottom-8 left-0 right-0 text-center text-slate-400 text-sm font-medium">
            1
          </div>
        )}
      </div>
    </div>
  );
}
