import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Film, Search, Bell, User, LogOut, Shield, Ticket, Menu, X, ChevronDown } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';

const navClass = (active) =>
  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
    active ? 'text-white bg-slate-800/80 shadow-inner' : 'text-slate-300 hover:text-white hover:bg-slate-800/40'
  }`;

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { unreadCount, fetchNotifications } = useNotificationStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated && user?.id) fetchNotifications(user.id);
  }, [isAuthenticated, user, fetchNotifications]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = () => {
    logout();
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinks = [
    { to: '/', label: 'Movies', active: location.pathname === '/' || location.pathname.startsWith('/movies') },
    { to: '/#theatres', label: 'Theatres', active: location.pathname === '/theatres' },
    ...(isAuthenticated ? [{ to: '/my-bookings', label: 'My Bookings', active: location.pathname === '/my-bookings' }] : []),
  ];

  const profileMenuItems = [
    { to: '/profile', label: 'Profile & Security', icon: User, className: 'text-slate-300 hover:bg-slate-800 hover:text-white' },
    { to: '/my-bookings', label: 'My Bookings', icon: Ticket, className: 'text-slate-300 hover:bg-slate-800 hover:text-white' },
    { to: '/admin', label: 'Admin Dashboard', icon: Shield, className: 'text-amber-400 hover:bg-amber-500/10' },
  ];

  return (
    <nav className="bg-[#09090b]/90 backdrop-blur-md border-b border-white/10 sticky top-0 z-50 text-zinc-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center">
                <Film className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                Cine<span className="text-red-500">Book</span>
              </span>
            </Link>

            <div className="hidden md:flex items-center space-x-1">
              {navLinks.map(({ to, label, active }) => (
                <Link key={to} to={to} className={navClass(active)}>
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Search movies, genre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 lg:w-64 bg-zinc-900 border border-white/10 text-sm text-zinc-100 placeholder-zinc-500 rounded-lg pl-9 pr-4 py-1.5 focus:outline-none focus:border-white/30 transition-colors"
              />
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
            </form>

            {isAuthenticated && (
              <Link
                to="/notifications"
                className="relative p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="flex items-center space-x-2 bg-slate-800/90 border border-slate-700 hover:border-slate-600 px-3 py-1.5 rounded-full transition-all focus:outline-none"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-r from-red-500 to-amber-500 flex items-center justify-center text-white text-xs font-bold">
                    {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
                  </div>
                  <span className="text-sm font-medium text-slate-200 max-w-[100px] truncate">
                    {user?.fullName || user?.username || 'Account'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>

                {isProfileMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 bg-[#121824] border border-slate-700 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                    onMouseLeave={() => setIsProfileMenuOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-slate-800">
                      <p className="text-xs text-slate-400">Signed in as</p>
                      <p className="text-sm font-semibold text-white truncate">{user?.email}</p>
                    </div>

                    {profileMenuItems.map(({ to, label, icon: Icon, className }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setIsProfileMenuOpen(false)}
                        className={`flex items-center px-4 py-2 text-sm transition-colors ${className}`}
                      >
                        <Icon className="w-4 h-4 mr-2.5" /> {label}
                      </Link>
                    ))}

                    <div className="border-t border-slate-800 my-1" />

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4 mr-2.5 text-red-400" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login" className="px-4 py-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-sm font-medium text-white bg-red-600 hover:bg-red-500 rounded-full shadow-md shadow-red-900/30 transition-all hover:scale-105"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          <div className="flex md:hidden items-center space-x-2">
            {isAuthenticated && (
              <Link to="/notifications" className="relative p-2 text-slate-300">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 focus:outline-none"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#0e1422] border-b border-slate-800 px-4 pt-2 pb-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search movies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-sm text-slate-100 placeholder-slate-400 rounded-full pl-9 pr-4 py-2 focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </form>

          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-200 hover:bg-slate-800"
          >
            Movies
          </Link>

          {isAuthenticated ? (
            <>
              {profileMenuItems.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-base font-medium hover:bg-slate-800 ${
                    to === '/admin' ? 'text-amber-400' : 'text-slate-200'
                  }`}
                >
                  {label}
                </Link>
              ))}
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-400 hover:bg-slate-800"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex flex-col space-y-2 pt-2 border-t border-slate-800">
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800 rounded-lg"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};
