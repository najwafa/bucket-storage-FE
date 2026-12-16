'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { api, Bucket } from '@/lib/api';
import { IconBucket, IconCloud, IconHome, IconMenu, IconSearch } from './ui';

export const BUCKETS_CHANGED = 'buckets-changed';

export default function Sidebar({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [open, setOpen] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [driver, setDriver] = useState('');

  useEffect(() => setQ(params.get('q') ?? ''), [params]);
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const load = () => api.listBuckets().then(setBuckets).catch(() => {});
    load();
    window.addEventListener(BUCKETS_CHANGED, load);
    return () => window.removeEventListener(BUCKETS_CHANGED, load);
  }, []);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        setStatus('online');
        setDriver(h.driver);
      })
      .catch(() => setStatus('offline'));
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  const navCls = (active: boolean) =>
    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
      active ? 'bg-white/12 text-white' : 'text-violet-200/80 hover:bg-white/8 hover:text-white'
    }`;

  const dot = status === 'online' ? 'bg-emerald-400' : status === 'offline' ? 'bg-rose-400' : 'bg-slate-400';

  return (
    <div className="min-h-screen lg:pl-64">
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gradient-to-b from-night to-night-2 px-4 py-5 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Link href="/" className="mb-6 flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-500/30">
            <IconCloud className="h-6 w-6" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold text-white">CloudDrive</span>
            <span className="block text-[11px] text-violet-300">Dokumen Kampus</span>
          </span>
        </Link>

        <nav className="space-y-1">
          <Link href="/" className={navCls(pathname === '/')}>
            <IconHome className="h-[18px] w-[18px]" /> Beranda
          </Link>
          <Link href="/search" className={navCls(pathname === '/search')}>
            <IconSearch className="h-[18px] w-[18px]" /> Pencarian
          </Link>
        </nav>

        <div className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-widest text-violet-400">Bucket</div>
        <nav className="-mx-1 flex-1 space-y-0.5 overflow-y-auto px-1">
          {buckets.map((b) => {
            const active = pathname === `/buckets/${b.name}`;
            return (
              <Link key={b.name} href={`/buckets/${b.name}`} className={navCls(active)}>
                <IconBucket className="h-[18px] w-[18px] shrink-0" />
                <span className="min-w-0 flex-1 truncate">{b.name.replace(/^bucket-/, '')}</span>
                <span className="text-[11px] tabular-nums text-violet-300/70">{b.fileCount}</span>
              </Link>
            );
          })}
          {buckets.length === 0 && <p className="px-3 text-xs text-violet-300/60">Belum ada bucket.</p>}
        </nav>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/6 px-3 py-2.5 text-xs text-violet-200">
          <span className={`h-2 w-2 rounded-full ${dot}`} />
          {status === 'online' ? `Server aktif · ${driver}` : status === 'offline' ? 'Server tidak terhubung' : 'Memeriksa server…'}
        </div>
      </aside>

      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-violet-100 bg-[#f6f4fb]/85 px-4 py-3 backdrop-blur sm:px-8">
        <button className="rounded-lg p-2 text-violet-900 hover:bg-violet-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">
          <IconMenu />
        </button>
        <form onSubmit={submit} className="relative w-full max-w-xl">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari dokumen di semua bucket…"
            className="input rounded-full pl-10"
            aria-label="Cari file"
          />
        </form>
      </div>

      <main className="px-4 py-7 sm:px-8">
        <div className="mx-auto max-w-6xl">{children}</div>
        <footer className="mx-auto mt-12 max-w-6xl text-xs text-slate-400">
          CloudDrive · UAS Cloud Computing · Sistem Informasi S-1 Universitas Pamulang
        </footer>
      </main>
    </div>
  );
}
