// Admin Dashboard Page
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getCountFromServer, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import { Users, ClipboardList, CreditCard, Gift, BarChart3, HeartHandshake } from 'lucide-react';

const CAMP = 'YC27';

interface CampTotals {
  registrations: number;
  collected: number;
  faithbox: number;
  today: number;
  latest: { name: string; memberId: string; at: string }[];
}

export default function DashboardPage() {
  const { user, role } = useAuth();
  const [members, setMembers] = useState<number | null>(null);
  const [totals, setTotals] = useState<CampTotals | null>(null);

  useEffect(() => {
    getCountFromServer(collection(db, 'members'))
      .then((snap) => setMembers(snap.data().count))
      .catch((error) => console.error('Member count failed:', error));
  }, []);

  // Live: updates as people finish paying.
  useEffect(() => {
    const todayKey = new Date().toDateString();
    return onSnapshot(
      collection(db, 'camps', CAMP, 'registrations'),
      (snapshot) => {
        const rows = snapshot.docs.map((doc) => doc.data());
        const sorted = [...rows].sort((a, b) =>
          String(b.registration_date || '').localeCompare(String(a.registration_date || '')),
        );
        setTotals({
          registrations: rows.length,
          collected: rows.reduce((sum, r) => sum + (Number(r.payment_amount) || 0), 0),
          faithbox: rows.filter((r) => r.registration_type === 'faithbox').length,
          today: rows.filter(
            (r) => r.registration_date && new Date(r.registration_date).toDateString() === todayKey,
          ).length,
          latest: sorted.slice(0, 6).map((r) => ({
            name: String(r.full_name || '—'),
            memberId: String(r.member_id || ''),
            at: String(r.registration_date || ''),
          })),
        });
      },
      (error) => console.error(`${CAMP} registrations failed:`, error),
    );
  }, []);

  const show = (value: number | undefined | null, format = (n: number) => n.toLocaleString('en-IN')) =>
    value === undefined || value === null ? '…' : format(value);

  const stats = [
    { name: `${CAMP} registrations`, value: show(totals?.registrations), icon: ClipboardList, color: 'bg-green-500', note: totals ? `${totals.today} today` : '' },
    { name: 'Collected', value: show(totals?.collected, (n) => `₹${n.toLocaleString('en-IN')}`), icon: CreditCard, color: 'bg-yellow-500', note: 'Paid online' },
    { name: 'Faithbox', value: show(totals?.faithbox), icon: Gift, color: 'bg-purple-500', note: `of ${CAMP}` },
    { name: 'Total members', value: show(members), icon: Users, color: 'bg-blue-500', note: 'All years' },
  ];

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Welcome back, {role?.name || user?.email}!
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {stat.note}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                {stat.value}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {stat.name}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { href: '/admin/registrations', label: `View ${CAMP} registrations`, icon: ClipboardList, tint: 'text-green-600' },
            { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, tint: 'text-yellow-600' },
            { href: '/admin/contributions', label: 'Contributions', icon: HeartHandshake, tint: 'text-red-700' },
            { href: '/admin/members/new', label: 'Add Member', icon: Users, tint: 'text-blue-600' },
          ].map(({ href, label, icon: Icon, tint }) => (
            <Link
              key={href}
              href={href}
              className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-gray-500 dark:hover:border-gray-400 transition-colors text-center"
            >
              <Icon className={`mx-auto mb-2 ${tint}`} size={32} />
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Latest registrations */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Latest {CAMP} registrations
        </h2>
        {!totals ? (
          <p className="py-8 text-center text-gray-500 dark:text-gray-400">Loading…</p>
        ) : totals.latest.length === 0 ? (
          <p className="py-8 text-center text-gray-500 dark:text-gray-400">No registrations yet</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {totals.latest.map((row) => (
              <li key={row.memberId + row.at} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900 dark:text-white">{row.name}</p>
                  <p className="font-mono text-xs text-gray-500">{row.memberId}</p>
                </div>
                <span className="shrink-0 text-sm text-gray-500 dark:text-gray-400">
                  {row.at
                    ? new Date(row.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
