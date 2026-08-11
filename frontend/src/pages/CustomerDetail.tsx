import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CustomerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';
  const [customer, setCustomer] = useState<any>(null);
  const [note, setNote] = useState('');

  async function load() {
    const res = await api.get(`/customers/${id}`);
    setCustomer(res.data.data);
  }

  useEffect(() => { load(); }, [id]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    await api.post(`/customers/${id}/followups`, { note });
    setNote('');
    load();
  }

  if (!customer) return <div className="p-6">Loading…</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <Link to="/customers" className="text-sm text-brand-700">&larr; Back to customers</Link>
      <h1 className="text-2xl font-bold mt-2">{customer.name}</h1>
      <p className="text-gray-500">{customer.businessName} · {customer.customerType}</p>

      <div className="grid grid-cols-2 gap-4 my-6 text-sm">
        <div><span className="text-gray-400">Mobile</span><p>{customer.mobile}</p></div>
        <div><span className="text-gray-400">Email</span><p>{customer.email || '—'}</p></div>
        <div><span className="text-gray-400">GST</span><p>{customer.gstNumber || '—'}</p></div>
        <div><span className="text-gray-400">Status</span><p>{customer.status}</p></div>
        <div className="col-span-2"><span className="text-gray-400">Address</span><p>{customer.address || '—'}</p></div>
      </div>

      <h2 className="font-semibold mb-2">Recent Challans</h2>
      <div className="space-y-1 mb-6">
        {customer.challans?.length ? customer.challans.map((c: any) => (
          <div key={c.id} className="text-sm border border-gray-200 rounded-md px-3 py-2 flex justify-between">
            <span>{c.challanNumber}</span><span className="text-gray-400">{c.status}</span>
          </div>
        )) : <p className="text-sm text-gray-400">No challans yet</p>}
      </div>

      <h2 className="font-semibold mb-2">Follow-up Notes</h2>
      {canEdit && (
        <form onSubmit={addNote} className="flex gap-2 mb-4">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a follow-up note…" className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm" />
          <button className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 rounded-md">Add</button>
        </form>
      )}
      <div className="space-y-2">
        {customer.followUps?.map((f: any) => (
          <div key={f.id} className="border border-gray-100 bg-gray-50 rounded-md px-3 py-2 text-sm">
            <p>{f.note}</p>
            <p className="text-xs text-gray-400 mt-1">{f.createdBy?.name} · {new Date(f.createdAt).toLocaleString()}</p>
          </div>
        ))}
        {(!customer.followUps || customer.followUps.length === 0) && <p className="text-sm text-gray-400">No follow-ups yet</p>}
      </div>
    </div>
  );
}
