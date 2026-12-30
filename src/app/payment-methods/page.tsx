import type { Metadata } from 'next';
import PolicyPage, { type PolicySection } from '@/components/ui/PolicyPage';
import { COD_FEE, SHIPPING_ZONES } from '@/lib/constants';
import { getAvailablePaymentMethods } from '@/lib/payments';
import { formatPKR } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Payment Methods',
  description:
    "Pay for your Ruby's.pk order with Cash on Delivery, plus bank transfer, JazzCash or Easypaisa when available at checkout.",
  alternates: { canonical: '/payment-methods' },
};

export default function PaymentMethodsPage() {
  // Only methods with real receiving details are shown, so this page always
  // matches the options a customer sees at checkout.
  const methods = getAvailablePaymentMethods();
  const bank = methods.find((method) => method.id === 'bank_transfer');
  const jazzcash = methods.find((method) => method.id === 'jazzcash');
  const easypaisa = methods.find((method) => method.id === 'easypaisa');

  const sections: PolicySection[] = [
    {
      title: 'Cash on Delivery (COD)',
      paragraphs: [
        'Pay in cash when your parcel arrives. COD is available nationwide, including Peshawar, Mardan, Abbottabad, Swat, Lahore, Karachi, Islamabad, Quetta and Gilgit. Please keep the exact amount ready where possible.',
        `A ${formatPKR(COD_FEE)} Cash on Delivery handling fee applies to COD orders. It is added at checkout and shown in your order summary before you place the order.`,
      ],
    },
  ];

  if (bank) {
    sections.push({
      title: 'Bank transfer',
      paragraphs: [
        'Place your order and choose bank transfer at checkout. Our team will share our account details by email or WhatsApp. Your order is confirmed and dispatched once the transfer is verified. Please include your order number in the transfer reference.',
      ],
      list: bank.details,
    });
  }

  if (jazzcash || easypaisa) {
    const labels = [jazzcash?.label, easypaisa?.label].filter(Boolean).join(' and ');
    sections.push({
      title: labels,
      paragraphs: [
        'Choose this option at checkout and our team will share the mobile account details. Send the exact order total and share the transaction screenshot with us. Orders are confirmed after payment is verified.',
      ],
      list: [...(jazzcash?.details ?? []), ...(easypaisa?.details ?? [])],
    });
  } else {
    sections.push({
      title: 'Digital payment options',
      paragraphs: [
        'Bank transfer, JazzCash and Easypaisa appear at checkout only when their receiving details are available. If you do not see an option at checkout, it is not available at that time. Cash on Delivery remains available across Pakistan.',
      ],
    });
  }

  sections.push(
    {
      title: 'What you pay',
      paragraphs: [
        'The price you see on the product page is the price you pay for the item. Shipping is calculated at checkout based on your province and order value. The Cash on Delivery fee, when it applies, is shown in your order summary before you confirm. There are no hidden fees.',
      ],
      list: SHIPPING_ZONES.map(
        (zone) =>
          `${zone.province}: ${formatPKR(zone.rate)} delivery, free over ${formatPKR(zone.freeShippingMin)}.`
      ),
    },
    {
      title: 'Payment security',
      paragraphs: [
        'We never ask for your card PIN, one-time password or full card details over the phone, WhatsApp or email. If someone contacts you claiming to be from Ruby’s.pk and asks for sensitive information, please stop and contact us using the details on our website.',
      ],
    }
  );

  return (
    <PolicyPage
      eyebrow="Help & information"
      title="Payment methods"
      description="Shop the way that suits you. Cash on Delivery is always available, and digital options appear at checkout when they are set up."
      lastUpdated="30 December 2026"
      sections={sections}
      footerNote={`Accepted methods shown at checkout: ${methods
        .map((method) => method.label)
        .join(', ')}. Delivery charges range from ${formatPKR(
        Math.min(...SHIPPING_ZONES.map((zone) => zone.rate))
      )} to ${formatPKR(
        Math.max(...SHIPPING_ZONES.map((zone) => zone.rate))
      )} depending on province.`}
    />
  );
}
