'use client';

import { createContext, Suspense, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import MenuGate from '@/components/MenuGate';
import { PageLoader } from '@/components/PageLoader';
import { TopBar } from '@/components/TopBar';
import { useMenuIcons } from '@/lib/menuIcons';
import { activeLink, SetupCategory, setupCategories } from '@/lib/setupMenu';
import { useAuthStore } from '@/stores/authStore';

const FullWidthContext = createContext<(open: boolean) => void>(() => {});

/** Hides the Setup menus while the calling component is on screen, to give it the whole width. */
export function useSetupFullWidth() {
  const setFullWidth = useContext(FullWidthContext);
  useEffect(() => {
    setFullWidth(true);
    return () => setFullWidth(false);
  }, [setFullWidth]);
}

const item = (active: boolean) =>
  `block w-full text-left px-3 py-2 rounded font-medium text-sm transition ${
    active ? 'bg-indigo-100 header-text border-l-4 border-indigo-600 pl-2' : 'text-gray-700 hover:bg-gray-100'
  }`;

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const section = useSearchParams().get('section');
  const menuIcon = useMenuIcons();
  const user = useAuthStore((state) => state.user);
  const [fullWidth, setFullWidth] = useState(false);

  const categories = setupCategories(user);
  const active = activeLink(categories, pathname);
  // On /settings itself no page is open yet, so the address says which submenu to show.
  const selected = active?.category ?? categories.find((c) => c.id === section) ?? (categories[0] as SetupCategory | undefined);

  return (
    <div className="h-[calc(100vh-72px)] flex flex-col bg-gray-50 overflow-hidden">
      <div className="bg-white border-b border-gray-200 px-6 py-3 shrink-0">
        <h1 className="text-xl font-bold text-gray-900">Setup & Configuration</h1>
        <p className="text-sm text-gray-600">Configure your organization, people and HR processes.</p>
      </div>

      <div className="flex-1 min-h-0 flex">
        {/* Left column: categories */}
        <div className={`app-side-menu w-64 shrink-0 bg-white border border-gray-200 overflow-hidden flex-col ${fullWidth ? 'hidden' : 'flex'}`}>
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h3 className="font-semibold text-gray-900 text-sm">Configuration</h3>
          </div>
          <nav className="p-2 space-y-1 overflow-y-auto flex-1">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={category.flat ? category.links[0].href : `/settings?section=${category.id}`}
                className={item(selected?.id === category.id)}
              >
                <span className="mr-2 empty:hidden">{menuIcon(category.title)}</span>
                {category.title}
              </Link>
            ))}
          </nav>
        </div>

        {/* Middle column: the category's pages (flat categories have none) */}
        {selected && !selected.flat && (
          <div className={`app-side-menu w-80 shrink-0 bg-white border-t border-b border-r border-gray-200 overflow-hidden flex-col ${fullWidth ? 'hidden' : 'flex'}`}>
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-semibold text-gray-900 text-sm">{selected.title}</h3>
            </div>
            <nav className="p-2 space-y-1 overflow-y-auto flex-1">
              {selected.links.map((link) => (
                <Link key={link.href} href={link.href} className={item(active?.link.href === link.href)}>
                  <span aria-hidden className="mr-2 empty:hidden">{menuIcon(link.href)}</span>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        {/* Only this part changes between pages. The key starts each page scrolled to the top. */}
        <main key={pathname} className="flex-1 min-w-0 bg-white border-t border-b border-r border-gray-200 overflow-y-auto">
          <div className="p-4 min-h-full">
            <FullWidthContext.Provider value={setFullWidth}><MenuGate>{children}</MenuGate></FullWidthContext.Provider>
          </div>
        </main>
      </div>
    </div>
  );
}

/** The app frame plus the Setup menus, shared by every setup page. */
export default function SetupShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) router.push('/auth/login');
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated) return <PageLoader />;

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#111a3d]" style={{ fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif" }}>
      <DashboardSidebar />
      <div className="ml-[256px] min-h-screen flex flex-col">
        <TopBar />
        <Suspense fallback={<PageLoader />}>
          <Shell>{children}</Shell>
        </Suspense>
      </div>
    </div>
  );
}
