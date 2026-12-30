'use client';

import { useSearchParams } from 'next/navigation';
import TimeAttendanceSubSidebar from '@/components/TimeAttendanceSubSidebar';

export default function TimeAttendanceSettingsLayout({ children }: { children: React.ReactNode }) {
  const embedded = useSearchParams().get('embedded') === 'true';
  // Inside Administration > Setup the frame already has the category list, so no second menu.
  if (embedded) return <div className="p-4">{children}</div>;
  return (
    <div className="flex gap-6 items-start">
      <TimeAttendanceSubSidebar />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
