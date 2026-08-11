import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ customers: 0, products: 0, lowStock: 0, draftChallans: 0 });

  useEffect(() => {
    async function load() {
      const [customers, products, lowStock, drafts] = await Promise.all([
        api.get('/customers?limit=1'),
        api.get('/products?limit=1'),
        api.get('/products?lowStock=true&limit=100'),
        api.get('/challans?status=DRAFT&limit=1'),
      ]);
      setStats({
        customers: customers.data.pagination.total,
        products: products.data.pagination.total,
        lowStock: lowStock.data.data.length,
        draftChallans: drafts.data.pagination.total,
      });
    }
    load();
  }, []);

  const cards = [
    { label: 'Total Customers', value: stats.customers, to: '/customers' },
    { label: 'Total Products', value: stats.products, to: '/products' },
    { label: 'Low Stock Items', value: stats.lowStock, to: '/products?lowStock=true', warn: stats.lowStock > 0 },
    { label: 'Draft Challans', value: stats.draftChallans, to: '/challans' },
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Welcome, {user?.name}</h1>
      <p className="text-gray-500 mb-6">Role: {user?.role}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            className={`bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition ${c.warn ? 'border-red-300' : 'border-gray-200'}`}
          >
            <p className="text-sm text-gray-500">{c.label}</p>
            <p className={`text-3xl font-bold mt-1 ${c.warn ? 'text-red-600' : 'text-brand-700'}`}>{c.value}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
