'use client';

import { useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';

export interface Doc {
  id: string;
  document_type: string;
  file_name: string;
  file_size: number;
  created_at: string;
}

const FOLDERS = ['Employee Uploads', 'Resumes and Applications', 'Signed Documents', 'Tasklist Attachments', 'Workflow Attachments'];
const LOCKED = ['Resumes and Applications', 'Tasklist Attachments', 'Workflow Attachments'];

/** Files uploaded from the employee form carry the document's name, not a folder. */
function folderOf(doc: Doc, folders: string[]) {
  if (folders.includes(doc.document_type)) return doc.document_type;
  if (/signed|contract|appointment/i.test(doc.document_type)) return 'Signed Documents';
  if (/resume|academic|experience/i.test(doc.document_type)) return 'Resumes and Applications';
  return 'Employee Uploads';
}

const ICONS = {
  folder: 'M3 6a1 1 0 011-1h5l2 2h9a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1z',
  person: 'M12 13.500a2 2 0 100-4 2 2 0 000 4zM8.500 17c.5-1.800 1.8-2.500 3.500-2.500s3 .7 3.500 2.500',
  signature: 'M3 18h18M5 15c4-2 8-9 6-10s-3 8 0 9 3-3 4-2 0 3 4 2',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  newFolder: 'M3 6a1 1 0 011-1h5l2 2h9a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1zM12 10v6M9 13h6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
  file: 'M6 3h9l4 4v14H6zM15 3v4h4',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
};

function Icon({ name, className = 'w-5 h-5' }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const round = 'inline-flex items-center gap-2 h-10 px-4 rounded-full border bg-white text-sm font-semibold disabled:opacity-40';

interface Props {
  employeeId: string;
  docs: Doc[];
  /** Folders created by hand, besides the standard ones. */
  extraFolders: string[];
  canEdit: boolean;
  onNewFolder: (name: string) => Promise<void>;
  /** Reloads the employee after an upload. */
  onUploaded: () => Promise<void>;
}

export default function Documents({ employeeId, docs, extraFolders, canEdit, onNewFolder, onUploaded }: Props) {
  const [folder, setFolder] = useState(''); // '' = the folder list
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const folders = [...FOLDERS, ...extraFolders.filter((f) => !FOLDERS.includes(f))];
  const q = search.trim().toLowerCase();
  // A search looks through every file; otherwise only the open folder's files are listed.
  const files = docs.filter((d) => (q ? d.file_name.toLowerCase().includes(q) : folderOf(d, folders) === folder));
  const listing = !!folder || !!q;
  const downloadable = listing ? files : docs;

  const run = async (label: string, work: () => Promise<void>, failed: string) => {
    setBusy(label);
    setError('');
    try {
      await work();
    } catch (e) {
      setError(getErrorMessage(e, failed));
    } finally {
      setBusy('');
    }
  };

  const upload = (list: FileList | null) => {
    const chosen = Array.from(list || []);
    if (!chosen.length || busy) return;
    const bad = chosen.find((f) => !['application/pdf', 'image/jpeg', 'image/png'].includes(f.type) || f.size > 5 * 1024 * 1024);
    if (bad) return setError(`${bad.name}: only PDF, JPG or PNG files up to 5 MB can be uploaded`);
    run(
      'upload',
      async () => {
        try {
          for (const file of chosen) await apiClient.uploadEmployeeDocument(employeeId, folder || 'Employee Uploads', file);
        } finally {
          await onUploaded();
        }
      },
      'Upload failed'
    );
  };

  const download = (list: Doc[]) =>
    run(
      'download',
      async () => {
        for (const d of list) {
          const { data } = await apiClient.downloadEmployeeDocument(employeeId, d.id);
          const url = URL.createObjectURL(data);
          const a = document.createElement('a');
          a.href = url;
          a.download = d.file_name;
          a.click();
          URL.revokeObjectURL(url);
        }
      },
      'Download failed'
    );

  const addFolder = (event: React.FormEvent) => {
    event.preventDefault();
    const name = (newName || '').trim();
    if (!name) return;
    if (folders.some((f) => f.toLowerCase() === name.toLowerCase())) return setError('A folder with this name already exists');
    run(
      'folder',
      async () => {
        await onNewFolder(name);
        setNewName(null);
      },
      'Could not create the folder'
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-gray-200">
        {canEdit && (
          <>
            <label className={`${round} border-indigo-600 text-indigo-700 cursor-pointer hover:bg-indigo-50`}>
              <Icon name="upload" />
              {busy === 'upload' ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                multiple
                accept="application/pdf,image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  upload(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <button type="button" onClick={() => setNewName('')} title="New folder" aria-label="New folder" className={`${round} border-gray-300 text-gray-700 hover:bg-gray-50`}>
              <Icon name="newFolder" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
          title={view === 'grid' ? 'Show as list' : 'Show as grid'}
          aria-label={view === 'grid' ? 'Show as list' : 'Show as grid'}
          className={`${round} border-gray-300 text-gray-700 hover:bg-gray-50`}
        >
          <Icon name={view} />
        </button>
        <div className="relative ml-auto w-full sm:w-64">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <Icon name="search" className="w-4 h-4" />
          </span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents..." className="w-full h-10 pl-9 pr-4 rounded-full border border-gray-300 bg-white text-sm" />
        </div>
        <button
          type="button"
          onClick={() => download(downloadable)}
          disabled={!downloadable.length || !!busy}
          title={listing ? 'Download the files listed' : 'Download all files'}
          aria-label={listing ? 'Download the files listed' : 'Download all files'}
          className={`${round} border-gray-300 text-gray-700 hover:bg-gray-50`}
        >
          <Icon name="download" />
        </button>
      </div>

      {newName !== null && (
        <form onSubmit={addFolder} className="flex flex-wrap items-center gap-3 mt-4">
          <input autoFocus value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} placeholder="Folder name" className="h-10 px-4 rounded-full border border-gray-300 text-sm" />
          <button type="submit" disabled={!!busy} className={`${round} border-indigo-600 text-indigo-700`}>
            Create
          </button>
          <button type="button" onClick={() => setNewName(null)} className="text-sm font-semibold text-gray-600 hover:underline">
            Cancel
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        {folder && !q && (
          <p className="mb-4 text-sm">
            <button type="button" onClick={() => setFolder('')} className="font-semibold text-indigo-700 hover:underline">
              Documents
            </button>
            <span className="text-gray-500"> / {folder}</span>
          </p>
        )}

        {!listing ? (
          <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4' : 'space-y-2'}>
            {folders.map((name) => {
              const count = docs.filter((d) => folderOf(d, folders) === name).length;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setFolder(name)}
                  className={`relative text-left rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-400 ${view === 'grid' ? 'px-5 pt-9 pb-8' : 'w-full flex items-center gap-4 px-5 py-3'}`}
                >
                  {LOCKED.includes(name) && (
                    <span className="absolute left-3 top-3 text-gray-500" title="System folder">
                      <Icon name="lock" className="w-4 h-4" />
                    </span>
                  )}
                  <span className="relative w-16 h-16 rounded-xl bg-gray-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Icon name={name === 'Signed Documents' ? 'signature' : 'folder'} className="w-9 h-9" />
                    {name === 'Employee Uploads' && <Icon name="person" className="w-7 h-7 absolute" />}
                  </span>
                  <span className={view === 'grid' ? 'block mt-3' : 'block'}>
                    <span className="block text-sm font-semibold text-indigo-800">{name}</span>
                    <span className="block text-xs text-gray-600">
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : files.length ? (
          <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' : 'divide-y divide-gray-200'}>
            {files.map((d) => (
              <div key={d.id} className={`flex items-center gap-3 ${view === 'grid' ? 'rounded-2xl border border-gray-200 p-4' : 'py-3'}`}>
                <Icon name="file" className="w-8 h-8 text-indigo-700" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-gray-900 break-words">{d.file_name}</span>
                  <span className="block text-xs text-gray-500">
                    {Math.max(1, Math.round(d.file_size / 1024))} KB · {new Date(d.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </span>
                <button type="button" onClick={() => download([d])} disabled={!!busy} title="Download" aria-label={`Download ${d.file_name}`} className="p-2 text-gray-600 hover:text-indigo-700">
                  <Icon name="download" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-gray-500">{q ? 'No files match your search.' : 'This folder is empty.'}</p>
        )}

        {canEdit && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              upload(e.dataTransfer.files);
            }}
            className={`mt-24 flex items-center gap-3 px-6 py-4 rounded-xl border text-sm text-gray-800 ${dragging ? 'border-indigo-600 border-dashed bg-indigo-50' : 'border-gray-400 bg-gray-50'}`}
          >
            <Icon name="upload" />
            Drag and drop files to upload{folder ? ` to ${folder}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}
