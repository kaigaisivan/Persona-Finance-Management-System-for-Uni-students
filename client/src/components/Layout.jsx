import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react'; 
import { useAuth } from '../context/AuthContext';

import {
  LayoutDashboard, ArrowUpDown, PieChart, BarChart3,
  User, LogOut, Menu, X, TrendingUp, ChevronRight,
  Smartphone, Upload, Bell, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: ArrowUpDown, label: 'Transactions' },
  { to: '/budgets', icon: PieChart, label: 'Budgets' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/mpesa', icon: Smartphone, label: 'M-Pesa' },
  { to: '/import', icon: Upload, label: 'Import Statement' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/health-score', icon: Activity, label: 'Health Score' },

];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const Sidebar = ({ mobile = false }) => (
    <div className={`flex flex-col h-full ${mobile ? 'p-4' : 'p-6'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 gradient-green rounded-xl flex items-center justify-center flex-shrink-0">
          <TrendingUp size={20} className="text-white" />
        </div>
        <div>
          <h1 className="font-extrabold text-white text-lg leading-none">PFMS</h1>
          <p className="text-dark-400 text-xs mt-0.5">Finance Manager</p>
        </div>
      </div>

      {/* User card */}
      <div className="bg-dark-700 rounded-xl p-3 mb-6 flex items-center gap-3">
        <div className="w-9 h-9 gradient-green rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">{user?.name?.[0]?.toUpperCase()}</span>
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-sm truncate">{user?.name}</p>
          <p className="text-dark-400 text-xs truncate">{user?.currency || 'KES'}</p>
        </div>
      </div>

      {/* Navigation */}
     <nav className="flex-1 space-y-1 overflow-y-auto">
        <p className="text-dark-500 text-xs font-semibold uppercase tracking-wider px-4 mb-2">Menu</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
            onClick={() => mobile && setSidebarOpen(false)}
          >
            <Icon size={18} />
            <span>{label}</span>
            <ChevronRight size={14} className="ml-auto opacity-30" />
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="nav-link text-red-400 hover:text-red-300 hover:bg-red-500/10 mt-4 w-full"
      >
        <LogOut size={18} />
        <span>Log Out</span>
      </button>
    </div>
  );

  return (
    <div className="flex h-screen bg-dark-900 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-dark-800 border-r border-dark-700 flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-dark-800 border-r border-dark-700">
            <div className="absolute top-4 right-4">
              <button onClick={() => setSidebarOpen(false)} className="p-2 text-dark-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <Sidebar mobile />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-dark-800 border-b border-dark-700">
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-dark-400 hover:text-white">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 gradient-green rounded-lg flex items-center justify-center">
              <TrendingUp size={14} className="text-white" />
            </div>
            <span className="font-bold text-white">PFMS</span>
          </div>
          <div className="w-9 h-9 gradient-green rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">{user?.name?.[0]?.toUpperCase()}</span>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-4 lg:p-8 animate-fade-in">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
