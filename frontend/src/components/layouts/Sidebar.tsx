import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  HomeIcon,
  ChartBarIcon,
  MagnifyingGlassIcon,
  BriefcaseIcon,
  HeartIcon,
  BookOpenIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeIconSolid,
  ChartBarIcon as ChartBarIconSolid,
  MagnifyingGlassIcon as MagnifyingGlassIconSolid,
  BriefcaseIcon as BriefcaseIconSolid,
  HeartIcon as HeartIconSolid,
} from '@heroicons/react/24/solid';

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  iconSolid: React.ComponentType<{ className?: string }>;
  requireAuth?: boolean;
}

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const navItems: NavItem[] = [
    { name: 'Dashboard', path: '/', icon: HomeIcon, iconSolid: HomeIconSolid },
    { name: 'Screener', path: '/screener', icon: MagnifyingGlassIcon, iconSolid: MagnifyingGlassIconSolid },
    { name: 'Portfolio', path: '/portfolio', icon: BriefcaseIcon, iconSolid: BriefcaseIconSolid, requireAuth: true },
    { name: 'Watchlist', path: '/watchlist', icon: HeartIcon, iconSolid: HeartIconSolid, requireAuth: true },
    { name: 'Backtest', path: '/backtest', icon: ChartBarIcon, iconSolid: ChartBarIconSolid, requireAuth: true },
    { name: 'Journal', path: '/journal', icon: BookOpenIcon, iconSolid: BookOpenIcon, requireAuth: true },
    { name: 'Community', path: '/community', icon: UserGroupIcon, iconSolid: UserGroupIcon },
  ];

  const filteredItems = navItems.filter(item => !item.requireAuth || isAuthenticated);

  return (
    <aside className="hidden lg:block w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)] pt-4">
      <nav className="space-y-0.5 px-3">
        {filteredItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = isActive ? item.iconSolid : item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`
                flex items-center space-x-3 px-3 py-2.5 rounded-md transition-colors duration-150
                ${isActive
                  ? 'bg-gray-900 text-white font-medium'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }
              `}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
              <span className="text-sm">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;