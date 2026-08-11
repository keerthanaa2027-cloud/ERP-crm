import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium ${isActive ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`;

  if (!user) return null;

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-1">
        <span className="font-bold text-brand-700 mr-3">ERP · CRM</span>
        <NavLink to="/" className={linkClass} end>Dashboard</NavLink>
        <NavLink to="/customers" className={linkClass}>Customers</NavLink>
        <NavLink to="/products" className={linkClass}>Products</NavLink>
        <NavLink to="/challans" className={linkClass}>Challans</NavLink>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500">{user.name} · <span className="font-semibold">{user.role}</span></span>
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="text-sm px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-100"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
