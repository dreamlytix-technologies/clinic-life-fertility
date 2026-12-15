import type { Metadata } from 'next';
import View from './view';

export const metadata: Metadata = {
  title: 'Your appointment',
  robots: { index: false, follow: false },
  alternates: { canonical: '/appointment/confirmation' },
};

export default function ConfirmationPage() {
  return <View />;
}
