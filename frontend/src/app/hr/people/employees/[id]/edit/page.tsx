'use client';

import { useParams } from 'next/navigation';
import EmployeeForm from '../../employee-form';

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  return <EmployeeForm editId={params.id} />;
}
