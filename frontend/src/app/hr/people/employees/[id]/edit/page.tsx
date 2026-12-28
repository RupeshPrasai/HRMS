'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import EmployeeForm from '../../employee-form';

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const isSuperuser = useAuthStore((s) => !!s.user?.roles?.includes('Admin'));
  if (!isSuperuser) {
    return (
      <div className="p-6 text-sm text-gray-700">
        Only the superuser can edit employees.{' '}
        <Link href="/hr/people/employees" className="inline-block ml-2 px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
          ← Back to People
        </Link>
      </div>
    );
  }
  return <EmployeeForm editId={params.id} />;
}
