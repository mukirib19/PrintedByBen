import { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Group, Rect } from 'react-konva';
import { useProject } from '../state/ProjectContext';
import { mmToPx } from '../data/constants';
import { SlotView } from './SlotView';
import { BleedOverlay } from './BleedOverlay';
import { SlotToolbar } from './shared/SlotToolbar';
import type { Slot, ImageAsset } from '../types';

export function SheetCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, dispatch } = useProject();
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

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

  if (!sheet) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-500">
        No active sheet
      </div>
    );
  }

  const sheetWidthPx = mmToPx(sheet.widthMm);
  const sheetHeightPx = mmToPx(sheet.heightMm);

  let canvasScale = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (dimensions.width > 0 && dimensions.height > 0) {
    canvasScale = Math.min(
      dimensions.width / sheetWidthPx,
      dimensions.height / sheetHeightPx
    ) * 0.9; 

    offsetX = (dimensions.width - sheetWidthPx * canvasScale) / 2;
    offsetY = (dimensions.height - sheetHeightPx * canvasScale) / 2;
  }

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full bg-[#1a1a2e] overflow-hidden rounded-lg shadow-inner relative"
      onClick={() => {
        // Deselect if clicking outside any slot/toolbar
        dispatch({ type: 'SET_ACTIVE_SLOT', slotId: null });
      }}
    >
      <Stage width={dimensions.width} height={dimensions.height}>
        <Layer>
          <Group x={offsetX} y={offsetY} scaleX={canvasScale} scaleY={canvasScale}>
            <Rect
              x={0}
              y={0}
              width={sheetWidthPx}
              height={sheetHeightPx}
              fill="white"
              shadowColor="rgba(0,0,0,0.3)"
              shadowBlur={15 / canvasScale}
              shadowOffsetX={5 / canvasScale}
              shadowOffsetY={5 / canvasScale}
            />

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
                  canvasScale={canvasScale}
                  onSelect={() => {
                    dispatch({ type: 'SET_ACTIVE_SLOT', slotId: slot.id });
                  }}
                />
              );
            })}
          </Group>
        </Layer>

        <BleedOverlay
          sheet={sheet}
          canvasScale={canvasScale}
          sheetOffsetX={offsetX}
          sheetOffsetY={offsetY}
          visible={state.showBleedOverlay}
        />
      </Stage>

      {/* HTML Overlays (Progressive Disclosure Toolbars) */}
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

        // If not selected, don't show any overlay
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
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch({ type: 'SET_EDITING_SLOT', slotId: slot.id });
                }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-lg border border-slate-200 text-slate-700 hover:text-indigo-600 hover:bg-white flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-label="Edit photo"
                title="Edit photo"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
