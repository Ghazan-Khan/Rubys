import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import ResetPasswordForm from '@/components/account/ResetPasswordForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Choose a New Password',
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ token?: string | string[] }>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (user) redirect('/account');

  const params = await searchParams;
  const token = (Array.isArray(params.token) ? params.token[0] : params.token) || '';

  return (
    <>
      <PageHero
        eyebrow="Account security"
        title="Choose a new password"
        description="Use at least 8 characters. After the update, all previous sign-ins are closed."
      />
      <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'My account', href: '/account/login' }, { label: 'Reset password' }]} />
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          {token ? (
            <ResetPasswordForm token={token} />
          ) : (
            <div className="text-center">
              <p className="text-sm font-semibold text-ink">This reset link is incomplete.</p>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                Open the full link from your email, or request a new one.
              </p>
              <Link href="/account/forgot-password" className="btn-primary mt-4 w-full py-3">
                Request a new link
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
