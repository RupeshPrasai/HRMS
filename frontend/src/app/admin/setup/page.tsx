import { redirect } from 'next/navigation';

// Setup moved to /settings, where each page has its own address. Kept for old bookmarks.
export default function AdminSetupPage() {
  redirect('/settings');
}
