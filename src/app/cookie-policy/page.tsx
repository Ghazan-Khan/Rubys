import type { Metadata } from 'next';
import PolicyPage from '@/components/ui/PolicyPage';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description:
    "How Ruby's.pk uses cookies and browser storage for sign-in, cart, wishlist and site analytics.",
  alternates: { canonical: '/cookie-policy' },
};

export default function CookiePolicyPage() {
  return (
    <PolicyPage
      eyebrow="Legal"
      title="Cookie policy"
      description="Cookies and browser storage help the store work. Here is what we use and how you can control it."
      lastUpdated="1 January 2027"
      sections={[
        {
          title: 'What are cookies?',
          paragraphs: [
            'Cookies are small text files stored by your browser. They can remember your sign-in, keep your cart available and help us understand how the site is used. We also use browser local storage, which works in a similar way but is managed by the website rather than sent with every request.',
          ],
        },
        {
          title: 'Essential cookies',
          list: [
            'Session cookie: keeps you signed in to your Ruby’s.pk account. It is HTTP-only and expires after 30 days or when you sign out.',
            'Order confirmation cookie: allows you to view your order confirmation immediately after checkout.',
          ],
        },
        {
          title: 'Cart and wishlist storage',
          paragraphs: [
            'Your cart and wishlist are saved in your browser’s local storage so they are still there when you return. This information stays on your device and is not used for advertising. Your analytics choice is also saved in local storage under rubys_analytics_consent_v1.',
          ],
        },
        {
          title: 'Analytics and performance',
          paragraphs: [
            'Optional analytics: if you select “Accept analytics” in the consent banner, Microsoft Clarity loads to record anonymised page views, clicks and heatmaps, and Google Analytics loads (when configured) to record page views and shopping events such as product views, cart actions and completed orders. Microsoft Clarity masks form fields and sensitive content. We use this in an aggregated form to understand which pages are useful and where the site can be improved. If you decline, no analytics scripts load and no analytics events are sent.',
          ],
        },
        {
          title: 'Managing cookies',
          paragraphs: [
            'You can clear or block cookies and local storage in your browser settings. Blocking essential cookies will prevent sign-in and checkout from working. Clearing local storage will empty your saved cart and wishlist on that device.',
          ],
        },
        {
          title: 'Third-party services',
          paragraphs: [
            'Some features, such as fonts, may be provided by third parties. If you accept analytics, Microsoft Clarity and Google Analytics may set their own cookies subject to Microsoft’s and Google’s privacy policies. We keep third-party scripts to a minimum and load analytics only after consent.',
          ],
        },
      ]}
      footerNote="Continuing to use Ruby's.pk without changing your browser settings means you consent to the essential cookies and storage described above."
    />
  );
}
