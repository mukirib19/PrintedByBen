import { useProject } from '../../state/ProjectContext';
import type { Slot } from '../../types';

interface SlotToolbarProps {
  slot: Slot;
  onClose: () => void;
}

export function SlotToolbar({ slot, onClose }: SlotToolbarProps) {
  const { dispatch } = useProject();

  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    // In a real implementation this would dispatch an incremented zoom
    // We'll leave it as a placeholder action until the canvas logic is unified
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, zoom: Math.min(3, slot.crop.zoom * 1.1) },
    });
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, zoom: Math.max(1, slot.crop.zoom / 1.1) },
    });
  };

  const handleRotate = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: { ...slot.crop, rotationDeg: (slot.crop.rotationDeg + 90) % 360 },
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
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-slate-900/90 backdrop-blur-sm rounded-xl shadow-xl flex items-center p-1 z-50 text-white"
      onClick={(e) => e.stopPropagation()} // Prevent clicking through to the canvas slot
    >
      <button onClick={handleZoomOut} className="p-2 hover:bg-white/20 rounded-lg transition-colors" title="Zoom Out">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
        </svg>
      </button>
      <button onClick={handleZoomIn} className="p-2 hover:bg-white/20 rounded-lg transition-colors" title="Zoom In">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
        </svg>
      </button>
      
      <div className="w-px h-6 bg-white/20 mx-1"></div>
      
      <button onClick={handleRotate} className="p-2 hover:bg-white/20 rounded-lg transition-colors" title="Rotate 90°">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
      
      <div className="w-px h-6 bg-white/20 mx-1"></div>

      <button onClick={handleAutoCenter} className="p-2 hover:bg-white/20 rounded-lg transition-colors" title="Auto Center">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
      </button>
      
      <div className="w-px h-6 bg-white/20 mx-1"></div>

      <button onClick={handleDelete} className="p-2 hover:bg-red-500/50 text-red-300 rounded-lg transition-colors" title="Remove Photo">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>

      <div className="w-px h-6 bg-white/20 mx-1"></div>
      
      <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors" title="Done">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </button>
    </div>
  );
}
