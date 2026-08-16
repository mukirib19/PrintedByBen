import { Group, Rect, Image as KonvaImage, Text } from 'react-konva';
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
  canvasScale: number;
  onSelect: () => void;
}

export function SlotView({ slot, image, isSelected, isEditing, canvasScale, onSelect }: SlotViewProps) {
  const { state, dispatch } = useProject();
  const [imgElement] = useImage(image?.dataUrl || '');
  
  const slotW = mmToPx(slot.widthMm);
  const slotH = mmToPx(slot.heightMm);

  // Default empty state rendering
  if (!image || !imgElement) {
    return (
      <Group
        x={mmToPx(slot.xMm)}
        y={mmToPx(slot.yMm)}
        onClick={onSelect}
        onTap={onSelect}
      >
        <Rect
          x={0}
          y={0}
          width={slotW}
          height={slotH}
          fill="#f1f3f5"
          stroke={isSelected ? "#3b82f6" : "#cbd5e1"}
          strokeWidth={isSelected ? 2 / canvasScale : 1 / canvasScale}
        />
      </Group>
    );
  }

  // Cover-fit calculation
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
    let newX = node.x();
    let newY = node.y();

    // Clamp
    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    node.x(newX);
    node.y(newY);
  };

  const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
    const node = e.target;
    const newOffsetX = pxToMm(node.x() - baseCenterX);
    const newOffsetY = pxToMm(node.y() - baseCenterY);
    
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

  // TODO (Phase 3): Implement pinch-to-zoom touch handlers

  const dpi = getMinEffectiveDpi(slot, image);
  const showDpiWarning = dpi < 300;

  return (
    <Group
      x={mmToPx(slot.xMm)}
      y={mmToPx(slot.yMm)}
      clip={{ x: 0, y: 0, width: slotW, height: slotH }}
      onClick={onSelect}
      onTap={onSelect}
    >
      <KonvaImage
        image={imgElement}
        x={imgX}
        y={imgY}
        width={renderedW}
        height={renderedH}
        draggable={isEditing}
        onDragMove={isEditing ? handleDragMove : undefined}
        onDragEnd={isEditing ? handleDragEnd : undefined}
        onWheel={isEditing ? handleWheel : undefined}
      />
      
      <Rect
        x={0}
        y={0}
        width={slotW}
        height={slotH}
        stroke={isSelected ? "#10b981" : (state.borderVisible ? "#000000" : undefined)}
        strokeWidth={isSelected ? 3 / canvasScale : (state.borderVisible ? 1 / canvasScale : 0)}
        listening={false}
      />
      
      {showDpiWarning && (
        <Group x={4 / canvasScale} y={4 / canvasScale} listening={false}>
          <Rect
            x={0}
            y={0}
            width={120 / canvasScale}
            height={28 / canvasScale}
            fill="#f59e0b"
            cornerRadius={4 / canvasScale}
          />
          <Text
            text="This photo may look blurry when printed"
            x={6 / canvasScale}
            y={4 / canvasScale}
            fontSize={9 / canvasScale}
            fontStyle="bold"
            fill="white"
            fontFamily="Inter, sans-serif"
          />
          <Text
            text={`${dpi} DPI (300 recommended)`}
            x={6 / canvasScale}
            y={16 / canvasScale}
            fontSize={7 / canvasScale}
            fill="rgba(255, 255, 255, 0.9)"
            fontFamily="Inter, sans-serif"
          />
        </Group>
      )}
    </Group>
  );
}
