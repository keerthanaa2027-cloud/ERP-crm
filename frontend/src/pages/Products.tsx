import { useEffect, useState } from 'react';
import api from '../api/client';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';

const emptyForm = { name: '', sku: '', category: '', unitPrice: '', stock: '0', minStock: '0', location: '' };

export default function Products() {
  const { user } = useAuth();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'WAREHOUSE';
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [movementFor, setMovementFor] = useState<Product | null>(null);
  const [movement, setMovement] = useState({ quantity: '', movementType: 'IN', reason: '' });
  const [error, setError] = useState('');

  async function load() {
    const res = await api.get('/products', { params: { search } });
    setProducts(res.data.data);
  }
  useEffect(() => { load(); }, [search]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/products', { ...form, unitPrice: Number(form.unitPrice), stock: Number(form.stock), minStock: Number(form.minStock) });
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add product');
    }
  }

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!movementFor) return;
    setError('');
    try {
      await api.post(`/products/${movementFor.id}/stock-movements`, { ...movement, quantity: Number(movement.quantity) });
      setMovementFor(null);
      setMovement({ quantity: '', movementType: 'IN', reason: '' });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Stock movement failed');
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Products & Inventory</h1>
        {canEdit && (
          <button onClick={() => setShowForm((s) => !s)} className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2 rounded-md">
            {showForm ? 'Cancel' : '+ Add Product'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-xl p-4 mb-6 grid grid-cols-2 gap-3">
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input required placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input placeholder="Location/Warehouse" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input required type="number" step="0.01" placeholder="Unit Price" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input type="number" placeholder="Opening Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          <input type="number" placeholder="Min Stock Alert Qty" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="border rounded-md px-3 py-2 text-sm col-span-2" />
          {error && <p className="text-sm text-red-600 col-span-2">{error}</p>}
          <button type="submit" className="col-span-2 bg-brand-600 hover:bg-brand-700 text-white rounded-md py-2 text-sm font-semibold">Save Product</button>
        </form>
      )}

      {movementFor && (
        <form onSubmit={handleMovement} className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <p className="font-medium mb-2">Stock movement for {movementFor.name} (current: {movementFor.stock})</p>
          <div className="grid grid-cols-3 gap-3">
            <select value={movement.movementType} onChange={(e) => setMovement({ ...movement, movementType: e.target.value })} className="border rounded-md px-3 py-2 text-sm">
              <option value="IN">Stock IN</option>
              <option value="OUT">Stock OUT</option>
            </select>
            <input required type="number" placeholder="Quantity" value={movement.quantity} onChange={(e) => setMovement({ ...movement, quantity: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
            <input placeholder="Reason" value={movement.reason} onChange={(e) => setMovement({ ...movement, reason: e.target.value })} className="border rounded-md px-3 py-2 text-sm" />
          </div>
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
          <div className="flex gap-2 mt-3">
            <button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2 rounded-md">Save Movement</button>
            <button type="button" onClick={() => setMovementFor(null)} className="text-sm px-4 py-2 rounded-md border">Cancel</button>
          </div>
        </form>
      )}

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or SKU…" className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm mb-4" />

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-left">
            <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">SKU</th><th className="px-4 py-2">Stock</th><th className="px-4 py-2">Price</th>{canEdit && <th className="px-4 py-2"></th>}</tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{p.name}</td>
                <td className="px-4 py-2 text-gray-500">{p.sku}</td>
                <td className="px-4 py-2">
                  <span className={p.stock <= p.minStock ? 'text-red-600 font-semibold' : ''}>{p.stock}</span>
                  {p.stock <= p.minStock && <span className="ml-1 text-xs text-red-500">low</span>}
                </td>
                <td className="px-4 py-2">₹{p.unitPrice}</td>
                {canEdit && <td className="px-4 py-2"><button onClick={() => setMovementFor(p)} className="text-brand-700 text-xs font-semibold">Adjust Stock</button></td>}
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No products found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
