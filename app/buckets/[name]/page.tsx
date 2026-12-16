'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DragEvent, FormEvent, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  api,
  fileUrl,
  Folder,
  FOLDER_SUGGESTIONS,
  formatBytes,
  formatDate,
  ListResult,
  StoredFile,
} from '@/lib/api';
import {
  FileBadge,
  Highlight,
  IconDownload,
  IconExternal,
  IconFolder,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUpload,
  Modal,
  Spinner,
  useToast,
} from '@/components/ui';
import FileList, { ViewMode, ViewToggle } from '@/components/FileList';

const ACCEPT = '.pdf,.docx,.xlsx,.jpg,.jpeg';
const ALLOWED = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'];

export default function BucketPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      }
    >
      <BucketPage />
    </Suspense>
  );
}

function BucketPage() {
  const { name } = useParams<{ name: string }>();
  const bucket = decodeURIComponent(name);
  const router = useRouter();
  const params = useSearchParams();
  const path = params.get('path') ?? '';
  const toast = useToast();

  const [data, setData] = useState<ListResult | null>(null);
  const [error, setError] = useState('');
  const [showFolder, setShowFolder] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [confirmDel, setConfirmDel] = useState<{ kind: 'file' | 'folder'; path: string; name: string } | null>(null);
  const [view, setView] = useState<ViewMode>('grid');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StoredFile[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  const load = useCallback(async () => {
    try {
      setError('');
      setData(await api.list(bucket, path));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [bucket, path]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const go = (p: string) => router.push(`/buckets/${bucket}${p ? `?path=${encodeURIComponent(p)}` : ''}`);

  // ---------- Upload ----------
  const upload = async (list: FileList | File[]) => {
    const files = Array.from(list);
    if (!files.length) return;
    const bad = files.filter((f) => !ALLOWED.includes(f.name.split('.').pop()?.toLowerCase() ?? ''));
    if (bad.length) {
      toast('error', `Format tidak didukung: ${bad.map((f) => f.name).join(', ')}. Gunakan PDF, DOCX, XLSX, atau JPG.`);
      return;
    }
    setProgress(0);
    try {
      const res = await api.upload(bucket, path, files, setProgress);
      toast('success', `${res.length} file berhasil diunggah ke ${path || 'root'}.`);
      await load();
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (e.dataTransfer.files?.length) upload(e.dataTransfer.files);
  };

  // ---------- Pencarian di dalam bucket ----------
  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return setResults(null);
    try {
      setResults((await api.search(query.trim(), bucket)).results);
    } catch (err) {
      toast('error', (err as Error).message);
    }
  };

  // ---------- Hapus ----------
  const doDelete = async () => {
    if (!confirmDel) return;
    try {
      if (confirmDel.kind === 'file') await api.deleteFile(bucket, confirmDel.path);
      else await api.deleteFolder(bucket, confirmDel.path);
      toast('success', `${confirmDel.kind === 'file' ? 'File' : 'Folder'} "${confirmDel.name}" dihapus.`);
      setConfirmDel(null);
      if (results) setResults(results.filter((r) => r.path !== confirmDel.path));
      load();
    } catch (e) {
      toast('error', (e as Error).message);
    }
  };

  const copyLink = async (f: StoredFile) => {
    try {
      await navigator.clipboard.writeText(fileUrl(f));
      toast('success', 'URL publik file disalin.');
    } catch {
      toast('error', 'Gagal menyalin URL.');
    }
  };

  const crumbs = path ? path.split('/') : [];

  return (
    <div
      className="relative space-y-5"
      onDragEnter={(e) => {
        e.preventDefault();
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        dragDepth.current--;
        if (dragDepth.current <= 0) setDragging(false);
      }}
      onDrop={onDrop}
    >
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1 rounded-full bg-white px-4 py-2 text-sm text-slate-500 shadow-sm ring-1 ring-violet-100">
        <Link href="/" className="hover:text-violet-700">Bucket</Link>
        <span>/</span>
        <button onClick={() => go('')} className={`font-mono hover:text-violet-700 ${!path ? 'font-semibold text-slate-900' : ''}`}>
          {bucket}
        </button>
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-1">
            <span>/</span>
            <button
              onClick={() => go(crumbs.slice(0, i + 1).join('/'))}
              className={`hover:text-violet-700 ${i === crumbs.length - 1 ? 'font-semibold text-slate-900' : ''}`}
            >
              {c}
            </button>
          </span>
        ))}
      </nav>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={search} className="relative min-w-[220px] flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input rounded-full pl-9"
            placeholder={`Cari file di ${bucket}…`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) setResults(null);
            }}
          />
        </form>
        <ViewToggle view={view} onChange={setView} />
        <button className="btn-ghost" onClick={() => setShowFolder(true)}>
          <IconPlus /> Folder Baru
        </button>
        <button className="btn-primary" onClick={() => inputRef.current?.click()} disabled={progress !== null}>
          <IconUpload /> Unggah File
        </button>
        <input ref={inputRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>

      {progress !== null && (
        <div className="card px-4 py-3">
          <div className="mb-1.5 flex justify-between text-xs text-slate-600">
            <span>Mengunggah ke {path || 'root'}…</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-violet-100">
            <div className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && <div className="card border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {/* Hasil pencarian */}
      {results !== null ? (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-sm">
            <span>
              <b>{results.length}</b> file cocok dengan “{query}” di <span className="font-mono">{bucket}</span>
            </span>
            <button className="text-violet-700 hover:underline" onClick={() => { setQuery(''); setResults(null); }}>
              Tutup pencarian
            </button>
          </div>
          {results.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">Tidak ada file yang cocok.</p>
          ) : (
            <div className={view === 'grid' ? 'p-4' : ''}><FileList files={results} view={view} query={query} showPath onCopy={copyLink} onDelete={(f) => setConfirmDel({ kind: 'file', path: f.path, name: f.name })} /></div>
          )}
        </section>
      ) : !data ? (
        !error && (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        )
      ) : (
        <div className="space-y-6">
          {data.folders.length === 0 && data.files.length === 0 && (
            <div className="card px-6 py-14 text-center">
              <p className="font-semibold">Folder ini masih kosong</p>
              <p className="mt-1 text-sm text-slate-500">Buat folder baru, atau tarik & lepas file ke halaman ini.</p>
            </div>
          )}
          {data.folders.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-violet-500">Folder</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.folders.map((f) => (
                  <FolderTile key={f.path} folder={f} onOpen={() => go(f.path)} onDelete={() => setConfirmDel({ kind: 'folder', path: f.path, name: f.name })} />
                ))}
              </div>
            </section>
          )}
          {data.files.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-violet-500">File</h2>
              <div className={view === 'grid' ? '' : 'card overflow-hidden'}>
                <FileList files={data.files} view={view} onCopy={copyLink} onDelete={(f) => setConfirmDel({ kind: 'file', path: f.path, name: f.name })} />
              </div>
            </section>
          )}
        </div>
      )}

      {/* Area drag & drop */}
      <button
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-violet-300 bg-white/60 px-6 py-8 text-center text-sm text-slate-500 transition hover:border-violet-500 hover:bg-violet-50"
      >
        <IconUpload className="mb-2 h-6 w-6 text-violet-400" />
        <span>
          <b className="text-slate-700">Tarik & lepas file</b> ke sini atau <span className="text-violet-700">pilih file</span>
        </span>
        <span className="mt-1 text-xs">PDF, DOCX, XLSX, JPG · maks. 10 MB per file · tujuan: <span className="font-mono">{bucket}/{path}</span></span>
      </button>

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-violet-600/15 p-6">
          <div className="rounded-3xl border-2 border-dashed border-violet-500 bg-white px-10 py-8 text-center shadow-xl">
            <IconUpload className="mx-auto mb-2 h-8 w-8 text-violet-600" />
            <p className="font-semibold">Lepaskan untuk mengunggah</p>
            <p className="text-sm text-slate-500">ke <span className="font-mono">{bucket}/{path}</span></p>
          </div>
        </div>
      )}

      <NewFolderModal
        open={showFolder}
        bucket={bucket}
        parent={path}
        existing={data?.folders.map((f) => f.name) ?? []}
        onClose={() => setShowFolder(false)}
        onCreated={(f) => {
          toast('success', `Folder "${f.name}" dibuat.`);
          setShowFolder(false);
          load();
        }}
      />

      <Modal open={!!confirmDel} title={`Hapus ${confirmDel?.kind === 'file' ? 'File' : 'Folder'}`} onClose={() => setConfirmDel(null)}>
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus <b>{confirmDel?.name}</b>
          {confirmDel?.kind === 'folder' ? ' beserta seluruh isinya' : ''}? Tindakan ini tidak dapat dibatalkan.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setConfirmDel(null)}>Batal</button>
          <button className="btn-danger" onClick={doDelete}>Hapus</button>
        </div>
      </Modal>
    </div>
  );
}

function FolderTile({ folder, onOpen, onDelete }: { folder: Folder; onOpen: () => void; onDelete: () => void }) {
  return (
    <div className="card group flex items-center gap-3 p-3 transition hover:-translate-y-0.5 hover:shadow-lg">
      <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-400 text-white">
          <IconFolder />
        </span>
        <span className="truncate text-sm font-semibold">{folder.name}</span>
      </button>
      <button onClick={onDelete} title="Hapus folder" className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100">
        <IconTrash />
      </button>
    </div>
  );
}

function NewFolderModal({
  open,
  bucket,
  parent,
  existing,
  onClose,
  onCreated,
}: {
  open: boolean;
  bucket: string;
  parent: string;
  existing: string[];
  onClose: () => void;
  onCreated: (f: Folder) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setName('');
  }, [open]);

  const suggestions = parent ? [] : (FOLDER_SUGGESTIONS[bucket] ?? []).filter((s) => !existing.includes(s));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      onCreated(await api.createFolder(bucket, parent ? `${parent}/${name.trim()}` : name.trim()));
    } catch (err) {
      toast('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Folder Baru" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {suggestions.length > 0 && (
          <div>
            <span className="label">Saran folder untuk {bucket}</span>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setName(s)}
                  className="rounded-full border border-violet-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-violet-500 hover:text-violet-700"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="label" htmlFor="fname">Nama folder</label>
          <input id="fname" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Data_Mahasiswa" autoFocus />
          <p className="mt-1 text-xs text-slate-500">
            Lokasi: <span className="font-mono">{bucket}/{parent ? parent + '/' : ''}{name || '…'}</span>
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={!name.trim() || busy}>{busy ? 'Membuat…' : 'Buat Folder'}</button>
        </div>
      </form>
    </Modal>
  );
}
