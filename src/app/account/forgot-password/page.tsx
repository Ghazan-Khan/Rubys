import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import PageHero from '@/components/ui/PageHero';
import ForgotPasswordForm from '@/components/account/ForgotPasswordForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: "Request a link to reset your Ruby's.pk account password.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const user = await getCurrentUser();
  if (user) redirect('/account');

  return (
    <>
      <PageHero
        eyebrow="Account help"
        title="Forgot your password?"
        description="Tell us the email linked to your account. We will send a secure link to choose a new password."
      />
      <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'My account', href: '/account/login' }, { label: 'Forgot password' }]} />
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          <ForgotPasswordForm />
        </div>
      </div>
    </>
  );
}
