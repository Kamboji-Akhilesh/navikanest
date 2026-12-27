import { ResetForm } from '@/components/PasswordForms';

export const metadata = { robots: { index: false } };

export default async function Page({ searchParams }) {
  return <main className="account"><ResetForm token={String((await searchParams).token || '')} /></main>;
}
