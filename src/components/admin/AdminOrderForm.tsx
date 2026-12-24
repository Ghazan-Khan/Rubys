'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MagnifyingGlassIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { PAYMENT_METHODS, PROVINCES, getPaymentFee, getShippingAmount } from '@/lib/constants';
import { formatPKR, isValidEmail, isValidPakistaniPhone } from '@/lib/format';
import type { AdminCustomer, AdminProduct, Order, PaymentMethod } from '@/types';

interface AdminOrderFormProps {
  products: AdminProduct[];
  customers: AdminCustomer[];
}

interface OrderLine {
  productId: string;
  quantity: number;
  variation: string;
}

interface CustomerFields {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  province: string;
  postalCode: string;
  notes: string;
}

const VARIATION_SUGGESTIONS = ['Small', 'Medium', 'Large', 'XL', 'Free size', 'Standard', 'Black', 'White', 'Red'];

export default function AdminOrderForm({ products, customers }: AdminOrderFormProps) {
  const router = useRouter();
  const firstCustomer = customers[0];

  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [customerId, setCustomerId] = useState(firstCustomer?.id || '');
  const [fields, setFields] = useState<CustomerFields>({
    firstName: firstCustomer?.firstName || '',
    lastName: firstCustomer?.lastName || '',
    email: firstCustomer?.email || '',
    phone: firstCustomer?.phone || '',
    addressLine1: '',
    addressLine2: '',
    city: 'Peshawar',
    province: 'Khyber Pakhtunkhwa',
    postalCode: '',
    notes: '',
  });
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [paymentStatus, setPaymentStatus] = useState<Order['paymentStatus']>('pending');
  const [couponCode, setCouponCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const productById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const availableProducts = useMemo(() => {
    const term = productQuery.trim().toLowerCase();
    return products
      .filter((product) => product.stockQuantity > 0)
      .filter((product) => {
        if (term) {
          return (
            product.name.toLowerCase().includes(term) ||
            product.sku.toLowerCase().includes(term) ||
            (product.categoryName || '').toLowerCase().includes(term)
          );
        }
        return true;
      })
      .slice(0, 60);
  }, [productQuery, products]);

  const subtotal = useMemo(
    () =>
      lines.reduce((sum, line) => {
        const product = productById.get(line.productId);
        if (!product) return sum;
        const price = product.salePrice && product.salePrice > 0 ? product.salePrice : product.price;
        return sum + price * line.quantity;
      }, 0),
    [lines, productById]
  );
  const shipping = getShippingAmount(fields.province, subtotal);
  const codFee = getPaymentFee(paymentMethod);
  const grandTotal = subtotal + shipping + codFee;

  function setField<K extends keyof CustomerFields>(key: K, value: CustomerFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function chooseCustomer(id: string) {
    setCustomerId(id);
    const customer = customers.find((item) => item.id === id);
    if (!customer) return;
    setFields((current) => ({
      ...current,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
    }));
  }

  function addLine(productId: string) {
    if (lines.some((line) => line.productId === productId)) return;
    setLines((current) => [...current, { productId, quantity: 1, variation: '' }]);
  }

  function updateLine(productId: string, patch: Partial<OrderLine>) {
    setLines((current) =>
      current.map((line) => (line.productId === productId ? { ...line, ...patch } : line))
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');

    if (!fields.firstName.trim() || !fields.lastName.trim()) {
      setError('Enter the customer name.');
      return;
    }
    if (!isValidEmail(fields.email)) {
      setError('Enter a valid customer email address.');
      return;
    }
    if (!isValidPakistaniPhone(fields.phone)) {
      setError('Enter a valid Pakistani mobile number.');
      return;
    }
    if (!fields.addressLine1.trim() || !fields.city.trim() || !PROVINCES.includes(fields.province)) {
      setError('Complete the shipping address and choose a valid province.');
      return;
    }
    if (lines.length === 0) {
      setError('Add at least one product to the order.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customerMode === 'existing' ? customerId : '',
          ...fields,
          items: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            variation: line.variation.trim() || null,
          })),
          paymentMethod,
          paymentStatus,
          couponCode: couponCode.trim(),
        }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        orderNumber?: string;
      };
      if (!response.ok || !data.success || !data.orderNumber) {
        throw new Error(data.message || 'Could not create the order.');
      }
      router.push(`/admin/orders/${data.orderNumber}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the order.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-charcoal-900">Customer</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCustomerMode('existing')}
              className={
                customerMode === 'existing' ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'
              }
            >
              Registered customer
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomerMode('new');
                setFields((current) => ({ ...current, firstName: '', lastName: '', email: '', phone: '' }));
              }}
              className={
                customerMode === 'new' ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'
              }
            >
              New / guest customer
            </button>
          </div>

          {customerMode === 'existing' && (
            <label className="mt-4 block">
              <span className="label-field">Choose customer</span>
              <select className="input-field mt-1" value={customerId} onChange={(e) => chooseCustomer(e.target.value)}>
                {customers.length === 0 && <option value="">No registered customers</option>}
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.firstName} {customer.lastName} — {customer.email}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label-field">First name</span>
              <input className="input-field mt-1" value={fields.firstName} onChange={(e) => setField('firstName', e.target.value)} required />
            </label>
            <label className="block">
              <span className="label-field">Last name</span>
              <input className="input-field mt-1" value={fields.lastName} onChange={(e) => setField('lastName', e.target.value)} required />
            </label>
            <label className="block">
              <span className="label-field">Email</span>
              <input type="email" className="input-field mt-1" value={fields.email} onChange={(e) => setField('email', e.target.value)} required />
            </label>
            <label className="block">
              <span className="label-field">Mobile number</span>
              <input className="input-field mt-1" value={fields.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="03001234567" required />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-charcoal-900">Shipping address</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="label-field">Address line 1</span>
              <input className="input-field mt-1" value={fields.addressLine1} onChange={(e) => setField('addressLine1', e.target.value)} required />
            </label>
            <label className="block sm:col-span-2">
              <span className="label-field">Address line 2 (optional)</span>
              <input className="input-field mt-1" value={fields.addressLine2} onChange={(e) => setField('addressLine2', e.target.value)} />
            </label>
            <label className="block">
              <span className="label-field">City</span>
              <input className="input-field mt-1" value={fields.city} onChange={(e) => setField('city', e.target.value)} required />
            </label>
            <label className="block">
              <span className="label-field">Province</span>
              <select className="input-field mt-1" value={fields.province} onChange={(e) => setField('province', e.target.value)}>
                {PROVINCES.map((province) => (
                  <option key={province} value={province}>{province}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label-field">Postal code (optional)</span>
              <input className="input-field mt-1" value={fields.postalCode} onChange={(e) => setField('postalCode', e.target.value)} />
            </label>
            <label className="block">
              <span className="label-field">Customer notes (optional)</span>
              <input className="input-field mt-1" value={fields.notes} onChange={(e) => setField('notes', e.target.value)} maxLength={500} />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-charcoal-900">Products</h2>
          <p className="mt-1 text-[11px] text-charcoal-500">
            Search and add products. A variation can be recorded for each line and will appear on the order, email and packing details.
          </p>
          <datalist id="admin-variation-options">
            {VARIATION_SUGGESTIONS.map((option) => <option key={option} value={option} />)}
          </datalist>
          <div className="relative mt-3">
            <label htmlFor="admin-order-product-search" className="sr-only">Find a product</label>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
            <input
              id="admin-order-product-search"
              className="input-field pl-9"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="Search by name, SKU or category"
            />
          </div>

          <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {availableProducts.map((product) => {
              const added = lines.some((line) => line.productId === product.id);
              return (
                <button
                  type="button"
                  key={product.id}
                  onClick={() => addLine(product.id)}
                  disabled={added}
                  className="flex w-full items-center gap-2 rounded-lg border border-transparent p-2 text-left transition hover:border-ruby-100 hover:bg-ruby-50 disabled:cursor-default disabled:opacity-50"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded bg-gray-50 text-base">{product.emoji || '📦'}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-charcoal-800">{product.name}</span>
                    <span className="block text-[10px] text-charcoal-400">
                      {product.sku} · {formatPKR(product.salePrice || product.price)} · {product.stockQuantity} in stock
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-ruby-600">{added ? 'Added' : '+ Add'}</span>
                </button>
              );
            })}
            {availableProducts.length === 0 && <p className="text-xs text-charcoal-500">No in-stock products match this search.</p>}
          </div>

          <div className="mt-4 space-y-2 border-t border-gray-100 pt-4">
            {lines.length === 0 && <p className="text-xs text-charcoal-500">No products added yet.</p>}
            {lines.map((line) => {
              const product = productById.get(line.productId);
              if (!product) return null;
              return (
                <div key={line.productId} className="rounded-lg border border-gray-100 p-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-lg">{product.emoji || '📦'}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-charcoal-900">{product.name}</p>
                      <p className="text-[10px] text-charcoal-400">{product.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLines((current) => current.filter((item) => item.productId !== line.productId))}
                      className="rounded p-1 text-charcoal-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remove ${product.name}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-[90px_1fr]">
                    <label className="block">
                      <span className="label-field">Qty</span>
                      <input
                        type="number"
                        min={1}
                        max={product.stockQuantity}
                        className="input-field mt-1"
                        value={line.quantity}
                        onChange={(e) =>
                          updateLine(line.productId, {
                            quantity: Math.min(product.stockQuantity, Math.max(1, Number(e.target.value) || 1)),
                          })
                        }
                      />
                    </label>
                    <label className="block">
                      <span className="label-field">Variation (optional)</span>
                      <input
                        className="input-field mt-1"
                        list="admin-variation-options"
                        value={line.variation}
                        onChange={(e) => updateLine(line.productId, { variation: e.target.value })}
                        placeholder="e.g. Medium, Red, Free size"
                        maxLength={120}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-charcoal-900">Payment</h2>
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="label-field">Payment method</span>
              <select className="input-field mt-1" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>{method.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label-field">Payment status</span>
              <select className="input-field mt-1" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as Order['paymentStatus'])}>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </label>
            <label className="block">
              <span className="label-field">Coupon code (optional)</span>
              <input className="input-field mt-1" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Validated by the server" />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-charcoal-900">Review</h2>
          <p className="mt-1 text-[11px] text-charcoal-500">Final pricing is recalculated on the server before the order is saved.</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-charcoal-500">Subtotal</dt>
              <dd className="font-medium text-charcoal-900">{formatPKR(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-charcoal-500">Delivery</dt>
              <dd className="font-medium text-charcoal-900">{formatPKR(shipping)}</dd>
            </div>
            {codFee > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-charcoal-500">Cash on Delivery Fee</dt>
                <dd className="font-medium text-charcoal-900">{formatPKR(codFee)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 border-t border-gray-100 pt-2">
              <dt className="font-bold text-charcoal-900">Estimated total</dt>
              <dd className="text-base font-extrabold text-charcoal-900">{formatPKR(grandTotal)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[10px] leading-4 text-charcoal-400">
            Coupon discounts are applied server-side when the code is valid; the saved order total is authoritative.
          </p>
        </section>

        {error && <p className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}

        <div className="space-y-2">
          <button type="submit" disabled={busy} className="btn-primary w-full py-3 disabled:opacity-60">
            <PlusIcon className="mr-1 inline h-4 w-4" />
            {busy ? 'Creating order…' : 'Create order'}
          </button>
          <Link href="/admin/orders" className="block text-center text-xs font-semibold text-charcoal-500 hover:text-ruby-600">
            Cancel and return to orders
          </Link>
        </div>
      </div>
    </form>
  );
}
