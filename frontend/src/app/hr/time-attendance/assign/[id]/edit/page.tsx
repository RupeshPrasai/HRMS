import AssignmentForm from '../../assignment-form';

export default function EditShiftAssignmentPage({ params }: { params: { id: string } }) {
  return <AssignmentForm assignmentId={params.id} />;
}
