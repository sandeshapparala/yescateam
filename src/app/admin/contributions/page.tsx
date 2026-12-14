// Admin: YC27 contributions from /contribute
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/admin/ProtectedRoute';

interface Row {
  order_id: string;
  name: string;
  phone_number: string;
  place: string;
  note: string;
  amount: number;
  status: string;
  transaction_id: string | null;
  paid_at: string | null;
  created_at: string;
}
interface Data {
  rows: Row[];
  total: number;
  count: number;
}

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
const STATUS: Record<string, [string, string]> = {
  completed: ['Paid', 'bg-green-100 text-green-800'],
  pending: ['Pending', 'bg-yellow-100 text-yellow-800'],
  initiating: ['Pending', 'bg-yellow-100 text-yellow-800'],
  unknown: ['Checking', 'bg-yellow-100 text-yellow-800'],
  failed: ['Failed', 'bg-gray-100 text-gray-600'],
  review_required: ['Needs review', 'bg-red-100 text-red-800'],
};

function Contributions() {
  const { user } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [paidOnly, setPaidOnly] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const call = useCallback(
    async (init?: RequestInit) => {
      if (!user) return;
      setError('');
      try {
        const response = await fetch('/api/admin/contributions', {
          ...init,
          headers: {
            Authorization: `Bearer ${await user.getIdToken()}`,
            'Content-Type': 'application/json',
          },
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'Could not load.');
        setData(body);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load.');
      }
    },
    [user],
  );

  useEffect(() => {
    call();
  }, [call]);

  const recheck = async (orderId: string) => {
    setBusy(orderId);
    await call({ method: 'POST', body: JSON.stringify({ order_id: orderId }) });
    setBusy(null);
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.rows || []).filter(
      (row) =>
        (!paidOnly || row.status === 'completed') &&
        (!q ||
          [row.name, row.phone_number, row.place, row.transaction_id || '']
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  }, [data, search, paidOnly]);

  const exportCsv = () => {
    const cells = (values: (string | number | null)[]) =>
      values.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',');
    const csv = [
      cells(['Date', 'Name', 'Phone', 'Place', 'Amount', 'Status', 'Transaction ID', 'Note', 'Order ID']),
      ...rows.map((r) =>
        cells([r.paid_at || r.created_at, r.name, r.phone_number, r.place, r.amount, r.status, r.transaction_id, r.note, r.order_id]),
      ),
    ].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `yc27-contributions-${new Date().toISOString().slice(0, 10)}.csv`,
    });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Contributions</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            YC27 gifts from yescateam.com/contribute
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => call()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium hover:bg-gray-50"
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={!rows.length}
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-black disabled:opacity-50"
          >
            <Download size={16} /> CSV
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ['Collected', data ? inr(data.total) : '…'],
          ['Contributions', data ? String(data.count) : '…'],
          ['Average', data && data.count ? inr(Math.round(data.total / data.count)) : '—'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white p-5 shadow dark:bg-gray-800">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, place or transaction"
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input type="checkbox" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} />
          Paid only
        </label>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <div className="overflow-x-auto rounded-lg bg-white shadow dark:bg-gray-800">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Place</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {rows.map((row) => {
              const [label, tint] = STATUS[row.status] || [row.status, 'bg-gray-100'];
              const open = ['pending', 'initiating', 'unknown'].includes(row.status);
              return (
                <tr key={row.order_id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{when(row.paid_at || row.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{row.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <a href={`tel:+91${row.phone_number}`} className="hover:underline">{row.phone_number}</a>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{row.place || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{inr(row.amount)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tint}`}>{label}</span>
                    {open && (
                      <button
                        onClick={() => recheck(row.order_id)}
                        disabled={busy === row.order_id}
                        className="ml-2 text-xs text-blue-700 hover:underline disabled:opacity-50"
                      >
                        {busy === row.order_id ? 'Checking…' : 'Re-check'}
                      </button>
                    )}
                    {row.transaction_id && (
                      <p className="mt-1 font-mono text-[11px] text-gray-400">{row.transaction_id}</p>
                    )}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-gray-600">{row.note || ''}</td>
                </tr>
              );
            })}
            {data && !rows.length && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                  No contributions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ContributionsPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <Contributions />
    </ProtectedRoute>
  );
}
