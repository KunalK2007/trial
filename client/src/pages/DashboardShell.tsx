import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AIMentorChatWidget from '../components/AIMentorChatWidget';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import { Search, Moon, Sun, Menu, X, LogOut, Bell, LayoutDashboard, Briefcase, CheckSquare, Award, BarChart2, Globe, Rocket } from 'lucide-react';

const DashboardShell: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    // Close sidebar on route change for mobile
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // In a real app, route to a global search results page
      console.log('Searching for:', searchQuery);
    }
  };

  const navLinks = [
    { name: t('nav.dashboard'), path: user?.role === 'MENTOR' ? '/mentor-dashboard' : user?.role === 'FACULTY' ? '/coordinator-dashboard' : '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: t('nav.problems'), path: '/problems', icon: <Briefcase size={20} /> },
    { name: t('nav.reviewApps'), path: '/review-applications', roles: ['INDUSTRY', 'GOVERNMENT', 'FACULTY'], icon: <CheckSquare size={20} /> },
    { name: t('nav.leaderboard'), path: '/leaderboard', icon: <Award size={20} /> },
    { name: t('nav.analytics'), path: '/analytics', roles: ['FACULTY', 'ADMIN'], icon: <BarChart2 size={20} /> },
    { name: 'Innovation Pipeline', path: '/pipeline', roles: ['ADMIN', 'FACULTY', 'INDUSTRY'], icon: <Rocket size={20} /> },
    { name: 'Outreach', path: '/admin-outreach', roles: ['ADMIN'], icon: <Globe size={20} /> },
  ].filter(link => !link.roles || (user && link.roles.includes(user.role)));

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden transition-colors duration-200">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-gray-900/50 md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col transition-transform duration-300 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-purple-600 dark:text-purple-400">CollabPlatform</h2>
          <button className="md:hidden text-gray-500 dark:text-gray-400" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        {/* User Profile Summary */}
        {user && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user.email}</p>
            <div className="flex items-center mt-1 space-x-2 text-xs">
              <span className="px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                {user.role}
              </span>
              <span className="text-gray-500 dark:text-gray-400 font-bold flex items-center">
                <Award size={14} className="mr-1 text-yellow-500" />
                {user.points || 0} XP
              </span>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navLinks.map((link) => (
            <Link key={link.path} to={link.path} className={`flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium ${location.pathname === link.path ? 'bg-purple-50 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              {link.icon}
              <span>{link.name}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button onClick={handleLogout} className="flex items-center space-x-3 w-full text-left px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md">
            <LogOut size={20} />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* Top Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
            <div className="flex items-center flex-1">
              <button className="md:hidden mr-4 text-gray-500 dark:text-gray-400" onClick={() => setIsSidebarOpen(true)}>
                <Menu size={24} />
              </button>
              
              {/* Global Search */}
              <form onSubmit={handleSearch} className="w-full max-w-lg hidden sm:flex items-center">
                <div className="relative w-full">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={18} className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md leading-5 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-colors"
                    placeholder={t('common.search')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </form>
            </div>
            
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 rounded-full focus:outline-none">
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 rounded-full focus:outline-none">
                <Bell size={20} />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 relative">
          <Outlet />
          {user?.role === 'STUDENT' && <AIMentorChatWidget />}
        </main>
      </div>
    </div>
  );
};

export default DashboardShell;
