import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BringToFront,
  Check,
  Circle,
  ClipboardPaste,
  Copy,
  Diamond,
  Eraser,
  Hand,
  Heart,
  Highlighter,
  Lock,
  Minus,
  MousePointer2,
  Palette,
  PenTool,
  Redo2,
  RotateCw,
  SendToBack,
  Shapes,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CanvasObject, CanvasPoint, CanvasShapeType } from '../types/studysprint';
import {
  buildShapePathData,
  buildSmoothFreehandPath,
  computePointsBounds,
  duplicateCanvasObjects,
  findTopHitObject,
  getObjectBounds,
  getResizeHandles,
  getSelectionBounds,
  normalizeBounds,
  resizeCanvasObject,
  ResizeHandleId,
  sendObjectsBackward,
  bringObjectsForward,
  translateCanvasObject,
} from '../utils/canvasGeometry';
import { generateId } from '../utils/storage';

export type DrawingTool = 'select' | 'pen' | 'highlighter' | 'text' | 'shape' | 'eraser' | 'pan';

interface NotesDrawingCanvasProps {
  pageId: string;
  objects: CanvasObject[];
  legacyDataUrl?: string;
  drawingMode: boolean;
  onToggleDrawingMode: () => void;
  onChangeObjects: (nextObjects: CanvasObject[], clearLegacy?: boolean) => void;
}

const LOGICAL_WIDTH = 860;
const LOGICAL_HEIGHT = 560;

const STROKE_COLORS = [
  '#172033',
  '#4F46E5',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
  '#FFFFFF',
];

const FILL_COLORS = [
  'transparent',
  'rgba(99, 102, 241, 0.22)',
  'rgba(6, 182, 212, 0.22)',
  'rgba(16, 185, 129, 0.22)',
  'rgba(245, 158, 11, 0.24)',
  'rgba(239, 68, 68, 0.22)',
  'rgba(236, 72, 153, 0.22)',
  '#EEF2FF',
  '#FEF3C7',
];

const SHAPE_OPTIONS: {
  id: CanvasShapeType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'rect', label: 'Rectangle', icon: Square },
  { id: 'ellipse', label: 'Circle', icon: Circle },
  { id: 'triangle', label: 'Triangle', icon: Triangle },
  { id: 'diamond', label: 'Diamond', icon: Diamond },
  { id: 'star', label: 'Star', icon: Star },
  { id: 'heart', label: 'Heart', icon: Heart },
];

type InteractionState =
  | { type: 'idle' }
  | { type: 'drawing-freehand'; draftId: string; points: CanvasPoint[]; strokeWidth: number; opacity: number }
  | { type: 'drawing-shape'; start: CanvasPoint; current: CanvasPoint }
  | { type: 'moving'; start: CanvasPoint; initialObjects: CanvasObject[] }
  | { type: 'resizing'; handle: ResizeHandleId; start: CanvasPoint; targetId: string; initialObject: CanvasObject }
  | { type: 'rotating'; center: CanvasPoint; targetId: string; initialObjects: CanvasObject[] }
  | { type: 'erasing'; erasedIds: Set<string>; initialObjects: CanvasObject[] }
  | { type: 'panning'; startClientX: number; startClientY: number; startPanX: number; startPanY: number };

export const NotesDrawingCanvas: React.FC<NotesDrawingCanvasProps> = ({
  pageId,
  objects,
  legacyDataUrl,
  drawingMode,
  onToggleDrawingMode,
  onChangeObjects,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);

  const [tool, setTool] = useState<DrawingTool>('pen');
  const [selectedShape, setSelectedShape] = useState<CanvasShapeType>('rect');
  const [shapePanelOpen, setShapePanelOpen] = useState(false);
  const [stylePanelOpen, setStylePanelOpen] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#4F46E5');
  const [fillMode, setFillMode] = useState<'solid' | 'transparent'>('transparent');
  const [solidFillColor, setSolidFillColor] = useState('rgba(99, 102, 241, 0.22)');
  const [strokeWidth, setStrokeWidth] = useState(3);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [clipboard, setClipboard] = useState<CanvasObject[]>([]);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [undoStack, setUndoStack] = useState<CanvasObject[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasObject[][]>([]);

  const [interaction, setInteraction] = useState<InteractionState>({ type: 'idle' });
  const [liveObjects, setLiveObjects] = useState<CanvasObject[]>(objects);

  const [textDraft, setTextDraft] = useState<{
    editingId: string | null;
    x: number;
    y: number;
    value: string;
  } | null>(null);

  // Sync when page changes or external updates happen while idle
  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
    setSelectedIds(new Set());
    setTextDraft(null);
    setConfirmClearOpen(false);
    setInteraction({ type: 'idle' });
  }, [pageId]);

  useEffect(() => {
    if (interaction.type === 'idle') {
      setLiveObjects(objects);
    }
  }, [objects, interaction.type]);

  useEffect(() => {
    if (textDraft && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [textDraft]);

  const effectiveFillColor = useMemo(() => {
    if (fillMode === 'transparent') return 'transparent';
    return solidFillColor === 'transparent' ? 'rgba(99, 102, 241, 0.22)' : solidFillColor;
  }, [fillMode, solidFillColor]);

  const commitObjects = useCallback(
    (nextObjects: CanvasObject[], recordUndo = true, clearLegacy = false) => {
      if (recordUndo) {
        setUndoStack((prev) => [...prev.slice(-39), objects]);
        setRedoStack([]);
      }
      setLiveObjects(nextObjects);
      onChangeObjects(nextObjects, clearLegacy);
    },
    [objects, onChangeObjects]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, objects]);
    setSelectedIds(new Set());
    setLiveObjects(prev);
    onChangeObjects(prev);
  }, [undoStack, objects, onChangeObjects]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, objects]);
    setSelectedIds(new Set());
    setLiveObjects(next);
    onChangeObjects(next);
  }, [redoStack, objects, onChangeObjects]);

  const selectedObjects = useMemo(
    () => liveObjects.filter((o) => selectedIds.has(o.id)),
    [liveObjects, selectedIds]
  );

  const allSelectedLocked = useMemo(
    () => selectedObjects.length > 0 && selectedObjects.every((o) => Boolean(o.locked)),
    [selectedObjects]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const next = liveObjects.filter((o) => !(selectedIds.has(o.id) && !o.locked));
    if (next.length === liveObjects.length) return;
    setSelectedIds(new Set());
    commitObjects(next);
  }, [liveObjects, selectedIds, commitObjects]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedObjects.length === 0) return;
    const clones = duplicateCanvasObjects(selectedObjects, 20);
    commitObjects([...liveObjects, ...clones]);
    setSelectedIds(new Set(clones.map((c) => c.id)));
  }, [selectedObjects, liveObjects, commitObjects]);

  const handleCopySelected = useCallback(() => {
    if (selectedObjects.length === 0) return;
    setClipboard(selectedObjects.map((o) => ({ ...o })));
  }, [selectedObjects]);

  const handlePaste = useCallback(() => {
    if (clipboard.length === 0) return;
    const clones = duplicateCanvasObjects(clipboard, 24);
    commitObjects([...liveObjects, ...clones]);
    setSelectedIds(new Set(clones.map((c) => c.id)));
    setTool('select');
  }, [clipboard, liveObjects, commitObjects]);

  const handleToggleLockSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const lockNext = !allSelectedLocked;
    const next = liveObjects.map((o) => (selectedIds.has(o.id) ? { ...o, locked: lockNext } : o));
    commitObjects(next);
  }, [selectedIds, allSelectedLocked, liveObjects, commitObjects]);

  const handleBringForward = useCallback(() => {
    if (selectedIds.size === 0) return;
    commitObjects(bringObjectsForward(liveObjects, selectedIds));
  }, [liveObjects, selectedIds, commitObjects]);

  const handleSendBackward = useCallback(() => {
    if (selectedIds.size === 0) return;
    commitObjects(sendObjectsBackward(liveObjects, selectedIds));
  }, [liveObjects, selectedIds, commitObjects]);

  // Keyboard shortcuts when drawing mode is active
  useEffect(() => {
    if (!drawingMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (textDraft) {
        if (e.key === 'Escape') {
          setTextDraft(null);
        }
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 'c') {
        if (selectedIds.size > 0) {
          e.preventDefault();
          handleCopySelected();
        }
      } else if (mod && e.key.toLowerCase() === 'v') {
        if (clipboard.length > 0) {
          e.preventDefault();
          handlePaste();
        }
      } else if (mod && e.key.toLowerCase() === 'd') {
        if (selectedIds.size > 0) {
          e.preventDefault();
          handleDuplicateSelected();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.size > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        setSelectedIds(new Set());
        setShapePanelOpen(false);
        setStylePanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    drawingMode,
    textDraft,
    selectedIds,
    clipboard.length,
    handleUndo,
    handleRedo,
    handleCopySelected,
    handlePaste,
    handleDuplicateSelected,
    handleDeleteSelected,
  ]);

  // Convert pointer screen coords to logical SVG canvas coordinates taking zoom & pan into account
  const toCanvasPoint = (e: React.PointerEvent<SVGSVGElement>): CanvasPoint => {
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH;
    const rawY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT;
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    const x = (rawX - cx - pan.x) / zoom + cx;
    const y = (rawY - cy - pan.y) / zoom + cy;
    return {
      x: Math.max(-200, Math.min(LOGICAL_WIDTH + 200, x)),
      y: Math.max(-200, Math.min(LOGICAL_HEIGHT + 200, y)),
      pressure: typeof e.pressure === 'number' && e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const commitTextDraft = () => {
    if (!textDraft) return;
    const trimmed = textDraft.value.trim();
    if (!trimmed) {
      setTextDraft(null);
      return;
    }
    const lines = trimmed.split('\n');
    const maxLineChars = Math.max(...lines.map((l) => l.length), 6);
    const fontSize = Math.max(14, Math.min(28, strokeWidth * 2 + 12));
    const width = Math.max(80, Math.min(440, maxLineChars * fontSize * 0.6 + 20));
    const height = Math.max(32, lines.length * fontSize * 1.35 + 12);

    if (textDraft.editingId) {
      const next = liveObjects.map((o) =>
        o.id === textDraft.editingId
          ? { ...o, text: trimmed, width: Math.max(o.width, width), height: Math.max(o.height, height) }
          : o
      );
      commitObjects(next);
      setSelectedIds(new Set([textDraft.editingId]));
    } else {
      const newObj: CanvasObject = {
        id: generateId('txt'),
        kind: 'text',
        x: textDraft.x,
        y: textDraft.y,
        width,
        height,
        strokeColor,
        fillColor: 'transparent',
        strokeWidth,
        text: trimmed,
        fontSize,
      };
      commitObjects([...liveObjects, newObj]);
      setSelectedIds(new Set([newObj.id]));
      setTool('select');
    }
    setTextDraft(null);
  };

  const selectionBounds = useMemo(() => getSelectionBounds(selectedObjects), [selectedObjects]);
  const singleSelected = selectedObjects.length === 1 ? selectedObjects[0] : null;
  const resizeHandles = useMemo(() => {
    if (!singleSelected || singleSelected.locked) return [];
    return getResizeHandles(getObjectBounds(singleSelected));
  }, [singleSelected]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingMode) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // Close popovers gently when interacting directly with canvas
    setShapePanelOpen(false);
    setStylePanelOpen(false);
    setConfirmClearOpen(false);

    if (textDraft) {
      commitTextDraft();
      return;
    }

    const svg = svgRef.current;
    svg?.setPointerCapture(e.pointerId);

    if (tool === 'pan') {
      setInteraction({
        type: 'panning',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      });
      return;
    }

    const pt = toCanvasPoint(e);

    if (tool === 'text') {
      setTextDraft({
        editingId: null,
        x: Math.max(12, Math.min(LOGICAL_WIDTH - 160, pt.x)),
        y: Math.max(12, Math.min(LOGICAL_HEIGHT - 60, pt.y)),
        value: '',
      });
      return;
    }

    if (tool === 'select') {
      // Check single-selection rotation & resize handles first
      if (singleSelected && !singleSelected.locked) {
        const b = getObjectBounds(singleSelected);
        const rotHandleX = b.x + b.width / 2;
        const rotHandleY = b.y - 26;
        if (Math.hypot(pt.x - rotHandleX, pt.y - rotHandleY) <= 12) {
          setInteraction({
            type: 'rotating',
            center: { x: b.x + b.width / 2, y: b.y + b.height / 2 },
            targetId: singleSelected.id,
            initialObjects: liveObjects,
          });
          return;
        }
        for (const h of getResizeHandles(b)) {
          if (Math.hypot(pt.x - h.x, pt.y - h.y) <= 10) {
            setInteraction({
              type: 'resizing',
              handle: h.id,
              start: pt,
              targetId: singleSelected.id,
              initialObject: singleSelected,
            });
            return;
          }
        }
      }

      const hit = findTopHitObject(liveObjects, pt.x, pt.y, 10);
      if (hit) {
        let nextSelected = new Set(selectedIds);
        if (e.shiftKey) {
          if (nextSelected.has(hit.id)) nextSelected.delete(hit.id);
          else nextSelected.add(hit.id);
        } else if (!nextSelected.has(hit.id)) {
          nextSelected = new Set([hit.id]);
        }
        setSelectedIds(nextSelected);
        setInteraction({
          type: 'moving',
          start: pt,
          initialObjects: liveObjects,
        });
      } else {
        setSelectedIds(new Set());
      }
      return;
    }

    if (tool === 'pen' || tool === 'highlighter') {
      const isHighlighter = tool === 'highlighter';
      const w = isHighlighter ? Math.max(14, strokeWidth * 3.5) : strokeWidth;
      const op = isHighlighter ? 0.34 : 1;
      setSelectedIds(new Set());
      setInteraction({
        type: 'drawing-freehand',
        draftId: generateId('ink'),
        points: [pt],
        strokeWidth: w,
        opacity: op,
      });
      return;
    }

    if (tool === 'shape') {
      setSelectedIds(new Set());
      setInteraction({
        type: 'drawing-shape',
        start: pt,
        current: pt,
      });
      return;
    }

    if (tool === 'eraser') {
      const hit = findTopHitObject(liveObjects, pt.x, pt.y, 12);
      const erased = new Set<string>();
      if (hit && !hit.locked) {
        erased.add(hit.id);
        setLiveObjects(liveObjects.filter((o) => !erased.has(o.id)));
      }
      setInteraction({
        type: 'erasing',
        erasedIds: erased,
        initialObjects: liveObjects,
      });
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingMode || interaction.type === 'idle') return;

    if (interaction.type === 'panning') {
      setPan({
        x: interaction.startPanX + (e.clientX - interaction.startClientX),
        y: interaction.startPanY + (e.clientY - interaction.startClientY),
      });
      return;
    }

    const pt = toCanvasPoint(e);

    if (interaction.type === 'drawing-freehand') {
      const last = interaction.points[interaction.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.2) {
        setInteraction({
          ...interaction,
          points: [...interaction.points, pt],
        });
      }
      return;
    }

    if (interaction.type === 'drawing-shape') {
      let current = pt;
      if (e.shiftKey) {
        const dx = pt.x - interaction.start.x;
        const dy = pt.y - interaction.start.y;
        const size = Math.max(Math.abs(dx), Math.abs(dy));
        current = {
          x: interaction.start.x + Math.sign(dx || 1) * size,
          y: interaction.start.y + Math.sign(dy || 1) * size,
        };
      }
      setInteraction({ ...interaction, current });
      return;
    }

    if (interaction.type === 'moving') {
      const dx = pt.x - interaction.start.x;
      const dy = pt.y - interaction.start.y;
      setLiveObjects(
        interaction.initialObjects.map((o) => (selectedIds.has(o.id) ? translateCanvasObject(o, dx, dy) : o))
      );
      return;
    }

    if (interaction.type === 'resizing') {
      const dx = pt.x - interaction.start.x;
      const dy = pt.y - interaction.start.y;
      const resized = resizeCanvasObject(interaction.initialObject, interaction.handle, dx, dy);
      setLiveObjects((prev) => prev.map((o) => (o.id === interaction.targetId ? resized : o)));
      return;
    }

    if (interaction.type === 'rotating') {
      const angleRad = Math.atan2(pt.y - interaction.center.y, pt.x - interaction.center.x);
      let deg = (angleRad * 180) / Math.PI + 90;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      setLiveObjects(
        interaction.initialObjects.map((o) =>
          o.id === interaction.targetId ? { ...o, rotation: Math.round(deg) } : o
        )
      );
      return;
    }

    if (interaction.type === 'erasing') {
      const hit = findTopHitObject(liveObjects, pt.x, pt.y, 12);
      if (hit && !hit.locked && !interaction.erasedIds.has(hit.id)) {
        const nextErased = new Set(interaction.erasedIds);
        nextErased.add(hit.id);
        setLiveObjects((prev) => prev.filter((o) => !nextErased.has(o.id)));
        setInteraction({ ...interaction, erasedIds: nextErased });
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (interaction.type === 'idle') return;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }

    if (interaction.type === 'drawing-freehand') {
      const b = computePointsBounds(interaction.points, interaction.strokeWidth);
      const newStroke: CanvasObject = {
        id: interaction.draftId,
        kind: 'freehand',
        points: interaction.points,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        strokeColor,
        fillColor: 'transparent',
        strokeWidth: interaction.strokeWidth,
        opacity: interaction.opacity,
      };
      commitObjects([...objects, newStroke]);
    } else if (interaction.type === 'drawing-shape') {
      const dist = Math.hypot(
        interaction.current.x - interaction.start.x,
        interaction.current.y - interaction.start.y
      );
      const endPt =
        dist < 6
          ? { x: interaction.start.x + 96, y: interaction.start.y + 68 }
          : interaction.current;
      const b = normalizeBounds(interaction.start.x, interaction.start.y, endPt.x, endPt.y);
      const isDirectional = selectedShape === 'line' || selectedShape === 'arrow';
      const newShape: CanvasObject = {
        id: generateId('shp'),
        kind: 'shape',
        shapeType: selectedShape,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        points: isDirectional ? [interaction.start, endPt] : undefined,
        strokeColor,
        fillColor: isDirectional ? 'transparent' : effectiveFillColor,
        strokeWidth,
        opacity: 1,
      };
      commitObjects([...objects, newShape]);
    } else if (
      interaction.type === 'moving' ||
      interaction.type === 'resizing' ||
      interaction.type === 'rotating'
    ) {
      const movedChanged = JSON.stringify(liveObjects) !== JSON.stringify(objects);
      if (movedChanged) {
        commitObjects(liveObjects);
      }
    } else if (interaction.type === 'erasing') {
      if (interaction.erasedIds.size > 0) {
        setUndoStack((prev) => [...prev.slice(-39), interaction.initialObjects]);
        setRedoStack([]);
        onChangeObjects(liveObjects);
      }
    }

    setInteraction({ type: 'idle' });
  };

  const handleObjectDoubleClick = (obj: CanvasObject) => {
    if (!drawingMode || obj.kind !== 'text' || obj.locked) return;
    setTextDraft({
      editingId: obj.id,
      x: obj.x,
      y: obj.y,
      value: obj.text || '',
    });
  };

  const renderCanvasObject = (obj: CanvasObject) => {
    const b = getObjectBounds(obj);
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const transform = obj.rotation ? `rotate(${obj.rotation} ${cx} ${cy})` : undefined;
    const isSelected = selectedIds.has(obj.id);

    if (obj.kind === 'freehand') {
      const d = buildSmoothFreehandPath(obj.points || []);
      return (
        <g key={obj.id} transform={transform} opacity={obj.opacity ?? 1}>
          <path
            d={d}
            fill="none"
            stroke={obj.strokeColor}
            strokeWidth={obj.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {isSelected && (
            <rect
              x={b.x}
              y={b.y}
              width={b.width}
              height={b.height}
              fill="none"
              stroke="#6366F1"
              strokeWidth={1.2}
              strokeDasharray="4 3"
              rx={4}
            />
          )}
        </g>
      );
    }

    if (obj.kind === 'text') {
      const fontSize = obj.fontSize || 16;
      const lines = (obj.text || '').split('\n');
      return (
        <g
          key={obj.id}
          transform={transform}
          onDoubleClick={() => handleObjectDoubleClick(obj)}
          className={drawingMode && tool === 'select' ? 'cursor-move' : undefined}
        >
          <rect
            x={obj.x}
            y={obj.y}
            width={Math.max(40, obj.width)}
            height={Math.max(26, obj.height)}
            rx={6}
            fill="rgba(255,255,255,0.65)"
            stroke={isSelected ? '#6366F1' : 'rgba(148,163,184,0.35)'}
            strokeWidth={isSelected ? 1.5 : 1}
          />
          <text
            x={obj.x + 8}
            y={obj.y + fontSize + 4}
            fill={obj.strokeColor}
            fontSize={fontSize}
            fontWeight={600}
            fontFamily="Inter, Noto Sans Devanagari, sans-serif"
          >
            {lines.map((line, i) => (
              <tspan key={i} x={obj.x + 8} dy={i === 0 ? 0 : fontSize * 1.32}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      );
    }

    const { path } = buildShapePathData(
      obj.shapeType || 'rect',
      obj.x,
      obj.y,
      obj.width,
      obj.height,
      obj.points
    );

    return (
      <g key={obj.id} transform={transform} opacity={obj.opacity ?? 1}>
        <path
          d={path}
          fill={obj.fillColor || 'transparent'}
          stroke={obj.strokeColor}
          strokeWidth={obj.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {isSelected && (
          <rect
            x={b.x - 3}
            y={b.y - 3}
            width={b.width + 6}
            height={b.height + 6}
            fill="none"
            stroke="#6366F1"
            strokeWidth={1.2}
            strokeDasharray="4 3"
            rx={4}
          />
        )}
      </g>
    );
  };

  // Live preview of an actively drawn freehand or shape stroke
  const renderLiveDraft = () => {
    if (interaction.type === 'drawing-freehand') {
      const d = buildSmoothFreehandPath(interaction.points);
      return (
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={interaction.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={interaction.opacity}
        />
      );
    }
    if (interaction.type === 'drawing-shape') {
      const b = normalizeBounds(
        interaction.start.x,
        interaction.start.y,
        interaction.current.x,
        interaction.current.y
      );
      const isDirectional = selectedShape === 'line' || selectedShape === 'arrow';
      const { path } = buildShapePathData(
        selectedShape,
        b.x,
        b.y,
        b.width,
        b.height,
        isDirectional ? [interaction.start, interaction.current] : undefined
      );
      return (
        <path
          d={path}
          fill={isDirectional ? 'none' : effectiveFillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }
    return null;
  };

  const svgCursorClass =
    !drawingMode
      ? 'pointer-events-none'
      : tool === 'pan'
      ? interaction.type === 'panning'
        ? 'pointer-events-auto cursor-grabbing'
        : 'pointer-events-auto cursor-grab'
      : tool === 'select'
      ? 'pointer-events-auto cursor-default'
      : tool === 'text'
      ? 'pointer-events-auto cursor-text'
      : 'pointer-events-auto cursor-crosshair';

  return (
    <>
      {/* Legacy raster sketch compatibility layer */}
      {legacyDataUrl && (
        <img
          src={legacyDataUrl}
          alt="Saved handwritten sketch"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      )}

      {/* Interactive Vector Drawing Layer */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${LOGICAL_WIDTH} ${LOGICAL_HEIGHT}`}
        preserveAspectRatio="none"
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        className={`absolute inset-0 h-full w-full touch-none select-none ${svgCursorClass}`}
      >
        <g
          transform={`translate(${LOGICAL_WIDTH / 2 + pan.x} ${LOGICAL_HEIGHT / 2 + pan.y}) scale(${zoom}) translate(${-LOGICAL_WIDTH / 2} ${-LOGICAL_HEIGHT / 2})`}
        >
          {liveObjects.map(renderCanvasObject)}
          {renderLiveDraft()}

          {/* Single or multi-selection overlay with resize + rotation handles */}
          {drawingMode && selectionBounds && (
            <g>
              <rect
                x={selectionBounds.x - 4}
                y={selectionBounds.y - 4}
                width={selectionBounds.width + 8}
                height={selectionBounds.height + 8}
                fill="none"
                stroke="#6366F1"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                rx={6}
              />
              {singleSelected && !singleSelected.locked && (
                <>
                  {/* Rotation stem & handle */}
                  <line
                    x1={selectionBounds.x + selectionBounds.width / 2}
                    y1={selectionBounds.y - 4}
                    x2={selectionBounds.x + selectionBounds.width / 2}
                    y2={selectionBounds.y - 26}
                    stroke="#6366F1"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={selectionBounds.x + selectionBounds.width / 2}
                    cy={selectionBounds.y - 26}
                    r={6}
                    fill="#FFFFFF"
                    stroke="#6366F1"
                    strokeWidth={2}
                    style={{ cursor: 'grab' }}
                  />
                  {/* 8 Resize handles */}
                  {resizeHandles.map((h) => (
                    <rect
                      key={h.id}
                      x={h.x - 5}
                      y={h.y - 5}
                      width={10}
                      height={10}
                      rx={2.5}
                      fill="#FFFFFF"
                      stroke="#6366F1"
                      strokeWidth={2}
                      style={{ cursor: h.cursor }}
                    />
                  ))}
                </>
              )}
            </g>
          )}
        </g>
      </svg>

      {/* Inline Text Annotation Input Box */}
      {drawingMode && textDraft && (
        <div
          className="no-print absolute z-30 rounded-xl border border-[#8B7CFF] bg-[#141824] p-2 shadow-xl"
          style={{
            left: `${Math.min(72, Math.max(4, (textDraft.x / LOGICAL_WIDTH) * 100))}%`,
            top: `${Math.min(75, Math.max(6, (textDraft.y / LOGICAL_HEIGHT) * 100))}%`,
          }}
        >
          <textarea
            ref={textInputRef}
            rows={2}
            value={textDraft.value}
            onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                commitTextDraft();
              } else if (e.key === 'Escape') {
                setTextDraft(null);
              }
            }}
            placeholder="Type note label..."
            className="w-48 resize-none rounded-lg border border-white/15 bg-[#0B0F1A] px-2.5 py-1.5 text-xs text-white focus:border-[#8B7CFF] focus:outline-none"
          />
          <div className="mt-1.5 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setTextDraft(null)}
              className="rounded-lg px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={commitTextDraft}
              className="rounded-lg bg-[#8B7CFF] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:opacity-90"
            >
              Place
            </button>
          </div>
        </div>
      )}

      {/* Floating Dark Charcoal Pill-Shaped Main Toolbar & Sub-Panels */}
      {drawingMode && (
        <div className="no-print pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
          {/* Separate Floating Shape Selection Panel */}
          {shapePanelOpen && (
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#141824]/95 p-3 text-[#F4F5FF] shadow-2xl backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Shape Studio (8 Shapes)
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setFillMode('transparent')}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                      fillMode === 'transparent' ? 'bg-[#8B7CFF] text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Outline
                  </button>
                  <button
                    type="button"
                    onClick={() => setFillMode('solid')}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                      fillMode === 'solid' ? 'bg-[#8B7CFF] text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Solid Fill
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {SHAPE_OPTIONS.map((shp) => {
                  const Icon = shp.icon;
                  const active = tool === 'shape' && selectedShape === shp.id;
                  return (
                    <button
                      key={shp.id}
                      type="button"
                      onClick={() => {
                        setSelectedShape(shp.id);
                        setTool('shape');
                        setShapePanelOpen(false);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition-all ${
                        active
                          ? 'border-[#8B7CFF] bg-[#8B7CFF]/25 text-white'
                          : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/25 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{shp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Color & Stroke Studio Popover */}
          {stylePanelOpen && (
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#141824]/95 p-3 text-[#F4F5FF] shadow-2xl backdrop-blur-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Stroke Color & Width ({strokeWidth}px)
                </span>
                <input
                  type="range"
                  min={1}
                  max={14}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  aria-label="Stroke width"
                  className="w-28 accent-[#8B7CFF]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STROKE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setStrokeColor(c)}
                    aria-label={`Stroke ${c}`}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      strokeColor === c ? 'scale-110 border-white' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  aria-label="Custom stroke color"
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                />
              </div>

              <div className="border-t border-white/10 pt-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Shape Fill Color
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {fillMode === 'transparent' ? 'Transparent' : 'Solid / Tinted'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {FILL_COLORS.map((fc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (fc === 'transparent') {
                          setFillMode('transparent');
                        } else {
                          setFillMode('solid');
                          setSolidFillColor(fc);
                        }
                      }}
                      aria-label={`Fill ${fc}`}
                      className={`h-6 w-6 rounded-lg border-2 ${
                        (fc === 'transparent' && fillMode === 'transparent') ||
                        (fillMode === 'solid' && solidFillColor === fc)
                          ? 'border-[#8B7CFF]'
                          : 'border-white/20'
                      }`}
                      style={{
                        backgroundColor: fc === 'transparent' ? '#0B0F1A' : fc,
                      }}
                    >
                      {fc === 'transparent' && <X className="mx-auto h-3 w-3 text-slate-400" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Selection Context Action Bar */}
          {selectedObjects.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-[#141824]/95 px-2.5 py-1 text-[11px] text-slate-200 shadow-xl backdrop-blur-xl">
              <span className="px-1.5 font-semibold text-[#8B7CFF]">
                {selectedObjects.length} selected
              </span>
              {singleSelected && !singleSelected.locked && (
                <button
                  type="button"
                  onClick={() => {
                    const next = liveObjects.map((o) =>
                      o.id === singleSelected.id ? { ...o, rotation: ((o.rotation || 0) + 15) % 360 } : o
                    );
                    commitObjects(next);
                  }}
                  title="Rotate +15°"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-white/10"
                >
                  <RotateCw className="h-3 w-3" />
                  <span>15°</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDuplicateSelected}
                title="Duplicate (Ctrl/Cmd+D)"
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              {clipboard.length > 0 && (
                <button
                  type="button"
                  onClick={handlePaste}
                  title="Paste (Ctrl/Cmd+V)"
                  className="rounded-full p-1.5 hover:bg-white/10"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleBringForward}
                title="Bring Forward"
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <BringToFront className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSendBackward}
                title="Send Backward"
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <SendToBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleToggleLockSelected}
                title={allSelectedLocked ? 'Unlock' : 'Lock'}
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                {allSelectedLocked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                title="Delete selected"
                className="rounded-full p-1.5 text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Main Floating Dark Charcoal Pill Toolbar */}
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-white/15 bg-[#141824]/95 px-2.5 py-1.5 text-[#F4F5FF] shadow-2xl backdrop-blur-xl">
            {(
              [
                { id: 'select', label: 'Select & Move', icon: MousePointer2 },
                { id: 'pen', label: 'Pen', icon: PenTool },
                { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
                { id: 'text', label: 'Add Text', icon: Type },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTool(item.id);
                    setShapePanelOpen(false);
                  }}
                  title={item.label}
                  aria-label={item.label}
                  className={`rounded-full p-2 transition-colors ${
                    active ? 'bg-[#8B7CFF] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}

            {/* Shapes Drawer Trigger */}
            <button
              type="button"
              onClick={() => {
                setTool('shape');
                setStylePanelOpen(false);
                setShapePanelOpen((o) => !o);
              }}
              title="Shapes (Line, Arrow, Rect, Circle, Triangle, Diamond, Star, Heart)"
              aria-label="Shapes menu"
              className={`rounded-full p-2 transition-colors ${
                tool === 'shape' || shapePanelOpen
                  ? 'bg-[#8B7CFF] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Shapes className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setTool('eraser');
                setShapePanelOpen(false);
              }}
              title="Eraser"
              aria-label="Eraser"
              className={`rounded-full p-2 transition-colors ${
                tool === 'eraser' ? 'bg-[#8B7CFF] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Eraser className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setTool('pan');
                setShapePanelOpen(false);
              }}
              title="Pan Canvas"
              aria-label="Pan Canvas"
              className={`rounded-full p-2 transition-colors ${
                tool === 'pan' ? 'bg-[#8B7CFF] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Hand className="h-4 w-4" />
            </button>

            <span className="mx-0.5 h-5 w-px bg-white/15" />

            {/* Color & Stroke Popover Trigger */}
            <button
              type="button"
              onClick={() => {
                setShapePanelOpen(false);
                setStylePanelOpen((o) => !o);
              }}
              title="Color & Stroke Width"
              aria-label="Color & Stroke Width"
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-slate-200 hover:bg-white/10"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/60"
                style={{ backgroundColor: strokeColor }}
              />
              <Palette className="h-3.5 w-3.5" />
            </button>

            <span className="mx-0.5 h-5 w-px bg-white/15" />

            {/* Undo / Redo */}
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="rounded-full p-2 text-slate-200 hover:bg-white/10 disabled:opacity-35"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="rounded-full p-2 text-slate-200 hover:bg-white/10 disabled:opacity-35"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <span className="mx-0.5 h-5 w-px bg-white/15" />

            {/* Zoom & Reset View */}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset Zoom & Pan"
              className="rounded-full px-1.5 py-1 font-mono text-[11px] tabular-nums text-slate-200 hover:bg-white/10"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              title="Zoom In"
              aria-label="Zoom In"
              className="rounded-full p-1.5 text-slate-300 hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            <span className="mx-0.5 h-5 w-px bg-white/15" />

            {/* Confirm Clear */}
            {confirmClearOpen ? (
              <div className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    commitObjects([], true, true);
                    setSelectedIds(new Set());
                    setConfirmClearOpen(false);
                  }}
                  className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="rounded-full px-1.5 py-0.5 text-[11px] text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={liveObjects.length === 0 && !legacyDataUrl}
                onClick={() => setConfirmClearOpen(true)}
                title="Clear Page Sketch"
                aria-label="Clear Page Sketch"
                className="rounded-full p-2 text-rose-300 hover:bg-rose-500/20 disabled:opacity-35"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDrawingMode}
              title="Finish Drawing & Return to Typing"
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#37D99A] px-3 py-1 text-xs font-semibold text-[#080B14] hover:opacity-90"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
