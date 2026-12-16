'use client';

import Link from 'next/link';
import { fileUrl, formatBytes, formatDate, StoredFile } from '@/lib/api';
import { FileBadge, Highlight, IconDownload, IconExternal, IconGrid, IconList, IconTrash } from './ui';

export type ViewMode = 'grid' | 'list';

type Props = {
  files: StoredFile[];
  view?: ViewMode;
  query?: string;
  showPath?: boolean;
  showBucket?: boolean;
  onCopy?: (f: StoredFile) => void;
  onDelete?: (f: StoredFile) => void;
};

const folderOf = (f: StoredFile) => (f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '');

function Actions({ f, onCopy, onDelete }: { f: StoredFile } & Pick<Props, 'onCopy' | 'onDelete'>) {
  const b = 'rounded-lg p-1.5 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700';
  return (
    <div className="flex items-center gap-0.5">
      <a href={fileUrl(f)} target="_blank" rel="noreferrer" title="Buka" className={b}><IconExternal /></a>
      <a href={fileUrl(f, true)} title="Unduh" className={b}><IconDownload /></a>
      {onCopy && (
        <button onClick={() => onCopy(f)} title="Salin URL publik" className={`${b} text-xs font-semibold`}>URL</button>
      )}
      {onDelete && (
        <button onClick={() => onDelete(f)} title="Hapus" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
          <IconTrash />
        </button>
      )}
    </div>
  );
}

function Location({ f, showBucket }: { f: StoredFile; showBucket?: boolean }) {
  const folder = folderOf(f);
  return (
    <Link
      href={`/buckets/${f.bucket}${folder ? `?path=${encodeURIComponent(folder)}` : ''}`}
      className="block truncate text-xs text-slate-500 hover:text-violet-700"
    >
      {showBucket ? `${f.bucket}/` : ''}{folder || '(root)'}
    </Link>
  );
}

export default function FileList({ files, view = 'list', query = '', showPath, showBucket, onCopy, onDelete }: Props) {
  if (view === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {files.map((f) => (
          <div key={f.bucket + f.path} className="card flex flex-col items-center p-4 text-center transition hover:-translate-y-0.5 hover:shadow-lg">
            <FileBadge name={f.name} large />
            <a href={fileUrl(f)} target="_blank" rel="noreferrer" title={f.name} className="mt-3 line-clamp-2 min-h-10 break-all text-sm font-semibold hover:text-violet-700">
              <Highlight text={f.name} query={query} />
            </a>
            {(showPath || showBucket) && <div className="w-full"><Location f={f} showBucket={showBucket} /></div>}
            <div className="mt-1 text-xs text-slate-500">{formatBytes(f.size)} · {formatDate(f.updatedAt).split(',')[0]}</div>
            <div className="mt-2 border-t border-violet-50 pt-2"><Actions f={f} onCopy={onCopy} onDelete={onDelete} /></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-violet-50">
      {files.map((f) => (
        <li key={f.bucket + f.path} className="flex items-center gap-3 px-4 py-3 transition hover:bg-violet-50/50">
          <FileBadge name={f.name} />
          <div className="min-w-0 flex-1">
            <a href={fileUrl(f)} target="_blank" rel="noreferrer" className="block truncate text-sm font-semibold hover:text-violet-700">
              <Highlight text={f.name} query={query} />
            </a>
            {(showPath || showBucket) && <Location f={f} showBucket={showBucket} />}
          </div>
          <span className="hidden w-20 text-right text-xs tabular-nums text-slate-500 sm:block">{formatBytes(f.size)}</span>
          <span className="hidden w-40 text-right text-xs text-slate-500 md:block">{formatDate(f.updatedAt)}</span>
          <Actions f={f} onCopy={onCopy} onDelete={onDelete} />
        </li>
      ))}
    </ul>
  );
}

export function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (v: ViewMode) => void }) {
  const cls = (a: boolean) => `rounded-full p-1.5 transition ${a ? 'bg-violet-600 text-white' : 'text-violet-700 hover:bg-violet-100'}`;
  return (
    <div className="flex gap-0.5 rounded-full border border-violet-200 bg-white p-0.5">
      <button className={cls(view === 'list')} onClick={() => onChange('list')} title="Tampilan list"><IconList /></button>
      <button className={cls(view === 'grid')} onClick={() => onChange('grid')} title="Tampilan grid"><IconGrid /></button>
    </div>
  );
}
