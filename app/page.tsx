'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, Bucket, BUCKET_PRESETS, formatBytes, formatDate } from '@/lib/api';
import { IconBucket, IconGlobe, IconPlus, IconRefresh, IconTrash, Modal, Spinner, useToast } from '@/components/ui';
import { BUCKETS_CHANGED } from '@/components/Sidebar';

const GRADIENTS = [
  'from-violet-500 to-fuchsia-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-rose-500',
  'from-pink-500 to-purple-600',
];
const notify = () => window.dispatchEvent(new Event(BUCKETS_CHANGED));

export default function DashboardPage() {
  const toast = useToast();
  const [buckets, setBuckets] = useState<Bucket[] | null>(null);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [toDelete, setToDelete] = useState<Bucket | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      setBuckets(await api.listBuckets());
    } catch (e) {
      setError((e as Error).message);
      setBuckets([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = (buckets ?? []).reduce(
    (a, b) => ({ files: a.files + b.fileCount, folders: a.folders + b.folderCount, size: a.size + b.totalSize }),
    { files: 0, folders: 0, size: 0 },
  );

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-purple-700 to-fuchsia-600 px-6 py-8 text-white shadow-xl shadow-violet-500/20 sm:px-10">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-fuchsia-300/20" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-200">Ruang simpan dokumen kampus</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Halo, selamat datang di CloudDrive</h1>
            <p className="mt-2 text-sm text-violet-100">
              Simpan dan temukan dokumen mahasiswa, dosen, materi, administrasi, dan arsip dalam satu tempat.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn border border-white/30 bg-white/10 text-white hover:bg-white/20" onClick={load} title="Muat ulang">
              <IconRefresh /> Muat ulang
            </button>
            <button className="btn bg-white text-violet-700 hover:bg-violet-50" onClick={() => setShowCreate(true)}>
              <IconPlus /> Bucket Baru
            </button>
          </div>
        </div>
        <div className="relative mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ['Bucket', buckets?.length ?? 0],
            ['Folder', totals.folders],
            ['File', totals.files],
            ['Terpakai', formatBytes(totals.size)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white/12 px-4 py-3 backdrop-blur">
              <div className="text-2xl font-bold tabular-nums">{value}</div>
              <div className="text-xs text-violet-100">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {error && <div className="card border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {buckets === null ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : buckets.length === 0 && !error ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 text-violet-600">
            <IconBucket />
          </span>
          <h2 className="font-semibold">Belum ada bucket</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Buat bucket pertama untuk mulai menyimpan dokumen. Contoh: <code>bucket-akademik</code>.
          </p>
          <button className="btn-primary mt-5" onClick={() => setShowCreate(true)}>
            <IconPlus /> Buat Bucket
          </button>
        </div>
      ) : (
        <section>
          <h2 className="mb-3 text-lg font-bold">Bucket kamu</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {buckets.map((b, i) => (
              <div key={b.name} className="card group relative overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/10">
                <div className={`flex items-center gap-3 bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} px-5 py-4 text-white`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20">
                    <IconBucket className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/buckets/${b.name}`} className="block truncate font-bold after:absolute after:inset-0">
                      {b.name}
                    </Link>
                    <p className="truncate text-xs text-white/80">{b.description || 'Tanpa deskripsi'}</p>
                  </div>
                  <button
                    className="relative z-10 rounded-lg p-1.5 text-white/70 opacity-0 transition hover:bg-white/20 hover:text-white group-hover:opacity-100"
                    title="Hapus bucket"
                    onClick={() => setToDelete(b)}
                  >
                    <IconTrash />
                  </button>
                </div>
                <div className="grid grid-cols-3 divide-x divide-violet-50 px-2 py-4 text-center text-xs text-slate-500">
                  <div><div className="text-lg font-bold text-slate-800 tabular-nums">{b.folderCount}</div>folder</div>
                  <div><div className="text-lg font-bold text-slate-800 tabular-nums">{b.fileCount}</div>file</div>
                  <div><div className="text-lg font-bold text-slate-800 tabular-nums">{formatBytes(b.totalSize)}</div>ukuran</div>
                </div>
                <div className="flex items-center justify-between border-t border-violet-50 px-5 py-2.5 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600"><IconGlobe /> Publik</span>
                  <span>{formatDate(b.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <CreateBucketModal
        open={showCreate}
        existing={(buckets ?? []).map((b) => b.name)}
        onClose={() => setShowCreate(false)}
        onCreated={(b) => {
          toast('success', `Bucket "${b.name}" berhasil dibuat.`);
          setShowCreate(false);
          notify();
          load();
        }}
      />
      <DeleteBucketModal
        bucket={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={(name) => {
          toast('success', `Bucket "${name}" berhasil dihapus.`);
          setToDelete(null);
          notify();
          load();
        }}
      />
    </div>
  );
}

function CreateBucketModal({
  open,
  existing,
  onClose,
  onCreated,
}: {
  open: boolean;
  existing: string[];
  onClose: () => void;
  onCreated: (b: Bucket) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setDesc('');
    }
  }, [open]);

  const valid = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(name);
  const presets = BUCKET_PRESETS.filter((p) => !existing.includes(p.name));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      onCreated(await api.createBucket(name, desc));
    } catch (err) {
      toast('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Buat Bucket Baru" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {presets.length > 0 && (
          <div>
            <span className="label">Pilihan cepat</span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  type="button"
                  key={p.name}
                  onClick={() => {
                    setName(p.name);
                    setDesc(p.description);
                  }}
                  className="rounded-full border border-violet-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-violet-500 hover:text-violet-700"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label className="label" htmlFor="bname">Nama bucket</label>
          <input
            id="bname"
            className="input font-mono"
            value={name}
            onChange={(e) => setName(e.target.value.toLowerCase())}
            placeholder="bucket-akademik"
            autoFocus
          />
          <p className={`mt-1 text-xs ${name && !valid ? 'text-rose-600' : 'text-slate-500'}`}>
            3–63 karakter: huruf kecil, angka, dan tanda hubung (-).
          </p>
        </div>
        <div>
          <label className="label" htmlFor="bdesc">Fungsi / deskripsi</label>
          <input
            id="bdesc"
            className="input"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Penyimpanan data mahasiswa"
          />
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-900">
          <IconGlobe /> Bucket dibuat dengan akses <b>publik</b>: file dapat dibuka melalui URL.
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
          <button className="btn-primary" disabled={!valid || busy}>
            {busy ? 'Membuat…' : 'Buat Bucket'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteBucketModal({
  bucket,
  onClose,
  onDeleted,
}: {
  bucket: Bucket | null;
  onClose: () => void;
  onDeleted: (name: string) => void;
}) {
  const toast = useToast();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setConfirm(''), [bucket]);
  if (!bucket) return null;

  const del = async () => {
    setBusy(true);
    try {
      await api.deleteBucket(bucket.name);
      onDeleted(bucket.name);
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title="Hapus Bucket" onClose={onClose}>
      <p className="text-sm text-slate-600">
        Bucket <b className="font-mono">{bucket.name}</b> beserta <b>{bucket.folderCount} folder</b> dan{' '}
        <b>{bucket.fileCount} file</b> di dalamnya akan dihapus permanen.
      </p>
      <label className="label mt-4" htmlFor="confirm">
        Ketik <span className="font-mono">{bucket.name}</span> untuk konfirmasi
      </label>
      <input id="confirm" className="input font-mono" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoFocus />
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Batal</button>
        <button className="btn-danger" disabled={confirm !== bucket.name || busy} onClick={del}>
          {busy ? 'Menghapus…' : 'Hapus Bucket'}
        </button>
      </div>
    </Modal>
  );
}
