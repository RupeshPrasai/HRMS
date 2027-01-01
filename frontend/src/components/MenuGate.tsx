'use client';

import { usePathname } from 'next/navigation';
import { isEditable, menuOf } from '@/lib/menuAccess';
import { useAuthStore } from '@/stores/authStore';

export function NoAccess() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8 text-center">
      <div>
        <div className="mb-3 text-4xl" aria-hidden>🔒</div>
        <h2 className="text-xl font-bold text-gray-900">You don&apos;t have access to this page</h2>
        <p className="mt-2 text-gray-600">Your access level does not include it. Ask an administrator if you need it.</p>
      </div>
    </div>
  );
}

/** Keeps a page closed when the access level hides its menu. The API enforces the same rule. */
export default function MenuGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const href = menuOf(pathname);
  // Everyone can open their own record, with or without the Employees menu.
  // The edit page checks for itself which fields their access level lets them change.
  const record = user?.employee_id && `/hr/people/employees/${user.employee_id}`;
  const own = !!record && (pathname === record || pathname === `${record}/edit`);
  if (!user?.menus || !href || own) return <>{children}</>;

  const access = user.menus[href];
  const changes = pathname !== href && /\/(new|edit)(\/|$)/.test(pathname.slice(href.length));
  if (!access || (changes && isEditable(href) && access !== 'edit')) return <NoAccess />;
  return (
    <>
      {access === 'view' && isEditable(href) && (
        <p className="mx-4 mt-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-700">👁 View only. Your access level does not let you save changes here.</p>
      )}
      {children}
    </>
  );
}
