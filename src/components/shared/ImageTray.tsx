import React, { useState } from 'react';
import { useProject } from '../../state/ProjectContext';
import type { ImageAsset } from '../../types';

interface ImageTrayProps {
  onSelectImage?: (image: ImageAsset) => void;
  selectedImageId?: string | null;
}

export function ImageTray({ onSelectImage, selectedImageId }: ImageTrayProps) {
  const { state } = useProject();
  const images = state.present?.images || [];
  const [draggedImgId, setDraggedImgId] = useState<string | null>(null);

  if (images.length === 0) return null;

  const handleDragStart = (e: React.DragEvent, imageId: string) => {
    e.dataTransfer.setData('application/printedbyben-image-id', imageId);
    e.dataTransfer.effectAllowed = 'copyMove';
    setDraggedImgId(imageId);
  };

  const handleDragEnd = () => {
    setDraggedImgId(null);
  };

  return (
    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
      <div className="flex items-center justify-between mb-2.5">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Photo Library ({images.length})
        </label>
        <span className="text-[10px] text-slate-500">Drag to slot</span>
      </div>

      <div className="grid grid-cols-4 gap-2 max-h-32 overflow-y-auto pr-1">
        {images.map((img, idx) => {
          const isSelected = selectedImageId === img.id;
          const isBeingDragged = draggedImgId === img.id;

          return (
            <div
              key={img.id}
              draggable
              onDragStart={(e) => handleDragStart(e, img.id)}
              onDragEnd={handleDragEnd}
              onClick={() => onSelectImage?.(img)}
              className={`group relative aspect-square rounded-lg overflow-hidden border-2 cursor-grab active:cursor-grabbing transition-all ${
                isSelected
                  ? 'border-indigo-600 ring-2 ring-indigo-400 ring-offset-1 shadow-md scale-95'
                  : 'border-slate-200 hover:border-indigo-400 hover:shadow-xs'
              } ${isBeingDragged ? 'opacity-40' : 'opacity-100'}`}
              title="Drag onto any slot or click to select"
            >
              <img
                src={img.dataUrl}
                alt={`Photo ${idx + 1}`}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
              
              <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <svg className="w-4 h-4 text-white drop-shadow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
