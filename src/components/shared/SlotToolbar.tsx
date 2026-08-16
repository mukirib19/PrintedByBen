import React from 'react';
import { useProject } from '../../state/ProjectContext';
import type { Slot } from '../../types';

interface SlotToolbarProps {
  slot: Slot;
  onClose: () => void;
}

export function SlotToolbar({ slot, onClose }: SlotToolbarProps) {
  const { dispatch } = useProject();
  const currentZoom = slot.crop.zoom || 1.0;
  const currentRotation = slot.crop.rotationDeg || 0;

  const handleZoomChange = (newZoom: number) => {
    const clamped = Math.min(5.0, Math.max(1.0, newZoom));
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, zoom: clamped },
    });
  };

  const handleRotateCW = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, rotationDeg: (currentRotation + 90) % 360 },
    });
  };

  const handleRotateCCW = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, rotationDeg: (currentRotation + 270) % 360 },
    });
  };

  const handleAutoCenter = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, offsetXmm: 0, offsetYmm: 0 },
    });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: 'ASSIGN_IMAGE_TO_SLOT', slotId: slot.id, imageId: null });
    onClose();
  };

  return (
    <div 
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-slate-700/80 p-4 z-50 w-72 flex flex-col gap-3.5 text-xs animate-in fade-in zoom-in-95 duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
          <span className="font-semibold text-slate-100 text-sm">Edit Photo Crop</span>
        </div>
        <button 
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded-lg transition-colors"
          title="Done"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tip for Dragging */}
      <div className="bg-slate-800/80 rounded-lg p-2 flex items-center gap-2 text-[11px] text-slate-300">
        <svg className="w-4 h-4 text-indigo-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
        </svg>
        <span>Drag the image on canvas to reposition/pan</span>
      </div>

      {/* Zoom Control */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between items-center text-slate-300 font-medium">
          <span>Zoom</span>
          <span className="text-indigo-400 font-mono font-bold">{Math.round(currentZoom * 100)}%</span>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleZoomChange(currentZoom / 1.15)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors flex-shrink-0"
            title="Zoom Out"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          
          <input
            type="range"
            min="1"
            max="5"
            step="0.05"
            value={currentZoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
          />

          <button 
            onClick={() => handleZoomChange(currentZoom * 1.15)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors flex-shrink-0"
            title="Zoom In"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      {/* Action Buttons: Rotation & Auto-Center */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <button
          onClick={handleRotateCCW}
          className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all text-slate-200 hover:text-white group"
          title="Rotate 90° counter-clockwise"
        >
          <svg className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          <span className="text-[10px] font-medium">-90°</span>
        </button>

        <button
          onClick={handleRotateCW}
          className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all text-slate-200 hover:text-white group"
          title="Rotate 90° clockwise"
        >
          <svg className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
          </svg>
          <span className="text-[10px] font-medium">+90°</span>
        </button>

        <button
          onClick={handleAutoCenter}
          className="flex flex-col items-center justify-center gap-1 p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all text-slate-200 hover:text-white group"
          title="Reset position to center"
        >
          <svg className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
          <span className="text-[10px] font-medium">Center</span>
        </button>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
        <button
          onClick={handleDelete}
          className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2.5 py-1.5 rounded-lg transition-colors font-medium text-[11px]"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Remove
        </button>

        <button
          onClick={onClose}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-1.5 rounded-lg transition-all shadow-md hover:shadow-indigo-500/25 flex items-center gap-1 text-[11px]"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          Done
        </button>
      </div>
    </div>
  );
}
