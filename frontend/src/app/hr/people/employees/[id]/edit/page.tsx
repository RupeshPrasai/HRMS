'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PageLoader } from '@/components/PageLoader';

/** Editing happens on the record itself; this keeps older links working. */
export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => router.replace(`/hr/people/employees/${id}?edit=1`), [id, router]);
  return <PageLoader />;
}
