import type { Metadata } from 'next';
import AdminOrderForm from '@/components/admin/AdminOrderForm';
import { listAdminCustomers, listAdminProducts } from '@/lib/admin';

export const metadata: Metadata = { title: 'Create Order' };

export default function AdminCreateOrderPage() {
  const products = listAdminProducts({ status: 'active', sort: 'name', pageSize: 100 }).products;
  const customers = listAdminCustomers({ pageSize: 100 }).customers;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Operations</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Create Order</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Place an order on behalf of a customer. Stock, totals, coupon validation and confirmation emails follow the same server rules as checkout.
        </p>
      </div>
      <AdminOrderForm products={products} customers={customers} />
    </div>
  );
}
