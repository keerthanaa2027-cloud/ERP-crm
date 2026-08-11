import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Customer, Product } from '../types';

interface Line { productId: string; quantity: number }

export default function NewChallan() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [lines, setLines] = useState<Line[]>([{ productId: '', quantity: 1 }]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/customers', { params: { limit: 100 } }).then((r) => setCustomers(r.data.data));
    api.get('/products', { params: { limit: 100 } }).then((r) => setProducts(r.data.data));
  }, []);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function addLine() { setLines((ls) => [...ls, { productId: '', quantity: 1 }]); }
  function removeLine(i: number) { setLines((ls) => ls.filter((_, idx) => idx !== i)); }

  async function saveDraft(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/challans', { customerId, items: lines.filter((l) => l.productId) });
      navigate(`/challans`);
      return res;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create challan');
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">New Sales Challan</h1>
      <form onSubmit={saveDraft} className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
        <div>
          <label className="text-sm font-medium">Customer</label>
          <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="mt-1 w-full border rounded-md px-3 py-2 text-sm">
            <option value="">Select a customer…</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium">Products</label>
          <div className="space-y-2 mt-1">
            {lines.map((line, i) => {
              const product = products.find((p) => p.id === line.productId);
              return (
                <div key={i} className="flex gap-2 items-center">
                  <select required value={line.productId} onChange={(e) => updateLine(i, { productId: e.target.value })} className="flex-1 border rounded-md px-2 py-2 text-sm">
                    <option value="">Select product…</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} — stock: {p.stock}</option>)}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={product?.stock}
                    required
                    value={line.quantity}
                    onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                    className="w-20 border rounded-md px-2 py-2 text-sm"
                  />
                  {lines.length > 1 && <button type="button" onClick={() => removeLine(i)} className="text-red-500 text-xs">Remove</button>}
                </div>
              );
            })}
          </div>
          <button type="button" onClick={addLine} className="text-brand-700 text-xs font-semibold mt-2">+ Add another product</button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <p className="text-xs text-gray-400">Challan is saved as DRAFT first. Stock is only reduced once you confirm it from the Challans list.</p>
        <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white rounded-md py-2 text-sm font-semibold">Save as Draft</button>
      </form>
    </div>
  );
}
