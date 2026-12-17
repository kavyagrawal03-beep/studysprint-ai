import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Bookmark,
  Bot,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  FilePlus,
  Folder,
  Highlighter,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Loader2,
  PenTool,
  Printer,
  Redo2,
  Search,
  Sigma,
  Strikethrough,
  Table,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NotePageLayout } from '../types/studysprint';
import { downloadTextFile, generateId } from '../utils/storage';
import { assistNotesWithAI } from '../services/aiClient';

const MATH_SYMBOLS = ['∑', '∫', '√', 'π', 'Δ', 'θ', 'α', 'β', 'λ', '∞', '≈', '≠', '≤', '≥', '±', '×', '÷', '→', '⇌', '²', '³'];

export const NotesStudioPage: React.FC = () => {
  const {
    profile,
    notesDocs,
    createNoteDoc,
    updateNoteDoc,
    duplicateNoteDoc,
    deleteNoteDoc,
    addFlashcards,
    aiStatus,
    pushToast,
  } = useStudy();

  const [selectedDocId, setSelectedDocId] = useState<string>(notesDocs[0]?.id || '');
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [docSearch, setDocSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [saveStateLabel, setSaveStateLabel] = useState('Ready');
  const [mathOpen, setMathOpen] = useState(false);
  const [mathFormulaText, setMathFormulaText] = useState('E = mc²');
  const [drawingMode, setDrawingMode] = useState(false);
  const [drawTool, setDrawTool] = useState<'pen' | 'line' | 'rect' | 'circle' | 'eraser'>('pen');
  const [drawColor, setDrawColor] = useState('#4f46e5');

  const [aiActionLoading, setAiActionLoading] = useState(false);
  const [aiAssistError, setAiAssistError] = useState<string | null>(null);
  const [aiAssistResult, setAiAssistResult] = useState<{
    heading: string;
    bodyMarkdown: string;
    keyConcepts: string[];
    flashcards: { front: string; back: string }[];
  } | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDrawingRef = useRef(false);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);

  // Ensure at least 1 doc exists if user opens Notes Studio
  useEffect(() => {
    if (notesDocs.length === 0) {
      const created = createNoteDoc('Study Notes — Notebook 1', 'General');
      setSelectedDocId(created.id);
      setActivePageIndex(0);
    } else if (!notesDocs.some((d) => d.id === selectedDocId)) {
      setSelectedDocId(notesDocs[0].id);
      setActivePageIndex(0);
    }
  }, [notesDocs, selectedDocId, createNoteDoc]);

  const activeDoc = notesDocs.find((d) => d.id === selectedDocId) || notesDocs[0];
  const currentPage = activeDoc?.pages[activePageIndex] || activeDoc?.pages[0];

  const folders = useMemo(
    () => Array.from(new Set(notesDocs.map((d) => d.folder || 'General'))),
    [notesDocs]
  );

  const filteredDocs = useMemo(() => {
    return [...notesDocs]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((d) => {
        if (onlyBookmarked && !d.bookmarked) return false;
        if (folderFilter !== 'all' && d.folder !== folderFilter) return false;
        if (docSearch.trim()) {
          const q = docSearch.trim().toLowerCase();
          return d.title.toLowerCase().includes(q) || d.folder.toLowerCase().includes(q);
        }
        return true;
      });
  }, [notesDocs, onlyBookmarked, folderFilter, docSearch]);

  // Sync contentEditable when switching doc or page
  useEffect(() => {
    if (editorRef.current && currentPage) {
      if (editorRef.current.innerHTML !== currentPage.htmlContent) {
        editorRef.current.innerHTML = currentPage.htmlContent;
      }
    }
  }, [activeDoc?.id, currentPage?.id]);

  // Load saved drawing onto canvas when switching page
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentPage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (currentPage.drawingDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = currentPage.drawingDataUrl;
    }
  }, [activeDoc?.id, currentPage?.id, drawingMode]);

  const saveCurrentPageContent = (htmlOverride?: string, drawingOverride?: string) => {
    if (!activeDoc || !currentPage) return;
    const html = htmlOverride ?? editorRef.current?.innerHTML ?? currentPage.htmlContent;
    const updatedPages = activeDoc.pages.map((p, idx) =>
      idx === activePageIndex
        ? {
            ...p,
            htmlContent: html,
            drawingDataUrl: drawingOverride !== undefined ? drawingOverride : p.drawingDataUrl,
          }
        : p
    );
    updateNoteDoc(activeDoc.id, { pages: updatedPages });
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setSaveStateLabel(`Saved locally at ${nowTime}`);
  };

  const execFormat = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    saveCurrentPageContent();
  };

  const insertTable = () => {
    const tableHtml = `<table style="width:100%;border-collapse:collapse;margin:12px 0;">
      <tr><th style="border:1px solid #cbd5e1;padding:6px;">Header 1</th><th style="border:1px solid #cbd5e1;padding:6px;">Header 2</th><th style="border:1px solid #cbd5e1;padding:6px;">Header 3</th></tr>
      <tr><td style="border:1px solid #cbd5e1;padding:6px;">Cell</td><td style="border:1px solid #cbd5e1;padding:6px;">Cell</td><td style="border:1px solid #cbd5e1;padding:6px;">Cell</td></tr>
    </table><p></p>`;
    execFormat('insertHTML', tableHtml);
  };

  const insertMathBlock = () => {
    if (!mathFormulaText.trim()) return;
    const safeText = mathFormulaText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    execFormat(
      'insertHTML',
      `<div style="font-family:'JetBrains Mono',monospace;background:#f1f5f9;border:1px solid #cbd5e1;padding:8px 12px;border-radius:8px;margin:8px 0;color:#0f172a;">${safeText}</div><p></p>`
    );
    setMathOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        execFormat(
          'insertHTML',
          `<img src="${reader.result}" alt="Inserted diagram" style="max-width:100%;border-radius:8px;margin:10px 0;" /><p></p>`
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addNewPage = () => {
    if (!activeDoc) return;
    const nextPages = [
      ...activeDoc.pages,
      {
        id: generateId('page'),
        htmlContent: '<p>New page...</p>',
        layout: currentPage?.layout || 'standard',
      },
    ];
    updateNoteDoc(activeDoc.id, { pages: nextPages });
    setActivePageIndex(nextPages.length - 1);
  };

  const deleteCurrentPage = () => {
    if (!activeDoc || activeDoc.pages.length <= 1) return;
    const nextPages = activeDoc.pages.filter((_, i) => i !== activePageIndex);
    updateNoteDoc(activeDoc.id, { pages: nextPages });
    setActivePageIndex(Math.max(0, activePageIndex - 1));
  };

  const setPageLayout = (layout: NotePageLayout) => {
    if (!activeDoc) return;
    const nextPages = activeDoc.pages.map((p, idx) =>
      idx === activePageIndex ? { ...p, layout } : p
    );
    updateNoteDoc(activeDoc.id, { pages: nextPages });
  };

  // Drawing canvas handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    shapeStartRef.current = pt;
    snapshotBeforeShapeRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = drawTool === 'eraser' ? 16 : 2.5;
    ctx.strokeStyle = drawColor;
    ctx.globalCompositeOperation = drawTool === 'eraser' ? 'destination-out' : 'source-over';

    if (drawTool === 'pen' || drawTool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !drawingMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);

    if (drawTool === 'pen' || drawTool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (shapeStartRef.current && snapshotBeforeShapeRef.current) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = 2.5;
      const start = shapeStartRef.current;
      ctx.beginPath();
      if (drawTool === 'line') {
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(pt.x, pt.y);
      } else if (drawTool === 'rect') {
        ctx.rect(start.x, start.y, pt.x - start.x, pt.y - start.y);
      } else if (drawTool === 'circle') {
        const radius = Math.hypot(pt.x - start.x, pt.y - start.y);
        ctx.arc(start.x, start.y, radius, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  };

  const onCanvasPointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.globalCompositeOperation = 'source-over';
    saveCurrentPageContent(undefined, canvas.toDataURL('image/png'));
  };

  const clearDrawingCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveCurrentPageContent(undefined, '');
  };

  const exportDocumentHtml = () => {
    if (!activeDoc) return;
    const body = activeDoc.pages
      .map(
        (p, idx) =>
          `<section style="page-break-after:always;padding:24px;border-bottom:1px solid #e2e8f0;">
            <p style="font-size:11px;color:#64748b;">Page ${idx + 1}</p>
            ${p.htmlContent}
            ${p.drawingDataUrl ? `<img src="${p.drawingDataUrl}" style="max-width:100%;" />` : ''}
          </section>`
      )
      .join('');
    downloadTextFile(
      `${activeDoc.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.html`,
      `<!doctype html><html><head><meta charset="utf-8"><title>${activeDoc.title}</title></head><body><h1>${activeDoc.title}</h1>${body}</body></html>`,
      'text/html'
    );
    pushToast('success', 'Document exported as HTML');
  };

  const runAIAssist = async (
    action: 'summarize' | 'explain' | 'revision_notes' | 'extract_concepts' | 'flashcards' | 'practice_questions'
  ) => {
    if (!activeDoc || !profile.aiEnabled) {
      setAiAssistError('AI assistance is disabled in Settings.');
      return;
    }
    const rawText = activeDoc.pages
      .map((p) => p.htmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
      .join('\n\n')
      .trim();
    if (!rawText) {
      setAiAssistError('Write some note content first so AI has real material to process.');
      return;
    }
    setAiActionLoading(true);
    setAiAssistError(null);
    try {
      const assist = await assistNotesWithAI({
        action,
        noteTitle: activeDoc.title,
        noteText: rawText,
        studentClass: profile.studentClass,
        model: profile.aiModel,
      });
      setAiAssistResult(assist);
    } catch (err) {
      setAiAssistError(err instanceof Error ? err.message : 'AI notes assist failed.');
    } finally {
      setAiActionLoading(false);
    }
  };

  const appendAIAssistToNote = () => {
    if (!aiAssistResult || !activeDoc || !currentPage) return;
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const blockHtml = `<hr style="margin:16px 0;" /><h3>${esc(aiAssistResult.heading)}</h3><pre style="white-space:pre-wrap;font-family:inherit;line-height:1.6;">${esc(
      aiAssistResult.bodyMarkdown
    )}</pre><p></p>`;
    const updatedHtml = `${currentPage.htmlContent}${blockHtml}`;
    saveCurrentPageContent(updatedHtml);
    if (editorRef.current) {
      editorRef.current.innerHTML = updatedHtml;
    }
    pushToast('success', 'Appended AI study block to your note');
  };

  const layoutClass =
    currentPage?.layout === 'lined'
      ? 'notes-paper-lined'
      : currentPage?.layout === 'grid'
      ? 'notes-paper-grid'
      : currentPage?.layout === 'cornell'
      ? 'notes-paper-cornell pl-[190px]'
      : 'notes-paper-standard';

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 ss-enter">
      {/* Document Sidebar */}
      <aside className="no-print ss-card rounded-2xl p-4 lg:col-span-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Documents</h2>
          <button
            type="button"
            onClick={() => {
              const doc = createNoteDoc('Untitled Note', folderFilter === 'all' ? 'General' : folderFilter);
              setSelectedDocId(doc.id);
              setActivePageIndex(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={docSearch}
            onChange={(e) => setDocSearch(e.target.value)}
            placeholder="Search notes..."
            className="ss-input w-full rounded-lg py-1.5 pl-8 pr-2.5 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setOnlyBookmarked((b) => !b)}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              onlyBookmarked
                ? 'bg-amber-500/15 text-amber-500'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            <Bookmark className="h-3 w-3" />
            <span>Starred</span>
          </button>
          <button
            type="button"
            onClick={() => setFolderFilter('all')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              folderFilter === 'all'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            All ({notesDocs.length})
          </button>
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                folderFilter === f
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <Folder className="h-3 w-3" />
              <span>{f}</span>
            </button>
          ))}
        </div>

        <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
          {filteredDocs.map((doc) => {
            const active = doc.id === activeDoc?.id;
            return (
              <div
                key={doc.id}
                className={`rounded-xl border p-2.5 transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDocId(doc.id);
                    setActivePageIndex(0);
                  }}
                  className="w-full text-left"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{doc.title}</p>
                  <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                    {doc.folder} · {doc.pages.length} page{doc.pages.length > 1 ? 's' : ''}
                  </p>
                </button>
                <div className="mt-2 flex items-center justify-end gap-1 border-t border-[var(--border-hairline)] pt-1.5">
                  <button
                    type="button"
                    onClick={() => updateNoteDoc(doc.id, { bookmarked: !doc.bookmarked })}
                    title={doc.bookmarked ? 'Remove bookmark' : 'Bookmark document'}
                    aria-label={`Bookmark ${doc.title}`}
                    className={`rounded p-1 ${
                      doc.bookmarked ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Bookmark className={`h-3 w-3 ${doc.bookmarked ? 'fill-amber-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const copy = duplicateNoteDoc(doc.id);
                      if (copy) setSelectedDocId(copy.id);
                    }}
                    title="Duplicate document"
                    aria-label={`Duplicate ${doc.title}`}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  {notesDocs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteNoteDoc(doc.id)}
                      title="Delete document"
                      aria-label={`Delete ${doc.title}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-red-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Editor Workspace */}
      {activeDoc && currentPage && (
        <div className="lg:col-span-9 space-y-3">
          {/* Document Header & Export */}
          <div className="no-print ss-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[220px]">
              <input
                type="text"
                value={activeDoc.title}
                onChange={(e) => {
                  updateNoteDoc(activeDoc.id, { title: e.target.value });
                  setSaveStateLabel('Saving...');
                }}
                aria-label="Document title"
                className="ss-input rounded-lg px-3 py-1.5 font-display text-sm font-bold flex-1 min-w-[160px]"
              />
              <input
                type="text"
                value={activeDoc.folder}
                onChange={(e) => updateNoteDoc(activeDoc.id, { folder: e.target.value || 'General' })}
                aria-label="Folder name"
                placeholder="Folder"
                className="ss-input w-28 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">{saveStateLabel}</span>
              <button
                type="button"
                onClick={exportDocumentHtml}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* AI Notes Companion Bar */}
          <div className="no-print ss-card rounded-2xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>AI Notes Companion</span>
                {aiActionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'summarize', label: 'Summarize' },
                    { id: 'explain', label: 'Simplify' },
                    { id: 'revision_notes', label: 'Revision Sheet' },
                    { id: 'extract_concepts', label: 'Key Concepts' },
                    { id: 'flashcards', label: 'Flashcards' },
                    { id: 'practice_questions', label: 'Practice Qs' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    disabled={aiActionLoading || !profile.aiEnabled || !aiStatus.configured}
                    onClick={() => runAIAssist(btn.id)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-45"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {aiAssistError && (
              <p className="text-xs text-amber-500">{aiAssistError}</p>
            )}

            {aiAssistResult && (
              <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] p-3.5 text-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--accent-primary)]">{aiAssistResult.heading}</span>
                  <button
                    type="button"
                    onClick={() => setAiAssistResult(null)}
                    aria-label="Close AI preview"
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap text-[var(--text-primary)] leading-relaxed">
                  {aiAssistResult.bodyMarkdown}
                </div>
                {aiAssistResult.keyConcepts.length > 0 && (
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Key concepts: {aiAssistResult.keyConcepts.join(' · ')}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={appendAIAssistToNote}
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Append to Current Page
                  </button>
                  {aiAssistResult.flashcards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        addFlashcards(
                          aiAssistResult.flashcards.map((fc) => ({
                            topic: activeDoc.title,
                            front: fc.front,
                            back: fc.back,
                            aiGenerated: true,
                          }))
                        );
                        pushToast(
                          'success',
                          `Saved ${aiAssistResult.flashcards.length} flashcards to Revision Center`
                        );
                      }}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      Save {aiAssistResult.flashcards.length} Flashcards to Revision Center
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Formatting Toolbar */}
          <div className="no-print ss-card rounded-2xl p-2.5 flex flex-wrap items-center gap-1">
            <select
              onChange={(e) => execFormat('formatBlock', e.target.value)}
              defaultValue="P"
              aria-label="Block style"
              className="ss-input rounded-md px-2 py-1 text-xs mr-1"
            >
              <option value="P">Paragraph</option>
              <option value="H1">Heading 1</option>
              <option value="H2">Heading 2</option>
              <option value="H3">Heading 3</option>
            </select>

            {[
              { icon: Bold, cmd: 'bold', label: 'Bold' },
              { icon: Italic, cmd: 'italic', label: 'Italic' },
              { icon: Underline, cmd: 'underline', label: 'Underline' },
              { icon: Strikethrough, cmd: 'strikeThrough', label: 'Strikethrough' },
              { icon: List, cmd: 'insertUnorderedList', label: 'Bullet List' },
              { icon: ListOrdered, cmd: 'insertOrderedList', label: 'Numbered List' },
              { icon: AlignLeft, cmd: 'justifyLeft', label: 'Align Left' },
              { icon: AlignCenter, cmd: 'justifyCenter', label: 'Align Center' },
              { icon: AlignRight, cmd: 'justifyRight', label: 'Align Right' },
              { icon: AlignJustify, cmd: 'justifyFull', label: 'Justify' },
              { icon: Undo2, cmd: 'undo', label: 'Undo' },
              { icon: Redo2, cmd: 'redo', label: 'Redo' },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.cmd}
                  type="button"
                  onClick={() => execFormat(btn.cmd)}
                  title={btn.label}
                  aria-label={btn.label}
                  className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}

            <label title="Text Color" className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer">
              <span>A</span>
              <input
                type="color"
                defaultValue="#0f172a"
                onChange={(e) => execFormat('foreColor', e.target.value)}
                className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Text color"
              />
            </label>

            <button
              type="button"
              onClick={() => execFormat('hiliteColor', '#fef08a')}
              title="Highlight Yellow"
              aria-label="Highlight text"
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <Highlighter className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={insertTable}
              title="Insert Table"
              aria-label="Insert Table"
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <Table className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMathOpen((o) => !o)}
              title="Insert Math Equation"
              aria-label="Insert Math Equation"
              className={`rounded-md p-1.5 ${
                mathOpen
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Sigma className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Insert Image"
              aria-label="Insert Image"
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setDrawingMode((d) => !d)}
              title="Toggle Drawing & Diagrams Canvas"
              className={`ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                drawingMode
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'border border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{drawingMode ? 'Drawing Active' : 'Draw / Shapes'}</span>
            </button>
          </div>

          {/* Math Equation Popover */}
          {mathOpen && (
            <div className="no-print ss-card rounded-xl p-3 space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {MATH_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setMathFormulaText((t) => `${t}${sym}`)}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    {sym}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={mathFormulaText}
                  onChange={(e) => setMathFormulaText(e.target.value)}
                  className="ss-input flex-1 rounded-lg px-3 py-1.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={insertMathBlock}
                  className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Insert Equation
                </button>
              </div>
            </div>
          )}

          {/* Drawing Controls */}
          {drawingMode && (
            <div className="no-print ss-card rounded-xl p-2.5 flex flex-wrap items-center gap-2">
              {(['pen', 'line', 'rect', 'circle', 'eraser'] as const).map((tool) => (
                <button
                  key={tool}
                  type="button"
                  onClick={() => setDrawTool(tool)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    drawTool === tool
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {tool}
                </button>
              ))}
              <input
                type="color"
                value={drawColor}
                onChange={(e) => setDrawColor(e.target.value)}
                aria-label="Drawing stroke color"
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
              <button
                type="button"
                onClick={clearDrawingCanvas}
                className="ml-auto inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-red-500"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Clear Sketch</span>
              </button>
            </div>
          )}

          {/* Document Page Canvas */}
          <div className="print-only-area relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-strong)] shadow-lg">
            <div
              ref={editorRef}
              contentEditable={!drawingMode}
              suppressContentEditableWarning
              onInput={() => saveCurrentPageContent()}
              className={`min-h-[540px] w-full p-8 sm:p-10 text-sm leading-relaxed focus:outline-none ${layoutClass}`}
            />
            <canvas
              ref={canvasRef}
              width={860}
              height={540}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              onPointerLeave={onCanvasPointerUp}
              className={`absolute inset-0 h-full w-full ${
                drawingMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
              }`}
            />
          </div>

          {/* Page Navigation & Layout Footer */}
          <div className="no-print ss-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activePageIndex === 0}
                onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-[var(--border-hairline)] p-1.5 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                Page {activePageIndex + 1} of {activeDoc.pages.length}
              </span>
              <button
                type="button"
                disabled={activePageIndex >= activeDoc.pages.length - 1}
                onClick={() => setActivePageIndex((i) => Math.min(activeDoc.pages.length - 1, i + 1))}
                className="rounded-lg border border-[var(--border-hairline)] p-1.5 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={addNewPage}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                + Add Page Break
              </button>
              {activeDoc.pages.length > 1 && (
                <button
                  type="button"
                  onClick={deleteCurrentPage}
                  className="rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-500/10"
                >
                  Remove Page
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">Page Layout:</span>
              <select
                value={currentPage.layout}
                onChange={(e) => setPageLayout(e.target.value as NotePageLayout)}
                aria-label="Page layout style"
                className="ss-input rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="standard">Blank Standard</option>
                <option value="lined">Lined Notebook</option>
                <option value="grid">Math Grid</option>
                <option value="cornell">Cornell Margin</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
