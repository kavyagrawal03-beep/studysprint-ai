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
  FilePlus,
  Folder,
  Highlighter,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Loader2,
  PenTool,
  Pin,
  Printer,
  Redo2,
  Search,
  Sigma,
  Sparkles,
  Strikethrough,
  Table,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { CanvasObject, NotePageLayout } from '../types/studysprint';
import { downloadTextFile, generateId } from '../utils/storage';
import { escapeHtmlText, isSafeImageDataUrl, sanitizeRichHtml } from '../utils/htmlSanitizer';
import { assistNotesWithAI } from '../services/aiClient';
import { useTranslation } from '../i18n/translations';
import { NotesDrawingCanvas } from '../components/NotesDrawingCanvas';
import { buildShapePathData, buildSmoothFreehandPath } from '../utils/canvasGeometry';

const MATH_SYMBOLS = ['∑', '∫', '√', 'π', 'Δ', 'θ', 'α', 'β', 'λ', '∞', '≈', '≠', '≤', '≥', '±', '×', '÷', '→', '⇌', '²', '³'];

function renderVectorSvgHtml(objects?: CanvasObject[]): string {
  if (!objects || objects.length === 0) return '';
  const els = objects
    .map((obj) => {
      if (obj.kind === 'freehand') {
        const d = buildSmoothFreehandPath(obj.points || []);
        return `<path d="${d}" fill="none" stroke="${escapeHtmlText(obj.strokeColor)}" stroke-width="${obj.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${obj.opacity ?? 1}" />`;
      }
      if (obj.kind === 'text') {
        const fs = obj.fontSize || 16;
        return `<text x="${obj.x + 8}" y="${obj.y + fs + 4}" fill="${escapeHtmlText(obj.strokeColor)}" font-size="${fs}" font-weight="600">${escapeHtmlText(obj.text || '')}</text>`;
      }
      const { path } = buildShapePathData(
        obj.shapeType || 'rect',
        obj.x,
        obj.y,
        obj.width,
        obj.height,
        obj.points
      );
      return `<path d="${path}" fill="${escapeHtmlText(obj.fillColor || 'none')}" stroke="${escapeHtmlText(obj.strokeColor)}" stroke-width="${obj.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${obj.opacity ?? 1}" />`;
    })
    .join('');
  return `<svg viewBox="0 0 860 560" style="width:100%;height:auto;margin-top:12px;">${els}</svg>`;
}

export const NotesStudioPage: React.FC = () => {
  const {
    profile,
    subjects,
    notesDocs,
    createNoteDoc,
    updateNoteDoc,
    duplicateNoteDoc,
    deleteNoteDoc,
    addFlashcards,
    aiStatus,
    pushToast,
  } = useStudy();
  const { t } = useTranslation();

  const [selectedDocId, setSelectedDocId] = useState<string>(notesDocs[0]?.id || '');
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [docSearch, setDocSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);
  const [saveStateLabel, setSaveStateLabel] = useState('Ready');
  const [mathOpen, setMathOpen] = useState(false);
  const [mathFormulaText, setMathFormulaText] = useState('E = mc²');
  const [drawingMode, setDrawingMode] = useState(false);

  const [aiActionLoading, setAiActionLoading] = useState(false);
  const [aiAssistError, setAiAssistError] = useState<string | null>(null);
  const [aiAssistResult, setAiAssistResult] = useState<{
    heading: string;
    bodyMarkdown: string;
    keyConcepts: string[];
    flashcards: { front: string; back: string }[];
  } | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (notesDocs.length === 0) {
      const created = createNoteDoc('Study Notes — Notebook 1', 'General', subjects[0]?.id);
      setSelectedDocId(created.id);
      setActivePageIndex(0);
    } else if (!notesDocs.some((d) => d.id === selectedDocId)) {
      setSelectedDocId(notesDocs[0].id);
      setActivePageIndex(0);
    }
  }, [notesDocs, selectedDocId, createNoteDoc, subjects]);

  const activeDoc = notesDocs.find((d) => d.id === selectedDocId) || notesDocs[0];
  const currentPage = activeDoc?.pages[activePageIndex] || activeDoc?.pages[0];

  const folders = useMemo(
    () => Array.from(new Set(notesDocs.map((d) => d.folder || 'General'))),
    [notesDocs]
  );

  const filteredDocs = useMemo(() => {
    return [...notesDocs]
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      })
      .filter((d) => {
        if (onlyBookmarked && !d.bookmarked) return false;
        if (folderFilter !== 'all' && d.folder !== folderFilter) return false;
        if (subjectFilter !== 'all' && d.subjectId !== subjectFilter) return false;
        if (docSearch.trim()) {
          const q = docSearch.trim().toLowerCase();
          return (
            d.title.toLowerCase().includes(q) ||
            d.folder.toLowerCase().includes(q) ||
            (d.chapter || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [notesDocs, onlyBookmarked, folderFilter, subjectFilter, docSearch]);

  useEffect(() => {
    if (editorRef.current && currentPage) {
      const cleanHtml = sanitizeRichHtml(currentPage.htmlContent);
      if (editorRef.current.innerHTML !== cleanHtml) {
        editorRef.current.innerHTML = cleanHtml;
      }
    }
  }, [activeDoc?.id, currentPage?.id]);

  const markSavedNow = () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setSaveStateLabel(`Saved at ${nowTime}`);
  };

  const saveCurrentPageContent = (htmlOverride?: string) => {
    if (!activeDoc || !currentPage) return;
    const rawHtml = htmlOverride ?? editorRef.current?.innerHTML ?? currentPage.htmlContent;
    const html = sanitizeRichHtml(rawHtml);
    const updatedPages = activeDoc.pages.map((p, idx) =>
      idx === activePageIndex
        ? {
            ...p,
            htmlContent: html,
          }
        : p
    );
    updateNoteDoc(activeDoc.id, { pages: updatedPages });
    markSavedNow();
  };

  const saveCurrentPageObjects = (nextObjects: CanvasObject[], clearLegacy?: boolean) => {
    if (!activeDoc || !currentPage) return;
    const updatedPages = activeDoc.pages.map((p, idx) =>
      idx === activePageIndex
        ? {
            ...p,
            drawingObjects: nextObjects,
            drawingDataUrl: clearLegacy ? '' : p.drawingDataUrl,
          }
        : p
    );
    updateNoteDoc(activeDoc.id, { pages: updatedPages });
    markSavedNow();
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
      `<div style="font-family:'JetBrains Mono',monospace;background:#f8fafc;border:1px solid #cbd5e1;padding:8px 12px;border-radius:8px;margin:8px 0;color:#172033;">${safeText}</div><p></p>`
    );
    setMathOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|gif|webp)$/i.test(file.type)) {
      pushToast('error', 'Please select a PNG, JPG, GIF, or WebP image.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeImageDataUrl(reader.result)) {
        execFormat(
          'insertHTML',
          `<img src="${reader.result}" alt="Inserted diagram" style="max-width:100%;border-radius:8px;margin:10px 0;" /><p></p>`
        );
      } else {
        pushToast('error', 'Selected file could not be safely embedded.');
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
        drawingObjects: [],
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

  const exportDocumentHtml = () => {
    if (!activeDoc) return;
    const safeTitle = escapeHtmlText(activeDoc.title || 'Study Note');
    const body = activeDoc.pages
      .map((p, idx) => {
        const cleanPageHtml = sanitizeRichHtml(p.htmlContent);
        const drawingHtml =
          p.drawingDataUrl && isSafeImageDataUrl(p.drawingDataUrl)
            ? `<img src="${p.drawingDataUrl}" style="max-width:100%;" alt="Note sketch" />`
            : '';
        const vectorHtml = renderVectorSvgHtml(p.drawingObjects);
        return `<section style="page-break-after:always;padding:24px;border-bottom:1px solid #e2e8f0;">
            <p style="font-size:11px;color:#64748b;">Page ${idx + 1}</p>
            ${cleanPageHtml}
            ${drawingHtml}
            ${vectorHtml}
          </section>`;
      })
      .join('');
    downloadTextFile(
      `${activeDoc.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'note'}.html`,
      `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title></head><body><h1>${safeTitle}</h1>${body}</body></html>`,
      'text/html'
    );
    pushToast('success', 'Document exported as HTML');
  };

  const runAIAssist = async (
    action: 'summarize' | 'explain' | 'revision_notes' | 'extract_concepts' | 'flashcards' | 'practice_questions',
    useSelectionOnly = false
  ) => {
    if (!activeDoc || !profile.aiEnabled) {
      setAiAssistError('AI assistance is disabled in Settings.');
      return;
    }
    const selectionText = useSelectionOnly ? window.getSelection()?.toString().trim() || '' : '';
    const fullText = activeDoc.pages
      .map((p) => p.htmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
      .join('\n\n')
      .trim();

    if (useSelectionOnly && !selectionText) {
      setAiAssistError('Highlight a phrase or paragraph inside the note page first to explain the selection.');
      return;
    }
    const noteText = selectionText || fullText;
    if (!noteText) {
      setAiAssistError('Write some note content first so AI has real material to process.');
      return;
    }

    setAiActionLoading(true);
    setAiAssistError(null);
    try {
      const assist = await assistNotesWithAI({
        action,
        noteTitle: selectionText ? `${activeDoc.title} (Selected Excerpt)` : activeDoc.title,
        noteText,
        studentClass: profile.studentClass,
        language: profile.language,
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
    const updatedHtml = sanitizeRichHtml(`${currentPage.htmlContent}${blockHtml}`);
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
      : currentPage?.layout === 'dotted'
      ? 'notes-paper-dotted'
      : currentPage?.layout === 'cornell'
      ? 'notes-paper-cornell sm:pl-[190px]'
      : 'notes-paper-standard';

  return (
    <div className="space-y-4 ss-enter">
      {/* Handwritten Notebook Studio Header */}
      <div className="no-print ss-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-handwritten text-3xl sm:text-4xl font-bold text-[var(--accent-primary)] leading-none">
              {t.notes.handwrittenTitle}
            </h2>
            <span className="font-handwritten text-lg text-[var(--accent-secondary)]">
              {t.notes.handwrittenQuote}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t.notes.emptyHint}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">{saveStateLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Document Sidebar */}
        <aside className="no-print ss-card rounded-3xl p-4 lg:col-span-3 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{t.notes.allNotes}</h3>
            <button
              type="button"
              onClick={() => {
                const doc = createNoteDoc(
                  'Untitled Note',
                  folderFilter === 'all' ? 'General' : folderFilter,
                  subjects[0]?.id
                );
                setSelectedDocId(doc.id);
                setActivePageIndex(0);
              }}
              className="ss-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>{t.notes.newNote}</span>
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder={t.notes.searchPlaceholder}
              className="ss-input w-full rounded-xl py-1.5 pl-8 pr-2.5 text-xs"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter notes by subject"
            className="ss-input w-full rounded-xl px-2.5 py-1.5 text-xs"
          >
            <option value="all">{t.notes.allSubjects}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                onlyBookmarked
                  ? 'bg-amber-500/20 text-amber-500'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark className="h-3 w-3" />
              <span>{t.notes.starred}</span>
            </button>
            <button
              type="button"
              onClick={() => setFolderFilter('all')}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                folderFilter === 'all'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.common.all} ({notesDocs.length})
            </button>
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  folderFilter === f
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
              const docSub = subjects.find((s) => s.id === doc.subjectId);
              return (
                <div
                  key={doc.id}
                  className={`rounded-2xl border p-2.5 transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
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
                    <div className="flex items-center gap-1.5">
                      {doc.pinned && <Pin className="h-3 w-3 shrink-0 text-[#EC4899]" />}
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: docSub?.color || '#3B82F6' }}
                      />
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{doc.title}</p>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[var(--text-muted)] truncate">
                      {docSub?.name || doc.folder}
                      {doc.chapter ? ` · ${doc.chapter}` : ''} · {doc.pages.length}p
                    </p>
                  </button>
                  <div className="mt-2 flex items-center justify-end gap-1 border-t border-[var(--border-hairline)] pt-1.5">
                    <button
                      type="button"
                      onClick={() => updateNoteDoc(doc.id, { pinned: !doc.pinned })}
                      title={doc.pinned ? 'Unpin note' : 'Pin note to top'}
                      aria-label={`Pin ${doc.title}`}
                      className={`rounded p-1 ${
                        doc.pinned ? 'text-[#EC4899]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateNoteDoc(doc.id, { bookmarked: !doc.bookmarked })}
                      title={doc.bookmarked ? 'Remove bookmark' : 'Bookmark document'}
                      aria-label={`Bookmark ${doc.title}`}
                      className={`rounded p-1 ${
                        doc.bookmarked ? 'text-[#F59E0B]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark className={`h-3 w-3 ${doc.bookmarked ? 'fill-[#F59E0B]' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copy = duplicateNoteDoc(doc.id);
                        if (copy) setSelectedDocId(copy.id);
                      }}
                      title="Duplicate document"
                      aria-label={`Duplicate ${doc.title}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-secondary)]"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    {notesDocs.length > 1 && (
                      confirmDeleteDocId === doc.id ? (
                        <div className="inline-flex items-center gap-1 ml-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteNoteDoc(doc.id);
                              setConfirmDeleteDocId(null);
                              pushToast('info', 'Note document deleted');
                            }}
                            className="rounded bg-[#EF4444] px-1.5 py-0.5 text-[10px] font-semibold text-white"
                          >
                            {t.common.delete}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDocId(null)}
                            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
                          >
                            {t.common.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDocId(doc.id)}
                          title="Delete document"
                          aria-label={`Delete ${doc.title}`}
                          className="rounded p-1 text-[var(--text-muted)] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )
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
            {/* Document Header, Subject/Chapter Meta & Export */}
            <div className="no-print ss-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <input
                  type="text"
                  value={activeDoc.title}
                  onChange={(e) => {
                    updateNoteDoc(activeDoc.id, { title: e.target.value });
                    setSaveStateLabel('Saving...');
                  }}
                  aria-label="Document title"
                  className="ss-input rounded-xl px-3 py-1.5 font-display text-sm font-bold flex-1 min-w-[160px]"
                />
                <select
                  value={activeDoc.subjectId || ''}
                  onChange={(e) => updateNoteDoc(activeDoc.id, { subjectId: e.target.value || undefined })}
                  aria-label="Note subject"
                  className="ss-input rounded-xl px-2.5 py-1.5 text-xs"
                >
                  <option value="">General</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={activeDoc.chapter || ''}
                  onChange={(e) => updateNoteDoc(activeDoc.id, { chapter: e.target.value })}
                  aria-label="Chapter name"
                  placeholder="Chapter"
                  className="ss-input w-28 rounded-xl px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={activeDoc.folder}
                  onChange={(e) => updateNoteDoc(activeDoc.id, { folder: e.target.value || 'General' })}
                  aria-label="Folder name"
                  placeholder="Folder"
                  className="ss-input w-24 rounded-xl px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateNoteDoc(activeDoc.id, { pinned: !activeDoc.pinned })}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                    activeDoc.pinned
                      ? 'border-pink-500/40 bg-pink-500/15 text-[#EC4899]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span>{activeDoc.pinned ? t.notes.pinned : t.notes.pin}</span>
                </button>
                <button
                  type="button"
                  onClick={exportDocumentHtml}
                  className="ss-btn-secondary inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t.notes.exportHtml}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="ss-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{t.common.printPdf}</span>
                </button>
              </div>
            </div>

            {/* AI Notes Companion Bar */}
            <div className="no-print ss-card rounded-2xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] to-[#EC4899] text-white">
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                  <span>{t.notes.aiCompanion}</span>
                  {aiActionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={aiActionLoading || !profile.aiEnabled || !aiStatus.configured}
                    onClick={() => runAIAssist('explain', true)}
                    className="inline-flex items-center gap-1 rounded-xl border border-pink-500/35 bg-pink-500/15 px-2.5 py-1 text-[11px] font-semibold text-[#F472B6] hover:bg-pink-500/25 disabled:opacity-45"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{t.notes.explainSelection}</span>
                  </button>
                  {(
                    [
                      { id: 'summarize', label: t.notes.summarize },
                      { id: 'explain', label: t.notes.simplify },
                      { id: 'revision_notes', label: t.notes.revisionSheet },
                      { id: 'extract_concepts', label: t.notes.keyConcepts },
                      { id: 'flashcards', label: t.notes.flashcards },
                      { id: 'practice_questions', label: t.notes.practiceQs },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      disabled={aiActionLoading || !profile.aiEnabled || !aiStatus.configured}
                      onClick={() => runAIAssist(btn.id, false)}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:opacity-45"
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
                <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-3.5 text-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--accent-primary)]">{aiAssistResult.heading}</span>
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
                      className="ss-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      {t.notes.appendToPage}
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
                        className="ss-btn-secondary rounded-xl px-3 py-1.5 text-xs font-medium"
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
                className="ss-input rounded-xl px-2 py-1 text-xs mr-1"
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
                    className="rounded-xl p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}

              <label
                title="Text Color"
                className="inline-flex items-center gap-1 rounded-xl px-1.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <span>A</span>
                <input
                  type="color"
                  defaultValue="#172033"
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
                className="rounded-xl p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <Highlighter className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={insertTable}
                title="Insert Table"
                aria-label="Insert Table"
                className="rounded-xl p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <Table className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMathOpen((o) => !o)}
                title="Insert Math Equation"
                aria-label="Insert Math Equation"
                className={`rounded-xl p-1.5 ${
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
                className="rounded-xl p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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
                title="Toggle Interactive Drawing & Shape Studio"
                className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  drawingMode ? 'ss-btn-primary' : 'ss-btn-secondary'
                }`}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>{drawingMode ? t.notes.drawingActive : t.notes.drawShapes}</span>
              </button>
            </div>

            {/* Math Equation Popover */}
            {mathOpen && (
              <div className="no-print ss-card rounded-2xl p-3 space-y-2.5">
                <div className="flex flex-wrap gap-1">
                  {MATH_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => setMathFormulaText((text) => `${text}${sym}`)}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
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
                    className="ss-input flex-1 rounded-xl px-3 py-1.5 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={insertMathBlock}
                    className="ss-btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    Insert Equation
                  </button>
                </div>
              </div>
            )}

            {/* Document Page Sheet + Interactive Vector Drawing & Shape Studio */}
            <div className="print-only-area relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-md">
              <div
                ref={editorRef}
                contentEditable={!drawingMode}
                suppressContentEditableWarning
                onPaste={(e) => {
                  const html = e.clipboardData?.getData('text/html');
                  if (html) {
                    e.preventDefault();
                    const safe = sanitizeRichHtml(html);
                    document.execCommand('insertHTML', false, safe);
                    saveCurrentPageContent();
                  } else {
                    const text = e.clipboardData?.getData('text/plain');
                    if (text !== undefined) {
                      e.preventDefault();
                      document.execCommand('insertHTML', false, escapeHtmlText(text).replace(/\n/g, '<br />'));
                      saveCurrentPageContent();
                    }
                  }
                }}
                onInput={() => saveCurrentPageContent()}
                className={`min-h-[560px] w-full p-8 sm:p-10 text-sm leading-relaxed focus:outline-none ${layoutClass}`}
              />
              <NotesDrawingCanvas
                pageId={currentPage.id}
                objects={currentPage.drawingObjects || []}
                legacyDataUrl={currentPage.drawingDataUrl}
                drawingMode={drawingMode}
                onToggleDrawingMode={() => setDrawingMode((d) => !d)}
                onChangeObjects={saveCurrentPageObjects}
              />
            </div>

            {/* Page Navigation & Layout Footer */}
            <div className="no-print ss-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePageIndex === 0}
                  onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                  className="ss-btn-secondary rounded-xl p-1.5 disabled:opacity-40"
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
                  className="ss-btn-secondary rounded-xl p-1.5 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={addNewPage}
                  className="ss-btn-secondary rounded-xl px-2.5 py-1 text-xs font-medium"
                >
                  {t.notes.addPageBreak}
                </button>
                {activeDoc.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={deleteCurrentPage}
                    className="rounded-xl px-2 py-1 text-xs font-medium text-[#EF4444] hover:bg-red-500/15"
                  >
                    {t.notes.removePage}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--text-muted)]">{t.notes.pageLayout}:</span>
                <select
                  value={currentPage.layout}
                  onChange={(e) => setPageLayout(e.target.value as NotePageLayout)}
                  aria-label="Page layout style"
                  className="ss-input rounded-xl px-2.5 py-1 text-xs"
                >
                  <option value="standard">{t.notes.layouts.standard}</option>
                  <option value="lined">{t.notes.layouts.lined}</option>
                  <option value="grid">{t.notes.layouts.grid}</option>
                  <option value="dotted">{t.notes.layouts.dotted}</option>
                  <option value="cornell">{t.notes.layouts.cornell}</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
