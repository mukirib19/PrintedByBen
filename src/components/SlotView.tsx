import { Group, Rect, Image as KonvaImage, Text, Line } from 'react-konva';
import useImage from 'use-image';
import type { KonvaEventObject } from 'konva/lib/Node';
import { mmToPx, pxToMm, MIN_ZOOM, MAX_ZOOM } from '../data/constants';
import { useProject } from '../state/ProjectContext';
import { getMinEffectiveDpi } from '../engine/dpiCalculator';
import type { Slot, ImageAsset } from '../types';

interface SlotViewProps {
  slot: Slot;
  image: ImageAsset | null;
  isSelected: boolean;
  isEditing: boolean;
  isDropTarget?: boolean;
  canvasScale: number;
  onSelect: () => void;
}

export function SlotView({ 
  slot, 
  image, 
  isSelected, 
  isEditing, 
  isDropTarget = false, 
  canvasScale, 
  onSelect 
}: SlotViewProps) {
  const { state, dispatch } = useProject();
  const [imgElement] = useImage(image?.dataUrl || '');
  
  const slotW = mmToPx(slot.widthMm);
  const slotH = mmToPx(slot.heightMm);

  // Precision cut mark length (2.5mm in px)
  const cutMarkLen = mmToPx(2.5);

  // ── Empty state rendering ─────────────────────────────────────────
  if (!image || !imgElement) {
    return (
      <Group
        x={mmToPx(slot.xMm)}
        y={mmToPx(slot.yMm)}
        onClick={onSelect}
        onTap={onSelect}
      >
        {/* Background */}
        <Rect
          x={0}
          y={0}
          width={slotW}
          height={slotH}
          fill={isDropTarget ? "#eef2ff" : (isSelected ? "#f8fafc" : "#f8fafc")}
          stroke={isDropTarget ? "#4f46e5" : (isSelected ? "#4f46e5" : "#cbd5e1")}
          strokeWidth={(isDropTarget || isSelected) ? 2.5 / canvasScale : 1.2 / canvasScale}
          dash={(isDropTarget || isSelected) ? undefined : [5 / canvasScale, 4 / canvasScale]}
          cornerRadius={2 / canvasScale}
        />

        {/* Selected Overlay */}
        {isSelected && (
          <Rect
            x={0}
            y={0}
            width={slotW}
            height={slotH}
            fill="rgba(79, 70, 229, 0.06)"
            listening={false}
          />
        )}

        {/* Placeholder Icon & Label */}
        <Group x={slotW / 2} y={slotH / 2} listening={false}>
          {/* Subtle Plus Icon */}
          <Line
            points={[-8 / canvasScale, 0, 8 / canvasScale, 0]}
            stroke={isDropTarget ? "#4f46e5" : (isSelected ? "#4f46e5" : "#94a3b8")}
            strokeWidth={2 / canvasScale}
          />
          <Line
            points={[0, -8 / canvasScale, 0, 8 / canvasScale]}
            stroke={isDropTarget ? "#4f46e5" : (isSelected ? "#4f46e5" : "#94a3b8")}
            strokeWidth={2 / canvasScale}
          />
          <Text
            text={isDropTarget ? "Drop Photo Here" : (isSelected ? "Selected Slot" : "Click / Drag Photo")}
            x={-60 / canvasScale}
            y={14 / canvasScale}
            width={120 / canvasScale}
            align="center"
            fontSize={9 / canvasScale}
            fontStyle={isDropTarget || isSelected ? "bold" : "normal"}
            fill={isDropTarget ? "#4f46e5" : (isSelected ? "#4f46e5" : "#94a3b8")}
            fontFamily="Inter, system-ui, sans-serif"
          />
        </Group>

        {/* Slot Crop / Cut Marks when enabled */}
        {state.cutGuidesVisible && (
          <Group listening={false}>
            {/* Top-Left */}
            <Line points={[-cutMarkLen, 0, 0, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            <Line points={[0, -cutMarkLen, 0, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            {/* Top-Right */}
            <Line points={[slotW, 0, slotW + cutMarkLen, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            <Line points={[slotW, -cutMarkLen, slotW, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            {/* Bottom-Left */}
            <Line points={[-cutMarkLen, slotH, 0, slotH]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            <Line points={[0, slotH, 0, slotH + cutMarkLen]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            {/* Bottom-Right */}
            <Line points={[slotW, slotH, slotW + cutMarkLen, slotH]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
            <Line points={[slotW, slotH, slotW, slotH + cutMarkLen]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          </Group>
        )}
      </Group>
    );
  }

  // ── Populated slot calculations ────────────────────────────────────
  const coverScale = Math.max(
    slotW / image.naturalWidthPx,
    slotH / image.naturalHeightPx
  );
  
  const finalScale = coverScale * slot.crop.zoom;
  
  const renderedW = image.naturalWidthPx * finalScale;
  const renderedH = image.naturalHeightPx * finalScale;
  
  const minX = slotW - renderedW;
  const maxX = 0;
  const minY = slotH - renderedH;
  const maxY = 0;

  // Base centre position (if offset is 0, image is centered)
  const baseCenterX = (slotW - renderedW) / 2;
  const baseCenterY = (slotH - renderedH) / 2;
  
  // Current image position including offset
  const imgX = baseCenterX + mmToPx(slot.crop.offsetXmm);
  const imgY = baseCenterY + mmToPx(slot.crop.offsetYmm);

  const handleDragMove = (e: KonvaEventObject<DragEvent>) => {
    const node = e.target;
    let newX = node.x() - renderedW / 2;
    let newY = node.y() - renderedH / 2;

    // Clamp
    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    node.x(newX + renderedW / 2);
    node.y(newY + renderedH / 2);
  };

  const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
    const node = e.target;
    const currentLeft = node.x() - renderedW / 2;
    const currentTop = node.y() - renderedH / 2;
    const newOffsetX = pxToMm(currentLeft - baseCenterX);
    const newOffsetY = pxToMm(currentTop - baseCenterY);
    
    dispatch({
      type: 'UPDATE_SLOT_CROP',
      slotId: slot.id,
      crop: {
        ...slot.crop,
        offsetXmm: newOffsetX,
        offsetYmm: newOffsetY,
      }
    });
  };

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    
    const scaleBy = 1.08;
    const newZoom = e.evt.deltaY < 0 
      ? Math.min(MAX_ZOOM, slot.crop.zoom * scaleBy)
      : Math.max(MIN_ZOOM, slot.crop.zoom / scaleBy);
      
    if (newZoom !== slot.crop.zoom) {
      const newFinalScale = coverScale * newZoom;
      const newRenderedW = image.naturalWidthPx * newFinalScale;
      const newRenderedH = image.naturalHeightPx * newFinalScale;
      
      const newMinX = slotW - newRenderedW;
      const newMinY = slotH - newRenderedH;
      
      const newBaseCenterX = (slotW - newRenderedW) / 2;
      const newBaseCenterY = (slotH - newRenderedH) / 2;
      
      let currentX = baseCenterX + mmToPx(slot.crop.offsetXmm);
      let currentY = baseCenterY + mmToPx(slot.crop.offsetYmm);
      
      currentX = Math.max(newMinX, Math.min(currentX, 0));
      currentY = Math.max(newMinY, Math.min(currentY, 0));
      
      const newOffsetX = pxToMm(currentX - newBaseCenterX);
      const newOffsetY = pxToMm(currentY - newBaseCenterY);
      
      dispatch({
        type: 'UPDATE_SLOT_CROP',
        slotId: slot.id,
        crop: {
          ...slot.crop,
          zoom: newZoom,
          offsetXmm: newOffsetX,
          offsetYmm: newOffsetY,
        }
      });
    }
  };

  const dpi = getMinEffectiveDpi(slot, image);
  const showDpiWarning = dpi < 300;

  return (
    <Group
      x={mmToPx(slot.xMm)}
      y={mmToPx(slot.yMm)}
      onClick={onSelect}
      onTap={onSelect}
    >
      {/* Clipped photo area */}
      <Group clip={{ x: 0, y: 0, width: slotW, height: slotH }}>
        <KonvaImage
          image={imgElement}
          x={imgX + renderedW / 2}
          y={imgY + renderedH / 2}
          width={renderedW}
          height={renderedH}
          offsetX={renderedW / 2}
          offsetY={renderedH / 2}
          rotation={slot.crop.rotationDeg || 0}
          draggable={isEditing}
          onDragMove={isEditing ? handleDragMove : undefined}
          onDragEnd={isEditing ? handleDragEnd : undefined}
          onWheel={isEditing ? handleWheel : undefined}
        />

        {/* Selected translucent tint */}
        {isSelected && (
          <Rect
            x={0}
            y={0}
            width={slotW}
            height={slotH}
            fill="rgba(79, 70, 229, 0.08)"
            listening={false}
          />
        )}
      </Group>
      
      {/* Slot Outline & Selection Glow */}
      <Rect
        x={0}
        y={0}
        width={slotW}
        height={slotH}
        stroke={
          isDropTarget 
            ? "#4f46e5" 
            : isSelected 
              ? "#4f46e5" 
              : state.borderVisible 
                ? "#0f172a" 
                : "#e2e8f0"
        }
        strokeWidth={
          (isDropTarget || isSelected)
            ? 3 / canvasScale 
            : state.borderVisible 
              ? 1 / canvasScale 
              : 0.5 / canvasScale
        }
        shadowColor={isSelected ? "rgba(79, 70, 229, 0.35)" : undefined}
        shadowBlur={isSelected ? 8 / canvasScale : 0}
        cornerRadius={1 / canvasScale}
        listening={false}
      />
      
      {/* DPI Warning Badge */}
      {showDpiWarning && (
        <Group x={4 / canvasScale} y={4 / canvasScale} listening={false}>
          <Rect
            x={0}
            y={0}
            width={125 / canvasScale}
            height={28 / canvasScale}
            fill="#d97706"
            cornerRadius={4 / canvasScale}
          />
          <Text
            text="Low resolution warning"
            x={6 / canvasScale}
            y={4 / canvasScale}
            fontSize={8.5 / canvasScale}
            fontStyle="bold"
            fill="white"
            fontFamily="Inter, system-ui, sans-serif"
          />
          <Text
            text={`${dpi} DPI (300 recommended)`}
            x={6 / canvasScale}
            y={15 / canvasScale}
            fontSize={7 / canvasScale}
            fill="rgba(255, 255, 255, 0.95)"
            fontFamily="Inter, system-ui, sans-serif"
          />
        </Group>
      )}

      {/* Real Cutting Guides / Crop Marks */}
      {state.cutGuidesVisible && (
        <Group listening={false}>
          {/* Top-Left */}
          <Line points={[-cutMarkLen, 0, 0, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          <Line points={[0, -cutMarkLen, 0, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          {/* Top-Right */}
          <Line points={[slotW, 0, slotW + cutMarkLen, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          <Line points={[slotW, -cutMarkLen, slotW, 0]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          {/* Bottom-Left */}
          <Line points={[-cutMarkLen, slotH, 0, slotH]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          <Line points={[0, slotH, 0, slotH + cutMarkLen]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          {/* Bottom-Right */}
          <Line points={[slotW, slotH, slotW + cutMarkLen, slotH]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
          <Line points={[slotW, slotH, slotW, slotH + cutMarkLen]} stroke="#475569" strokeWidth={0.75 / canvasScale} />
        </Group>
      )}
    </Group>
  );
}
