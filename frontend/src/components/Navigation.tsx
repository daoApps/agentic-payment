import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, History, Shield, Key, Settings } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
}

const NavItem: React.FC<NavItemProps> = ({ to, icon, label, active }) => (
  <Link
    to={to}
    className={cn(
      'flex items-center gap-3 px-4 py-3 rounded-lg transition-all',
      active
        ? 'bg-primary-100 text-primary-700 font-medium'
        : 'text-gray-600 hover:bg-gray-100'
    )}
  >
    {icon}
    <span>{label}</span>
  </Link>
);

export const Navigation: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { to: '/', icon: <Home size={20} />, label: 'Dashboard' },
    { to: '/history', icon: <History size={20} />, label: 'Payment History' },
    { to: '/policies', icon: <Shield size={20} />, label: 'Policies' },
    { to: '/sessions', icon: <Key size={20} />, label: 'Sessions' },
    { to: '/settings', icon: <Settings size={20} />, label: 'Settings' },
  ];

  return (
    <nav className="bg-white border-r border-gray-200 w-64 min-h-screen p-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Agentic Pay</h1>
        <p className="text-sm text-gray-500">Secure Agent Payments</p>
      </div>
      
      <div className="space-y-2">
        {navItems.map((item) => (
          <NavItem
            key={item.to}
            to={item.to}
            icon={item.icon}
            label={item.label}
            active={location.pathname === item.to}
          />
        ))}
      </div>
    </nav>
  );
};
