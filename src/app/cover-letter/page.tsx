import { redirect } from 'next/navigation';

export default function CoverLetterPage() {
  redirect('/dashboard?tab=cover-letters');
}
