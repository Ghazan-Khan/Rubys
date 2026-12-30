import type { PaymentMethod } from '@/types';

export interface AvailablePaymentMethod {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: string;
  /** Details shown to the customer after checkout for manual payments. */
  details: string[];
}

/**
 * Payment methods that are actually configured on this server.
 *
 * Cash on Delivery is always available. Bank transfer, JazzCash and Easypaisa
 * are manual payments, so they appear only when their receiving details are
 * set in the environment. Nothing is shown to customers without real details.
 */
export function getAvailablePaymentMethods(): AvailablePaymentMethod[] {
  const methods: AvailablePaymentMethod[] = [
    {
      id: 'cod',
      label: 'Cash on Delivery',
      description: 'Pay in cash when your order arrives. Available across Pakistan.',
      icon: '💵',
      details: [],
    },
  ];

  const bankName = process.env.PAYMENT_BANK_NAME?.trim();
  const bankTitle = process.env.PAYMENT_BANK_ACCOUNT_TITLE?.trim();
  const bankAccount = process.env.PAYMENT_BANK_ACCOUNT_NUMBER?.trim();
  if (bankName && bankTitle && bankAccount) {
    methods.push({
      id: 'bank_transfer',
      label: 'Bank Transfer',
      description: 'Transfer to our account and share the receipt on WhatsApp. Your order ships after payment is confirmed.',
      icon: '🏦',
      details: [`Bank: ${bankName}`, `Account title: ${bankTitle}`, `Account number / IBAN: ${bankAccount}`],
    });
  }

  const jazzcash = process.env.PAYMENT_JAZZCASH_NUMBER?.trim();
  if (jazzcash) {
    methods.push({
      id: 'jazzcash',
      label: 'JazzCash',
      description: 'Send the amount to our JazzCash account and share the receipt on WhatsApp. Your order ships after payment is confirmed.',
      icon: '📲',
      details: [`JazzCash number: ${jazzcash}`],
    });
  }

  const easypaisa = process.env.PAYMENT_EASYPAISA_NUMBER?.trim();
  if (easypaisa) {
    methods.push({
      id: 'easypaisa',
      label: 'Easypaisa',
      description: 'Send the amount to our Easypaisa account and share the receipt on WhatsApp. Your order ships after payment is confirmed.',
      icon: '📱',
      details: [`Easypaisa number: ${easypaisa}`],
    });
  }

  return methods;
}

export function isPaymentMethodAvailable(method: string): boolean {
  return getAvailablePaymentMethods().some((item) => item.id === method);
}

export function getPaymentMethodDetails(method: PaymentMethod): AvailablePaymentMethod | undefined {
  return getAvailablePaymentMethods().find((item) => item.id === method);
}
