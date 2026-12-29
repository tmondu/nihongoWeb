import LegalLayout from '@/shared/ui-composite/layout/LegalLayout';
import PostWrapper from '@/shared/ui-composite/layout/PostWrapper';
import termsOfService from '@/shared/utils/legal/termsOfService';
import { ScrollText } from 'lucide-react';

const TermsOfService = () => {
  return (
    <LegalLayout
      icon={<ScrollText className='size-6' />}
      title='Điều khoản sử dụng'
      lastUpdated='29/12/2026'
    >
      <PostWrapper textContent={termsOfService} />
    </LegalLayout>
  );
};

export default TermsOfService;
