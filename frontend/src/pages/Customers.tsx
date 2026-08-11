import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { Customer } from '../types';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', mobile: '', email: '', businessName: '', gstNumber: '', customerType: 'RETAIL', address: '', status: 'LEAD', notes: '' };

export default function Customers() {
  const { user } = useAuth();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  async function load() {
    const res = await api.get('/customers', { params: { search } });
    setCustomers(res.data.data);
  }

  useEffect(() => { load(); }, [search]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/customers', form);
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add customer');
    }
  }

  const statusColor: Record<string, string> = {
    LEAD: 'bg-yellow-100 text-yellow-700',
    ACTIVE: 'bg-green-100 text-green-700',
    INACTIVE: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Customers</h1>
        {canEdit && (
          <button onClick={() => setShowForm((s) => !s)} className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2 rounded-md">
            {showForm ? 'Cancel' : '+ Add Customer'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-xl p-4 mb-6 grid grid-cols-2 gap-3">
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input required placeholder="Mobile" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input placeholder="Business Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input placeholder="GST Number (optional)" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <select value={form.customerType} onChange={(e) => setForm({ ...form, customerType: e.target.value })} className="border rounded-md px-3 py-2 text-sm">
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="DISTRIBUTOR">Distributor</option>
          </select>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="border rounded-md px-3 py-2 text-sm">
            <option value="LEAD">Lead</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="border rounded-md px-3 py-2 text-sm col-span-2" />
          <textarea placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border rounded-md px-3 py-2 text-sm col-span-2" />
          {error && <p className="text-sm text-red-600 col-span-2">{error}</p>}
          <button type="submit" className="col-span-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md py-2 text-sm font-semibold">Save Customer</button>
        </form>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, mobile, or business name…"
        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-4"
      />

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-left">
            <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">Mobile</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">Status</th></tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2"><Link to={`/customers/${c.id}`} className="text-brand-700 font-medium">{c.name}</Link></td>
                <td className="px-4 py-2">{c.mobile}</td>
                <td className="px-4 py-2">{c.customerType}</td>
                <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded-full text-xs ${statusColor[c.status]}`}>{c.status}</span></td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-400">No customers found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
