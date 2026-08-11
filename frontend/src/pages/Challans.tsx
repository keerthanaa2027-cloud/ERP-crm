import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { Challan } from '../types';
import { useAuth } from '../context/AuthContext';

export default function Challans() {
  const { user } = useAuth();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';
  const [challans, setChallans] = useState<Challan[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const res = await api.get('/challans', { params: status ? { status } : {} });
    setChallans(res.data.data);
  }
  useEffect(() => { load(); }, [status]);

  async function confirm(id: string) {
    setError('');
    try {
      await api.post(`/challans/${id}/confirm`);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not confirm challan');
    }
  }

  async function cancel(id: string) {
    await api.post(`/challans/${id}/cancel`);
    load();
  }

  const statusColor: Record<string, string> = {
    DRAFT: 'bg-yellow-100 text-yellow-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-gray-100 text-gray-500',
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Sales Challans</h1>
        {canEdit && <Link to="/challans/new" className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2 rounded-md">+ New Challan</Link>}
      </div>

      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

      <div className="flex gap-2 mb-4">
        {['', 'DRAFT', 'CONFIRMED', 'CANCELLED'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`text-xs px-3 py-1 rounded-full border ${status === s ? 'bg-brand-600 text-white border-brand-600' : 'border-gray-300 text-gray-600'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-left">
            <tr><th className="px-4 py-2">Challan #</th><th className="px-4 py-2">Customer</th><th className="px-4 py-2">Qty</th><th className="px-4 py-2">Status</th>{canEdit && <th className="px-4 py-2"></th>}</tr>
          </thead>
          <tbody>
            {challans.map((c) => (
              <tr key={c.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{c.challanNumber}</td>
                <td className="px-4 py-2">{c.customer?.name || '—'}</td>
                <td className="px-4 py-2">{c.totalQuantity}</td>
                <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded-full text-xs ${statusColor[c.status]}`}>{c.status}</span></td>
                {canEdit && (
                  <td className="px-4 py-2 space-x-2">
                    {c.status === 'DRAFT' && <button onClick={() => confirm(c.id)} className="text-green-700 text-xs font-semibold">Confirm</button>}
                    {c.status === 'DRAFT' && <button onClick={() => cancel(c.id)} className="text-red-600 text-xs font-semibold">Cancel</button>}
                  </td>
                )}
              </tr>
            ))}
            {challans.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No challans found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
