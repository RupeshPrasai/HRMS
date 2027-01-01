'use client';

import { FormEvent, useEffect, useState } from 'react';
import { loadTraining, pickCourse } from '@/lib/training';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageLoader } from '@/components/PageLoader';
import { useAuthStore } from '@/stores/authStore';
import { COURSES, Course, INDUSTRIES, REGIONS, loadAddedCourses, loadDeletedSamples, saveAddedCourses, saveDeletedSamples, webUrl, youtubeId } from '@/lib/trainingLibrary';

const select = 'rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500';
const outline = 'rounded-full border border-gray-400 bg-white px-4 py-1.5 text-sm font-semibold text-gray-900 hover:bg-gray-50';

function FilterMenu({ label, groups, value, onChange, searchable = true }: { label: string; groups: Record<string, string[]>; value: string; onChange: (v: string) => void; searchable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    setSearch('');
  };
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <div className={`flex items-center rounded-full border bg-white text-sm ${value ? 'border-indigo-600' : 'border-gray-400'}`}>
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.currentTarget.focus();
            setOpen((o) => !o);
          }}
          className="flex items-center gap-3 px-4 py-1.5 text-gray-900"
        >
          <span className="max-w-[12rem] truncate">{value || label}</span>
          <span aria-hidden className="text-xs">▾</span>
        </button>
        {value && (
          <button type="button" aria-label={`Clear ${label}`} onClick={() => choose('')} className="pr-3 text-gray-500 hover:text-gray-900">
            ✕
          </button>
        )}
      </div>
      {open && (
        <div tabIndex={-1} className="absolute right-0 z-20 mt-1 w-72 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
          {searchable && (
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." aria-label={`Search ${label}`} className="w-full border-b border-gray-200 px-4 py-2 text-sm outline-none" />
          )}
          <div className="max-h-72 overflow-y-auto">
            {Object.entries(groups).map(([group, options]) => {
              const shown = options.filter((o) => o.toLowerCase().includes(q));
              if (!shown.length) return null;
              return (
                <div key={group}>
                  {group && <p className="px-4 pt-2 text-xs font-bold text-gray-700">{group}</p>}
                  {shown.map((o) => (
                    <button key={o} type="button" onClick={() => choose(o)} className={`block w-full px-4 py-2 text-left text-sm text-gray-900 hover:bg-gray-100 ${o === value ? 'bg-gray-100' : ''}`}>
                      {o}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const Thumbnail = ({ course }: { course: Course }) => {
  const video = youtubeId(course.url ?? '');
  return video ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`https://i.ytimg.com/vi/${video}/mqdefault.jpg`} alt="" className="h-16 w-32 shrink-0 rounded-lg object-cover" />
  ) : (
    <span aria-hidden className="flex h-16 w-32 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-3xl">
      {course.icon}
    </span>
  );
};

const input = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

function AddFromUrlDialog({ names, onClose, onAdd }: { names: string[]; onClose: () => void; onAdd: (course: Course) => void }) {
  const [form, setForm] = useState({ url: '', name: '', description: '', topic: '', minutes: '' });
  const set = (changes: Partial<typeof form>) => setForm((old) => ({ ...old, ...changes }));
  const url = webUrl(form.url);
  const name = form.name.trim();
  const taken = names.some((n) => n.toLowerCase() === name.toLowerCase());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!url || !name || taken) return;
    onAdd({ name, url, description: form.description.trim(), topic: form.topic.trim() || 'Other', minutes: Number(form.minutes) || 0, icon: '🔗', industries: [], regions: [], learn: [] });
  };

  const labelled = (label: string, control: React.ReactNode) => (
    <label className="block text-sm text-gray-900">
      <span className="mb-1 block">{label}</span>
      {control}
    </label>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label="Add from URL" className="max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
        <h2 className="text-xl font-bold header-text">Add from URL</h2>
        {labelled('YouTube or web link*', <input autoFocus required value={form.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." className={input} />)}
        {form.url && !url && <p className="text-xs text-red-700">Enter a full link starting with http:// or https://</p>}
        {labelled('Training Name*', <input required value={form.name} onChange={(e) => set({ name: e.target.value })} className={input} />)}
        {taken && <p className="text-xs text-red-700">A course with this name is already in the library.</p>}
        {labelled('Description', <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} className={input} />)}
        {labelled('Topic', <input value={form.topic} onChange={(e) => set({ topic: e.target.value })} className={input} />)}
        {labelled('Duration (minutes)', <input type="number" min={0} value={form.minutes} onChange={(e) => set({ minutes: e.target.value })} className={input} />)}
        <div className="flex items-center justify-end gap-4">
          <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          <button type="submit" disabled={!url || !name || taken} className={select}>
            Add
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TrainingLibraryPage() {
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [industry, setIndustry] = useState('');
  const [region, setRegion] = useState('');
  const [viewing, setViewing] = useState<Course | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [picked, setPicked] = useState('');
  const [own, setOwn] = useState<Course[]>([]);
  const [adding, setAdding] = useState(false);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    document.title = 'Select Training';
    setAdded(loadTraining().trainings.map((t) => t.name));
    setOwn(loadAddedCourses());
    setDeleted(loadDeletedSamples());
  }, []);

  const q = search.trim().toLowerCase();
  // A course with no industry or region of its own applies to every one of them.
  const courses = [...own, ...COURSES.filter((c) => !deleted.includes(c.name))];
  const shown = courses.filter(
    (c) =>
      (!q || `${c.name} ${c.description}`.toLowerCase().includes(q)) &&
      (!topic || c.topic === topic) &&
      (!industry || !c.industries.length || c.industries.includes(industry)) &&
      (!region || !c.regions.length || c.regions.includes(region)),
  );

  const choose = (course: Course) => {
    pickCourse(course.name, course.description, course.url);
    setPicked(course.name);
    setViewing(null);
    // Works when this tab was opened by the New Training page.
    window.close();
  };

  const keep = (next: Course[]) => {
    setOwn(next);
    saveAddedCourses(next);
  };

  const hide = (names: string[]) => {
    setDeleted(names);
    saveDeletedSamples(names);
  };

  const remove = (course: Course) => {
    if (course.url) keep(own.filter((x) => x.name !== course.name));
    else hide([...deleted, course.name]);
    setDeleting(null);
  };

  const selectButton = (course: Course) => (
    <button type="button" disabled={added.includes(course.name)} onClick={() => choose(course)} className={select}>
      {added.includes(course.name) ? 'Added' : 'Select Training'}
    </button>
  );

  if (!isHydrated) return <PageLoader />;
  if (!user?.roles?.includes('Admin')) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-white p-6 text-center">
        <h1 className="text-xl font-bold header-text">Admins only</h1>
        <p className="text-sm text-gray-700">You need the Admin role to view the training library.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
        <h1 className="text-xl font-bold header-text">Select Training</h1>
        <button type="button" aria-label="Close" onClick={() => window.close()} className="rounded-full border border-gray-400 bg-white px-3 py-0.5 text-sm text-gray-800 hover:bg-gray-100">
          ✕
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-3 px-6 py-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search training library" aria-label="Search training library" className="min-w-[16rem] flex-1 rounded-full border border-gray-400 px-4 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-600" />
        <span className="text-sm text-gray-700">Filter By</span>
        <FilterMenu label="Topic" groups={{ '': Array.from(new Set(courses.map((c) => c.topic))).sort() }} value={topic} onChange={setTopic} />
        <FilterMenu label="Industry" groups={{ '': INDUSTRIES }} value={industry} onChange={setIndustry} searchable={false} />
        <FilterMenu label="Region" groups={REGIONS} value={region} onChange={setRegion} />
        <button type="button" onClick={() => setAdding(true)} className={select}>
          ⊕ Add from URL
        </button>
      </div>

      <main className="px-6 pb-8">
        {picked && <p className="mb-3 rounded-lg bg-indigo-50 px-4 py-3 text-sm text-gray-900">&quot;{picked}&quot; is selected. Go back to the New Training tab to finish.</p>}
        <div className="border-b border-gray-200 py-3">
          <h2 className="font-bold header-text">Welcome to the Training Library Preview!</h2>
          <p className="text-sm text-gray-700">Add your own from a YouTube or web link. The other courses are samples with no content to play yet.</p>
        </div>
        {shown.map((c) => (
          <div key={c.name} className="flex flex-wrap items-center gap-4 border-b border-gray-200 py-3">
            <Thumbnail course={c} />
            <div className="min-w-[14rem] flex-1">
              <h3 className="font-semibold header-text">{c.name}</h3>
              <p className="line-clamp-3 max-w-xl text-sm text-gray-700">{c.description}</p>
            </div>
            {selectButton(c)}
            <button type="button" onClick={() => setViewing(c)} className={outline}>
              View Details
            </button>
            <button type="button" aria-label={`Delete ${c.name} from the library`} title="Delete" onClick={() => setDeleting(c)} className="text-gray-500 hover:text-red-700">
              🗑️
            </button>
          </div>
        ))}
        {!shown.length && <p className="py-8 text-center text-sm text-gray-500">No courses match your search.</p>}
        {deleted.length > 0 && (
          <button type="button" onClick={() => hide([])} className="mt-4 text-sm font-medium text-blue-700 hover:underline">
            Restore deleted sample courses ({deleted.length})
          </button>
        )}
      </main>

      <ConfirmDialog
        isOpen={!!deleting}
        options={{ title: 'Delete Course', message: `Delete "${deleting?.name}" from the library? Trainings already created from it are kept.`, confirmText: 'Delete', isDangerous: true }}
        onConfirm={() => deleting && remove(deleting)}
        onCancel={() => setDeleting(null)}
      />

      {adding && (
        <AddFromUrlDialog
          names={[...own, ...COURSES].map((x) => x.name)}
          onClose={() => setAdding(false)}
          onAdd={(course) => {
            keep([course, ...own]);
            setAdding(false);
            // Filters could hide what was just added.
            setSearch('');
            setTopic('');
          }}
        />
      )}

      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setViewing(null);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label={viewing.name} className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gray-50 px-6 py-3">
              <h2 className="text-xl font-bold header-text">{viewing.name}</h2>
              <button type="button" autoFocus aria-label="Close" onClick={() => setViewing(null)} className="rounded-full border border-gray-400 bg-white px-3 py-0.5 text-sm text-gray-800 hover:bg-gray-100">
                ✕
              </button>
            </div>
            <div className="space-y-4 overflow-y-auto px-6 py-4 text-sm text-gray-800">
              <p>{viewing.minutes > 0 && `🕒 ${viewing.minutes} Minutes · `}{viewing.topic}</p>
              {youtubeId(viewing.url ?? '') ? (
                <iframe src={`https://www.youtube-nocookie.com/embed/${youtubeId(viewing.url ?? '')}`} title={viewing.name} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="aspect-video w-full rounded-lg" />
              ) : (
                viewing.url && (
                  <a href={viewing.url} target="_blank" rel="noopener noreferrer" className="block break-all text-blue-700 hover:underline">
                    Open content ↗ {viewing.url}
                  </a>
                )
              )}
              <h3 className="text-lg font-bold header-text">Course Description</h3>
              <p>{viewing.description}</p>
              {!viewing.url && (
                <>
                  <h3 className="text-lg font-bold header-text">What You&apos;ll Learn</h3>
                  <ul className="grid list-[square] gap-x-6 gap-y-1 pl-5 sm:grid-cols-2">
                    {viewing.learn.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <h3 className="text-lg font-bold header-text">Languages Available</h3>
                  <p>No course content yet, so no languages are available.</p>
                </>
              )}
            </div>
            <div className="flex items-center justify-end gap-5 bg-gray-50 px-6 py-3">
              {selectButton(viewing)}
              <button type="button" onClick={() => setViewing(null)} className="text-sm font-medium text-blue-700 hover:underline">
                Back to list
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
