import { Layer, Group, Rect, Line } from 'react-konva';
import { mmToPx } from '../data/constants';
import type { Sheet } from '../types';

interface BleedOverlayProps {
  sheet: Sheet;
  canvasScale: number;
  sheetOffsetX: number;
  sheetOffsetY: number;
  visible: boolean;
}

export function BleedOverlay({ sheet, canvasScale, sheetOffsetX, sheetOffsetY, visible }: BleedOverlayProps) {
  if (!visible) return null;

  const widthPx = mmToPx(sheet.widthMm);
  const heightPx = mmToPx(sheet.heightMm);
  const safeZoneInsetPx = mmToPx(2);

  return (
    <Layer>
      <Group
        x={sheetOffsetX}
        y={sheetOffsetY}
        scaleX={canvasScale}
        scaleY={canvasScale}
      >
        {/* Trim line - red dashed */}
        <Rect
          x={0}
          y={0}
          width={widthPx}
          height={heightPx}
          stroke="red"
          strokeWidth={2 / canvasScale}
          dash={[5 / canvasScale, 5 / canvasScale]}
          listening={false}
        />
        
        {/* Safe zone - green solid semi-transparent */}
        <Line
          points={[
            safeZoneInsetPx, safeZoneInsetPx,
            widthPx - safeZoneInsetPx, safeZoneInsetPx,
            widthPx - safeZoneInsetPx, heightPx - safeZoneInsetPx,
            safeZoneInsetPx, heightPx - safeZoneInsetPx,
            safeZoneInsetPx, safeZoneInsetPx,
          ]}
          stroke="rgba(34, 197, 94, 0.8)"
          strokeWidth={1.5 / canvasScale}
          closed
          listening={false}
        />
      </Group>
    </Layer>
  );
}
