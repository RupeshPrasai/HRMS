import TemplateForm from '../../template-form';

export default function EditShiftTemplatePage({ params }: { params: { id: string } }) {
  return <TemplateForm templateId={params.id} />;
}
