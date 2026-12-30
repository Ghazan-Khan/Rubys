import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import LoginForm from '@/components/account/LoginForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Sign In',
  description: "Sign in to your Ruby's.pk account to view orders, saved addresses and your wishlist.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (user) redirect('/account');

  const params = await searchParams;
  const redirectParam = Array.isArray(params.redirect) ? params.redirect[0] : params.redirect;
  const redirectTo = redirectParam && redirectParam.startsWith('/') ? redirectParam : '/account';
  const justReset = params.reset === '1';

  return (
    <>
      <PageHero
        eyebrow="Welcome back"
        title="Sign in to your account"
        description="View your orders, manage delivery addresses and check out faster."
      />
      <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'My account', href: '/account' }, { label: 'Sign in' }]} />
        {justReset && (
          <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800" role="status">
            Your password is updated. Sign in with your new password.
          </p>
        )}
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          <LoginForm redirectTo={redirectTo} />
        </div>
        <p className="mt-4 text-center text-[11px] leading-5 text-muted">
          For your security, never share your password with anyone. Ruby&apos;s.pk will not ask for it on WhatsApp
          or by phone.
        </p>
      </div>
    </>
  );
}
