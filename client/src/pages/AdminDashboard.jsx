import { useState, useEffect } from 'react';
import { useNavigate, NavLink, Outlet } from 'react-router-dom';
import { Shield, Users, ArrowUpDown, BarChart3, LogOut, Menu, X, TrendingUp, Activity, Home } from 'lucide-react';

// Admin API helper
export const adminApi = async (endpoint, options = {}) => {
  const token = localStorage.getItem('pfms_admin_token');
  const res = await fetch(`/api/admin${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });
  const data = await res.json();
  if (!data.success && res.status === 401) {
    localStorage.removeItem('pfms_admin_token');
    window.location.href = '/admin';
  }
  return data;
};

const navItems = [
  { to: '/admin/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/admin/dashboard/users', icon: Users, label: 'Users' },
  { to: '/admin/dashboard/transactions', icon: ArrowUpDown, label: 'Transactions' },
  { to: '/admin/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('pfms_admin_token');
    if (!token) navigate('/admin');
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('pfms_admin_token');
    navigate('/admin');
  };

  const Sidebar = ({ mobile = false }) => (
    <div className={`flex flex-col h-full ${mobile ? 'p-4' : 'p-6'}`}>
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 gradient-green rounded-xl flex items-center justify-center">
          <Shield size={20} className="text-white" />
        </div>
        <div>
          <h1 className="font-extrabold text-white text-lg leading-none">PFMS</h1>
          <p className="text-dark-400 text-xs">Admin Panel</p>
        </div>
      </div>

      <div className="bg-dark-700 rounded-xl p-3 mb-6">
        <p className="text-white font-semibold text-sm">Administrator</p>
        <p className="text-dark-400 text-xs">System Admin</p>
      </div>

      <nav className="flex-1 space-y-1">
        <p className="text-dark-500 text-xs font-semibold uppercase tracking-wider px-4 mb-2">Menu</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={() => mobile && setSidebarOpen(false)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 mt-4 pt-4 border-t border-dark-700">
        <a href="/dashboard" className="nav-link text-dark-400 w-full">
          <TrendingUp size={18} />
          <span>Student App</span>
        </a>
        <button onClick={handleLogout} className="nav-link text-red-400 hover:bg-red-500/10 w-full">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-dark-900 overflow-hidden">
      <aside className="hidden lg:flex flex-col w-64 bg-dark-800 border-r border-dark-700 flex-shrink-0">
        <Sidebar />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-dark-800 border-r border-dark-700">
            <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 p-2 text-dark-400">
              <X size={20} />
            </button>
            <Sidebar mobile />
          </aside>
        </div>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-dark-800 border-b border-dark-700">
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-dark-400">
            <Menu size={22} />
          </button>
          <span className="font-bold text-white">PFMS Admin</span>
          <div className="w-8 h-8 gradient-green rounded-lg flex items-center justify-center">
            <Shield size={14} className="text-white" />
          </div>
        </header>
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-4 lg:p-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
