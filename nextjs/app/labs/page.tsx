import type { Metadata } from 'next';
import Terminal from './terminal';

export const metadata: Metadata = {
  title: 'Cliqover Labs | Website Diagnostics',
  description: 'Assess your website’s search visibility, accessibility, technical health and more with Cliqover Intelligence.',
  alternates: { canonical: '/labs' },
};

export default function LabsPage() {
  return <Terminal />;
}
