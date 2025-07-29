import { useRoute } from 'wouter';
import WalletTemplateForm from '@/components/WalletTemplateForm';

export default function EditWalletTemplate() {
  const [match, params] = useRoute('/admin/wallet/:id/edit');
  const templateId = params?.id;

  if (!templateId) {
    return <div>Template not found</div>;
  }

  return <WalletTemplateForm mode="edit" templateId={templateId} />;
}