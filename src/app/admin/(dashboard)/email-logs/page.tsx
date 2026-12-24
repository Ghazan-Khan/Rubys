import type { Metadata } from 'next';
import { isEmailConfigured, listEmailLogs } from '@/lib/email';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Email Notifications' };

export default function AdminEmailLogsPage() {
  const logs = listEmailLogs(200);
  const configured = isEmailConfigured();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ruby-600">Notifications</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Email Notifications</h1>
        <p className="mt-1 text-sm text-charcoal-500">
          Every order confirmation, status update and customer message is logged here, including failed attempts.
        </p>
      </div>

      <div
        className={
          configured
            ? 'rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-xs text-emerald-800'
            : 'rounded-2xl border border-amber-100 bg-amber-50 p-4 text-xs text-amber-800'
        }
      >
        <strong className="font-bold">
          {configured ? 'SMTP is configured.' : 'SMTP is not configured.'}
        </strong>{' '}
        {configured
          ? 'Emails are being delivered through the configured SMTP server.'
          : 'Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and FROM_EMAIL in the server environment. Orders still complete; delivery failures are logged.'}
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {logs.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-4xl">📧</p>
            <h2 className="mt-3 text-sm font-bold text-charcoal-900">No emails logged yet</h2>
            <p className="mt-1 text-xs text-charcoal-500">Order and status emails will appear here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-[10px] uppercase tracking-wider text-charcoal-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Created</th>
                  <th className="px-3 py-3 font-semibold">Template</th>
                  <th className="px-3 py-3 font-semibold">Recipient</th>
                  <th className="px-3 py-3 font-semibold">Subject</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Attempts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-3 text-[11px] text-charcoal-500">{formatDateTime(log.createdAt)}</td>
                    <td className="px-3 py-3 text-xs text-charcoal-600">{log.template || '—'}</td>
                    <td className="px-3 py-3 text-xs text-charcoal-700">{log.toEmail || '—'}</td>
                    <td className="px-3 py-3 text-xs text-charcoal-700">
                      <span className="line-clamp-1">{log.subject}</span>
                      {log.error && <span className="block text-[10px] text-rose-600">{log.error}</span>}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={
                          log.status === 'sent'
                            ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700'
                            : log.status === 'failed'
                              ? 'rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700'
                              : 'rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-charcoal-600">{log.attempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
