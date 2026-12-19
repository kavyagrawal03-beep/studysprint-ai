import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  File,
  FileCode2,
  FileImage,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export interface StoredStudyFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  category: 'notes' | 'reference' | 'worksheet' | 'image' | 'other';
  contentText?: string;
  dataUrl?: string;
  createdAt: number;
}

const LS_FILES_KEY = 'studysprint_workspace_files_v1';
const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per file for safe browser storage

function loadStoredFiles(): StoredStudyFile[] {
  try {
    const raw = localStorage.getItem(LS_FILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredFiles(files: StoredStudyFile[]): boolean {
  try {
    localStorage.setItem(LS_FILES_KEY, JSON.stringify(files));
    return true;
  } catch {
    return false;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferCategory(mime: string, name: string): StoredStudyFile['category'] {
  if (mime.startsWith('image/')) return 'image';
  const lower = name.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.txt') || lower.includes('note')) return 'notes';
  if (lower.endsWith('.csv') || lower.endsWith('.pdf') || lower.includes('sheet')) return 'worksheet';
  if (lower.endsWith('.ts') || lower.endsWith('.tsx') || lower.endsWith('.js') || lower.endsWith('.py') || lower.endsWith('.json')) {
    return 'reference';
  }
  return 'other';
}

function FileIcon({ file }: { file: StoredStudyFile }) {
  if (file.mimeType.startsWith('image/')) return <FileImage className="h-4 w-4 text-[var(--accent-primary)]" />;
  if (file.category === 'reference') return <FileCode2 className="h-4 w-4 text-[var(--accent-primary)]" />;
  if (file.category === 'notes' || file.category === 'worksheet') {
    return <FileText className="h-4 w-4 text-[var(--accent-primary)]" />;
  }
  return <File className="h-4 w-4 text-[var(--text-muted)]" />;
}

export const StudyFilesDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [files, setFiles] = useState<StoredStudyFile[]>(loadStoredFiles);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addingNote, setAddingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.contentText && f.contentText.toLowerCase().includes(q))
    );
  }, [files, search]);

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedId) || null,
    [files, selectedId]
  );

  const totalBytes = useMemo(
    () => files.reduce((acc, f) => acc + f.sizeBytes, 0),
    [files]
  );

  const commitFiles = (next: StoredStudyFile[], okText: string) => {
    const saved = saveStoredFiles(next);
    if (!saved) {
      setStatusMessage('Browser storage limit reached. Try removing an older or larger file.');
      return false;
    }
    setFiles(next);
    setStatusMessage(okText);
    window.setTimeout(() => setStatusMessage(null), 2800);
    return true;
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;

    const added: StoredStudyFile[] = [];
    for (const file of Array.from(list)) {
      if (file.size > MAX_FILE_BYTES) {
        setStatusMessage(`"${file.name}" exceeds the 2 MB browser-storage limit.`);
        continue;
      }
      const isText =
        file.type.startsWith('text/') ||
        /\.(md|txt|json|csv|ts|tsx|js|jsx|py|html|css|sql)$/i.test(file.name);

      if (isText) {
        const text = await file.text();
        added.push({
          id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          category: inferCategory(file.type, file.name),
          contentText: text,
          createdAt: Date.now(),
        });
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
        added.push({
          id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          category: inferCategory(file.type, file.name),
          dataUrl,
          createdAt: Date.now(),
        });
      }
    }

    if (added.length > 0) {
      const next = [...added, ...files];
      if (commitFiles(next, `Added ${added.length} file${added.length > 1 ? 's' : ''} locally`)) {
        setSelectedId(added[0].id);
      }
    }
    e.target.value = '';
  };

  const handleSaveTextFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = noteTitle.trim();
    const cleanBody = noteBody.trim();
    if (!cleanTitle || !cleanBody) return;
    const name = cleanTitle.includes('.') ? cleanTitle : `${cleanTitle}.md`;
    const newItem: StoredStudyFile = {
      id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      mimeType: 'text/markdown',
      sizeBytes: new Blob([cleanBody]).size,
      category: inferCategory('text/markdown', name),
      contentText: cleanBody,
      createdAt: Date.now(),
    };
    const next = [newItem, ...files];
    if (commitFiles(next, `Saved "${name}" to Study Files`)) {
      setNoteTitle('');
      setNoteBody('');
      setAddingNote(false);
      setSelectedId(newItem.id);
    }
  };

  const handleDownload = (file: StoredStudyFile) => {
    const a = document.createElement('a');
    if (file.dataUrl) {
      a.href = file.dataUrl;
    } else {
      const blob = new Blob([file.contentText || ''], { type: file.mimeType || 'text/plain' });
      a.href = URL.createObjectURL(blob);
    }
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDelete = (id: string) => {
    const next = files.filter((f) => f.id !== id);
    if (commitFiles(next, 'File removed from Study Files')) {
      if (selectedId === id) setSelectedId(null);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Study Files side panel"
      className="no-print fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-[#171B22]/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <FolderOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                Study Files &amp; References
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                {files.length} file{files.length === 1 ? '' : 's'} · {formatBytes(totalBytes)} saved locally
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Study Files panel"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleUpload}
              className="hidden"
              accept=".txt,.md,.pdf,.csv,.json,.js,.ts,.tsx,.py,.html,.css,image/*"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ss-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Files</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingNote((v) => !v);
                setSelectedId(null);
              }}
              className="ss-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Paste Reference</span>
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded files..."
              className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>

          {statusMessage && (
            <p className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--accent-primary)]">
              {statusMessage}
            </p>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {addingNote && (
            <form
              onSubmit={handleSaveTextFile}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Save a Text or Markdown File
                </p>
                <button
                  type="button"
                  onClick={() => setAddingNote(false)}
                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
              <input
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="File name (e.g. physics-formulas.md)"
                className="ss-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--bg-surface)]"
              />
              <textarea
                required
                rows={5}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Paste your study notes, prompt reference, or syllabus text here..."
                className="ss-input w-full rounded-xl px-3 py-2 text-xs bg-[var(--bg-surface)] font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="ss-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Save File
                </button>
              </div>
            </form>
          )}

          {selectedFile && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    {formatBytes(selectedFile.sizeBytes)} · {selectedFile.category}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedFile)}
                    title="Download file"
                    className="ss-btn-secondary flex h-8 w-8 items-center justify-center rounded-lg"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    title="Close preview"
                    className="ss-btn-secondary flex h-8 w-8 items-center justify-center rounded-lg"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selectedFile.mimeType.startsWith('image/') && selectedFile.dataUrl ? (
                <img
                  src={selectedFile.dataUrl}
                  alt={selectedFile.name}
                  className="max-h-72 w-full rounded-xl border border-[var(--border-hairline)] object-contain bg-[var(--bg-surface)]"
                />
              ) : selectedFile.contentText !== undefined ? (
                <pre className="max-h-72 overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-[11px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap font-mono">
                  {selectedFile.contentText}
                </pre>
              ) : (
                <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-muted)]">
                  Preview is not available for this binary file format. Use the download icon above to open it.
                </p>
              )}
            </div>
          )}

          {filteredFiles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 p-8 text-center space-y-2">
              <FolderOpen className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {search ? 'No matching files' : 'Your Study Files drawer is empty'}
              </p>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {search
                  ? 'Try a different keyword or clear your search.'
                  : 'Upload PDFs, images, Markdown notes, or paste reference documents to keep all your study files accessible in one side panel.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredFiles.map((file) => {
                const active = selectedId === file.id;
                return (
                  <div
                    key={file.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                      active
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(file.id);
                        setAddingNote(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)]">
                        <FileIcon file={file} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                          {file.name}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatBytes(file.sizeBytes)} · {new Date(file.createdAt).toLocaleDateString()}
                        </span>
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownload(file)}
                        aria-label={`Download ${file.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(file.id)}
                        aria-label={`Delete ${file.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--color-error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--border-hairline)] px-5 py-3 text-[11px] text-[var(--text-muted)]">
          Stored privately inside your browser (up to 2 MB per file).
        </div>
      </aside>
    </div>
  );
};
