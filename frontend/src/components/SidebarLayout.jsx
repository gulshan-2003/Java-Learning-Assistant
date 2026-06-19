import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  BookOpen, 
  Terminal, 
  Database, 
  ShieldCheck, 
  MessageSquareCode, 
  LogOut, 
  Menu, 
  X,
  Trophy
} from 'lucide-react';

export default function SidebarLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Java Roadmap', path: '/roadmap/java', icon: BookOpen },
    { name: 'Spring Boot Roadmap', path: '/roadmap/springboot', icon: BookOpen },
    { name: 'AI Tutor & Toolkits', path: '/tutor', icon: MessageSquareCode },
    { name: 'Coding Playground', path: '/playground', icon: Terminal },
    { name: 'Hibernate JPQL Practice', path: '/practice/hibernate', icon: Database },
    { name: 'Spring Security Practice', path: '/practice/security', icon: ShieldCheck },
    { name: 'REST API Playground', path: '/practice/rest', icon: Database },
  ];

  if (user?.role === 'ROLE_ADMIN') {
    menuItems.push({ name: 'Admin Console', path: '/admin', icon: ShieldCheck });
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSidebar = () => setIsOpen(!isOpen);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex font-sans">
      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-neutral-900/80 backdrop-blur-md border-b border-neutral-800 flex items-center justify-between px-4 z-40">
        <div className="flex items-center space-x-2">
          <span className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-indigo-500 bg-clip-text text-transparent">
            SpringMentor AI
          </span>
        </div>
        <button onClick={toggleSidebar} className="p-2 text-neutral-400 hover:text-white">
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 w-64 bg-neutral-950/70 backdrop-blur-xl border-r border-neutral-900 flex flex-col justify-between z-30 transition-transform duration-300 transform lg:translate-x-0 lg:static
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo header */}
          <div className="h-20 flex items-center px-6 border-b border-neutral-900">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/20">
                S
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-emerald-400 via-indigo-400 to-indigo-500 bg-clip-text text-transparent">
                SpringMentor AI
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`
                    flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group
                    ${isActive 
                      ? 'bg-gradient-to-r from-indigo-600/20 to-emerald-600/10 border border-indigo-500/30 text-white font-medium shadow-inner shadow-indigo-500/5' 
                      : 'text-neutral-400 hover:bg-neutral-900/50 hover:text-white border border-transparent'}
                  `}
                >
                  <Icon 
                    size={20} 
                    className={`
                      transition-transform duration-200 group-hover:scale-105
                      ${isActive ? 'text-indigo-400' : 'text-neutral-400 group-hover:text-neutral-200'}
                    `} 
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* User profile & Logout */}
          {user && (
            <div className="p-4 border-t border-neutral-900 bg-neutral-900/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-semibold text-indigo-300">
                    {user.username ? user.username.substring(0, 2).toUpperCase() : 'U'}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold truncate text-white">{user.username}</span>
                    <span className="text-xs text-neutral-400 truncate">{user.role}</span>
                  </div>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2 text-neutral-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden lg:pl-0">
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8 mt-16 lg:mt-0">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
