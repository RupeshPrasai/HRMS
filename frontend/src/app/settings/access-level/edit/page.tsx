'use client';

import { useSearchParams } from 'next/navigation';
import AccessLevelWizard from '@/components/AccessLevelWizard';

export default function EditAccessLevelPage() {
  const id = useSearchParams().get('id') ?? '';
  return <AccessLevelWizard key={id} levelId={id} />;
}
