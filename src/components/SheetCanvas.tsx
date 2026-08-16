import { useRef, useEffect, useState, useCallback } from 'react';
import { Stage, Layer, Group, Rect } from 'react-konva';
import { useProject } from '../state/ProjectContext';
import { mmToPx, SCREEN_PX_PER_MM } from '../data/constants';
import { SlotView } from './SlotView';
import { BleedOverlay } from './BleedOverlay';
import { SlotToolbar } from './shared/SlotToolbar';
import { processUploadedImage } from '../engine/imageUtils';
import type { Slot, ImageAsset } from '../types';

export function SheetCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, dispatch } = useProject();
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);

  const sheet = state.present?.sheets[state.activeSheetIndex];

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const sheetWidthPx = sheet ? mmToPx(sheet.widthMm) : 0;
  const sheetHeightPx = sheet ? mmToPx(sheet.heightMm) : 0;

  // Compute scale so the sheet fits comfortably inside the container with margin
  let canvasScale = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (dimensions.width > 0 && dimensions.height > 0 && sheetWidthPx > 0 && sheetHeightPx > 0) {
    // Leave 48px padding around canvas
    const availW = Math.max(100, dimensions.width - 48);
    const availH = Math.max(100, dimensions.height - 48);

    canvasScale = Math.min(availW / sheetWidthPx, availH / sheetHeightPx, 1.25);

    offsetX = (dimensions.width - sheetWidthPx * canvasScale) / 2;
    offsetY = (dimensions.height - sheetHeightPx * canvasScale) / 2;
  }

  // Find slot under mouse coordinates
  const getSlotAtPoint = useCallback((clientX: number, clientY: number): Slot | null => {
    if (!containerRef.current || !sheet) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const canvasX = clientX - rect.left;
    const canvasY = clientY - rect.top;

    // Convert to mm on sheet
    const mmX = (canvasX - offsetX) / (canvasScale * SCREEN_PX_PER_MM);
    const mmY = (canvasY - offsetY) / (canvasScale * SCREEN_PX_PER_MM);

    return sheet.slots.find(slot => 
      mmX >= slot.xMm && 
      mmX <= (slot.xMm + slot.widthMm) && 
      mmY >= slot.yMm && 
      mmY <= (slot.yMm + slot.heightMm)
    ) || null;
  }, [sheet, offsetX, offsetY, canvasScale]);

  // Drag & Drop handlers for dropping images directly onto slots
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOverCanvas(true);

    const slot = getSlotAtPoint(e.clientX, e.clientY);
    setHoveredSlotId(slot ? slot.id : null);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only reset if leaving container
    if (!containerRef.current?.contains(e.relatedTarget as Node)) {
      setIsDragOverCanvas(false);
      setHoveredSlotId(null);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    
    const targetSlot = getSlotAtPoint(e.clientX, e.clientY);
    setHoveredSlotId(null);

    // Case 1: Internal drag from Image Tray
    const internalImageId = e.dataTransfer.getData('application/printedbyben-image-id');
    if (internalImageId) {
      if (targetSlot) {
        dispatch({ type: 'ASSIGN_IMAGE_TO_SLOT', slotId: targetSlot.id, imageId: internalImageId });
        dispatch({ type: 'SET_ACTIVE_SLOT', slotId: targetSlot.id });
      }
      return;
    }

    // Case 2: External file drop from desktop/file explorer
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (files.length === 0) return;

      for (let i = 0; i < files.length; i++) {
        try {
          const imageAsset = await processUploadedImage(files[i]);
          dispatch({ type: 'ADD_IMAGE', image: imageAsset });

          // If dropping on a specific slot, assign first dropped file to it
          if (i === 0 && targetSlot) {
            dispatch({ type: 'ASSIGN_IMAGE_TO_SLOT', slotId: targetSlot.id, imageId: imageAsset.id });
            dispatch({ type: 'SET_ACTIVE_SLOT', slotId: targetSlot.id });
          }
        } catch (err) {
          console.error('Failed to process dropped image', err);
        }
      }
    }
  };

  if (!sheet) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-500">
        No active sheet
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`w-full h-full bg-slate-900/90 overflow-auto rounded-2xl shadow-inner relative flex items-center justify-center select-none transition-colors ${
        isDragOverCanvas ? 'ring-2 ring-indigo-500/50 bg-slate-900' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => {
        // Deselect if clicking blank canvas area
        dispatch({ type: 'SET_ACTIVE_SLOT', slotId: null });
      }}
    >
      <Stage width={dimensions.width} height={dimensions.height}>
        <Layer>
          <Group x={offsetX} y={offsetY} scaleX={canvasScale} scaleY={canvasScale}>
            {/* Paper Sheet Shadow and Surface */}
            <Rect
              x={0}
              y={0}
              width={sheetWidthPx}
              height={sheetHeightPx}
              fill="white"
              shadowColor="rgba(0,0,0,0.45)"
              shadowBlur={20 / canvasScale}
              shadowOffsetX={0}
              shadowOffsetY={8 / canvasScale}
              cornerRadius={2 / canvasScale}
            />

            {/* Individual Photo Slots */}
            {sheet.slots.map((slot: Slot) => {
              const image: ImageAsset | null = slot.imageId 
                ? state.present!.images.find((img: ImageAsset) => img.id === slot.imageId) || null 
                : null;
                
              return (
                <SlotView
                  key={slot.id}
                  slot={slot}
                  image={image}
                  isSelected={state.activeSlotId === slot.id}
                  isEditing={state.editingSlotId === slot.id}
                  isDropTarget={hoveredSlotId === slot.id}
                  canvasScale={canvasScale}
                  onSelect={() => {
                    dispatch({ type: 'SET_ACTIVE_SLOT', slotId: slot.id });
                  }}
                />
              );
            })}
          </Group>
        </Layer>

        {/* Bleed & Safe Zone Overlay */}
        <BleedOverlay
          sheet={sheet}
          canvasScale={canvasScale}
          sheetOffsetX={offsetX}
          sheetOffsetY={offsetY}
          visible={state.showBleedOverlay}
        />
      </Stage>

      {/* HTML Overlays (Progressive Floating Toolbar & Quick Edit Badges) */}
      {sheet.slots.map((slot: Slot) => {
        if (!slot.imageId) return null;
        
        const slotX = offsetX + mmToPx(slot.xMm) * canvasScale;
        const slotY = offsetY + mmToPx(slot.yMm) * canvasScale;
        const slotW = mmToPx(slot.widthMm) * canvasScale;
        const slotH = mmToPx(slot.heightMm) * canvasScale;
        
        const centerX = slotX + slotW / 2;
        const centerY = slotY + slotH / 2;
        
        const isSelected = state.activeSlotId === slot.id;
        const isEditing = state.editingSlotId === slot.id;

        if (!isSelected) return null;

        return (
          <div 
            key={`overlay-${slot.id}`}
            className="absolute pointer-events-none"
            style={{ left: centerX, top: centerY }}
          >
            {isEditing ? (
              <div className="pointer-events-auto">
                <SlotToolbar 
                  slot={slot} 
                  onClose={() => dispatch({ type: 'SET_EDITING_SLOT', slotId: null })} 
                />
              </div>
            ) : (
              <div className="pointer-events-auto absolute -top-3 -right-3 transform translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 z-40">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch({ type: 'SET_EDITING_SLOT', slotId: slot.id });
                  }}
                  className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-lg border border-indigo-400/40 flex items-center gap-1.5 text-xs font-semibold transition-all hover:scale-105 active:scale-95"
                  aria-label="Edit photo crop"
                  title="Adjust zoom, crop & rotation"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Edit Crop</span>
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* Helper Bar at bottom of canvas */}
      <div className="absolute bottom-3 left-4 text-[11px] text-slate-400 bg-slate-900/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
        <span>{sheet.widthMm} × {sheet.heightMm} mm Sheet • Click a photo to edit or drag new photos anywhere</span>
      </div>
    </div>
  );
}
