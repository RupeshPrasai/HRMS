'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { NoAccess } from '@/components/MenuGate';
import { useMenuIcons } from '@/lib/menuIcons';
import { setupCategories } from '@/lib/setupMenu';
import { useAuthStore } from '@/stores/authStore';

function Section() {
  const section = useSearchParams().get('section');
  const menuIcon = useMenuIcons();
  const categories = setupCategories(useAuthStore((state) => state.user));
  const category = categories.find((c) => c.id === section) ?? categories[0];
  if (!category) return <NoAccess />;

  return (
    <div className="p-8 text-center flex items-center justify-center min-h-[50vh]">
      <div>
        <div className="text-5xl mb-4 empty:hidden">{menuIcon(category.title)}</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{category.title}</h2>
        <p className="text-gray-600">{category.description}</p>
        <p className="text-gray-500 mt-6">Select an item from the menu to view</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense>
      <Section />
    </Suspense>
  );
}
