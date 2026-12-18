import { CanvasObject, CanvasPoint, CanvasShapeType } from '../types/studysprint';
import { generateId } from './storage';

export type ResizeHandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function normalizeBounds(x1: number, y1: number, x2: number, y2: number): Bounds {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const width = Math.max(1, Math.abs(x2 - x1));
  const height = Math.max(1, Math.abs(y2 - y1));
  return { x, y, width, height };
}

export function computePointsBounds(points: CanvasPoint[], padding = 4): Bounds {
  if (points.length === 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  return {
    x: minX - padding,
    y: minY - padding,
    width: Math.max(8, maxX - minX + padding * 2),
    height: Math.max(8, maxY - minY + padding * 2),
  };
}

/**
 * Builds a smooth quadratic Bezier SVG path string from CanvasPoint[]
 * so freehand pen & highlighter strokes render cleanly without jagged vertices.
 */
export function buildSmoothFreehandPath(points: CanvasPoint[]): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} L ${(p.x + 0.5).toFixed(2)} ${(p.y + 0.5).toFixed(2)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
  }
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

/**
 * Builds SVG path data for any of the 8 supported Notes Studio shapes
 * inside the bounding box (x, y, width, height) or directional points for line/arrow.
 */
export function buildShapePathData(
  shapeType: CanvasShapeType,
  x: number,
  y: number,
  width: number,
  height: number,
  points?: CanvasPoint[]
): { path: string; closed: boolean } {
  const w = Math.max(1, width);
  const h = Math.max(1, height);

  if (shapeType === 'line' || shapeType === 'arrow') {
    const p0 = points && points.length >= 2 ? points[0] : { x, y: y + h };
    const p1 = points && points.length >= 2 ? points[1] : { x: x + w, y };
    if (shapeType === 'line') {
      return {
        path: `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
        closed: false,
      };
    }
    const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    const headLen = Math.min(20, Math.max(10, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 0.22));
    const leftX = p1.x - headLen * Math.cos(angle - Math.PI / 6);
    const leftY = p1.y - headLen * Math.sin(angle - Math.PI / 6);
    const rightX = p1.x - headLen * Math.cos(angle + Math.PI / 6);
    const rightY = p1.y - headLen * Math.sin(angle + Math.PI / 6);
    return {
      path: `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} M ${leftX.toFixed(2)} ${leftY.toFixed(2)} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L ${rightX.toFixed(2)} ${rightY.toFixed(2)}`,
      closed: false,
    };
  }

  if (shapeType === 'rect') {
    return {
      path: `M ${x.toFixed(2)} ${y.toFixed(2)} H ${(x + w).toFixed(2)} V ${(y + h).toFixed(2)} H ${x.toFixed(2)} Z`,
      closed: true,
    };
  }

  if (shapeType === 'ellipse') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = w / 2;
    const ry = h / 2;
    return {
      path: `M ${(cx - rx).toFixed(2)} ${cy.toFixed(2)} A ${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 0 ${(cx + rx).toFixed(2)} ${cy.toFixed(2)} A ${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 0 ${(cx - rx).toFixed(2)} ${cy.toFixed(2)} Z`,
      closed: true,
    };
  }

  if (shapeType === 'triangle') {
    const topX = x + w / 2;
    const rightX = x + w;
    const bottomY = y + h;
    return {
      path: `M ${topX.toFixed(2)} ${y.toFixed(2)} L ${rightX.toFixed(2)} ${bottomY.toFixed(2)} L ${x.toFixed(2)} ${bottomY.toFixed(2)} Z`,
      closed: true,
    };
  }

  if (shapeType === 'diamond') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return {
      path: `M ${cx.toFixed(2)} ${y.toFixed(2)} L ${(x + w).toFixed(2)} ${cy.toFixed(2)} L ${cx.toFixed(2)} ${(y + h).toFixed(2)} L ${x.toFixed(2)} ${cy.toFixed(2)} Z`,
      closed: true,
    };
  }

  if (shapeType === 'star') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const outerRx = w / 2;
    const outerRy = h / 2;
    const innerRx = outerRx * 0.42;
    const innerRy = outerRy * 0.42;
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const rx = i % 2 === 0 ? outerRx : innerRx;
      const ry = i % 2 === 0 ? outerRy : innerRy;
      const px = cx + rx * Math.cos(angle);
      const py = cy + ry * Math.sin(angle);
      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`);
    }
    return { path: `${pts.join(' ')} Z`, closed: true };
  }

  // Heart shape scaled to bounding box
  const cx = x + w / 2;
  const topDipY = y + h * 0.28;
  const bottomY = y + h * 0.96;
  return {
    path: `M ${cx.toFixed(2)} ${bottomY.toFixed(2)} C ${(x + w * 0.05).toFixed(2)} ${(y + h * 0.68).toFixed(2)} ${x.toFixed(2)} ${(y + h * 0.34).toFixed(2)} ${(x + w * 0.22).toFixed(2)} ${(y + h * 0.14).toFixed(2)} C ${(x + w * 0.36).toFixed(2)} ${(y + h * 0.02).toFixed(2)} ${cx.toFixed(2)} ${(y + h * 0.12).toFixed(2)} ${cx.toFixed(2)} ${topDipY.toFixed(2)} C ${cx.toFixed(2)} ${(y + h * 0.12).toFixed(2)} ${(x + w * 0.64).toFixed(2)} ${(y + h * 0.02).toFixed(2)} ${(x + w * 0.78).toFixed(2)} ${(y + h * 0.14).toFixed(2)} C ${(x + w).toFixed(2)} ${(y + h * 0.34).toFixed(2)} ${(x + w * 0.95).toFixed(2)} ${(y + h * 0.68).toFixed(2)} ${cx.toFixed(2)} ${bottomY.toFixed(2)} Z`,
    closed: true,
  };
}

export function getObjectBounds(obj: CanvasObject): Bounds {
  if (obj.kind === 'freehand' && obj.points && obj.points.length > 0) {
    return computePointsBounds(obj.points, Math.max(4, obj.strokeWidth));
  }
  return {
    x: obj.x,
    y: obj.y,
    width: Math.max(12, obj.width),
    height: Math.max(12, obj.height),
  };
}

export function getSelectionBounds(objects: CanvasObject[]): Bounds | null {
  if (objects.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const obj of objects) {
    const b = getObjectBounds(obj);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function unrotatePoint(px: number, py: number, cx: number, cy: number, rotationDeg = 0): CanvasPoint {
  if (!rotationDeg) return { x: px, y: py };
  const rad = (-rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - cx;
  const dy = py - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

export function hitTestCanvasObject(obj: CanvasObject, px: number, py: number, tolerance = 8): boolean {
  const b = getObjectBounds(obj);
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const pt = unrotatePoint(px, py, cx, cy, obj.rotation || 0);

  if (obj.kind === 'freehand' && obj.points && obj.points.length > 0) {
    const tol = Math.max(tolerance, obj.strokeWidth + 6);
    if (obj.points.length === 1) {
      return Math.hypot(pt.x - obj.points[0].x, pt.y - obj.points[0].y) <= tol;
    }
    for (let i = 0; i < obj.points.length - 1; i++) {
      const d = distanceToSegment(
        pt.x,
        pt.y,
        obj.points[i].x,
        obj.points[i].y,
        obj.points[i + 1].x,
        obj.points[i + 1].y
      );
      if (d <= tol) return true;
    }
    return false;
  }

  if (
    obj.kind === 'shape' &&
    (obj.shapeType === 'line' || obj.shapeType === 'arrow') &&
    obj.points &&
    obj.points.length >= 2
  ) {
    const tol = Math.max(tolerance, obj.strokeWidth + 6);
    return (
      distanceToSegment(pt.x, pt.y, obj.points[0].x, obj.points[0].y, obj.points[1].x, obj.points[1].y) <= tol
    );
  }

  return (
    pt.x >= b.x - tolerance &&
    pt.x <= b.x + b.width + tolerance &&
    pt.y >= b.y - tolerance &&
    pt.y <= b.y + b.height + tolerance
  );
}

export function findTopHitObject(objects: CanvasObject[], px: number, py: number, tolerance = 8): CanvasObject | null {
  for (let i = objects.length - 1; i >= 0; i--) {
    if (hitTestCanvasObject(objects[i], px, py, tolerance)) {
      return objects[i];
    }
  }
  return null;
}

export function getResizeHandles(b: Bounds): { id: ResizeHandleId; x: number; y: number; cursor: string }[] {
  const mx = b.x + b.width / 2;
  const my = b.y + b.height / 2;
  const rx = b.x + b.width;
  const by = b.y + b.height;
  return [
    { id: 'nw', x: b.x, y: b.y, cursor: 'nwse-resize' },
    { id: 'n', x: mx, y: b.y, cursor: 'ns-resize' },
    { id: 'ne', x: rx, y: b.y, cursor: 'nesw-resize' },
    { id: 'e', x: rx, y: my, cursor: 'ew-resize' },
    { id: 'se', x: rx, y: by, cursor: 'nwse-resize' },
    { id: 's', x: mx, y: by, cursor: 'ns-resize' },
    { id: 'sw', x: b.x, y: by, cursor: 'nesw-resize' },
    { id: 'w', x: b.x, y: my, cursor: 'ew-resize' },
  ];
}

export function translateCanvasObject(obj: CanvasObject, dx: number, dy: number): CanvasObject {
  if (obj.locked) return obj;
  return {
    ...obj,
    x: obj.x + dx,
    y: obj.y + dy,
    points: obj.points ? obj.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) : undefined,
  };
}

export function resizeCanvasObject(
  original: CanvasObject,
  handle: ResizeHandleId,
  dx: number,
  dy: number
): CanvasObject {
  if (original.locked) return original;
  const origBounds = getObjectBounds(original);
  let { x, y, width, height } = origBounds;
  const minSize = 18;

  if (handle.includes('e')) {
    width = Math.max(minSize, origBounds.width + dx);
  }
  if (handle.includes('s')) {
    height = Math.max(minSize, origBounds.height + dy);
  }
  if (handle.includes('w')) {
    const nextWidth = Math.max(minSize, origBounds.width - dx);
    x = origBounds.x + (origBounds.width - nextWidth);
    width = nextWidth;
  }
  if (handle.includes('n')) {
    const nextHeight = Math.max(minSize, origBounds.height - dy);
    y = origBounds.y + (origBounds.height - nextHeight);
    height = nextHeight;
  }

  const scaleX = width / Math.max(1, origBounds.width);
  const scaleY = height / Math.max(1, origBounds.height);

  const scaledPoints = original.points
    ? original.points.map((p) => ({
        ...p,
        x: x + (p.x - origBounds.x) * scaleX,
        y: y + (p.y - origBounds.y) * scaleY,
      }))
    : undefined;

  return {
    ...original,
    x,
    y,
    width,
    height,
    points: scaledPoints,
    fontSize:
      original.kind === 'text' && original.fontSize
        ? Math.max(11, Math.min(54, Math.round(original.fontSize * Math.sqrt(scaleX * scaleY))))
        : original.fontSize,
  };
}

export function bringObjectsForward(objects: CanvasObject[], selectedIds: Set<string>): CanvasObject[] {
  const next = [...objects];
  for (let i = next.length - 2; i >= 0; i--) {
    if (selectedIds.has(next[i].id) && !selectedIds.has(next[i + 1].id)) {
      const tmp = next[i];
      next[i] = next[i + 1];
      next[i + 1] = tmp;
    }
  }
  return next;
}

export function sendObjectsBackward(objects: CanvasObject[], selectedIds: Set<string>): CanvasObject[] {
  const next = [...objects];
  for (let i = 1; i < next.length; i++) {
    if (selectedIds.has(next[i].id) && !selectedIds.has(next[i - 1].id)) {
      const tmp = next[i];
      next[i] = next[i - 1];
      next[i - 1] = tmp;
    }
  }
  return next;
}

export function duplicateCanvasObjects(selected: CanvasObject[], offset = 18): CanvasObject[] {
  return selected.map((obj) => ({
    ...obj,
    id: generateId('obj'),
    locked: false,
    x: obj.x + offset,
    y: obj.y + offset,
    points: obj.points ? obj.points.map((p) => ({ ...p, x: p.x + offset, y: p.y + offset })) : undefined,
  }));
}
