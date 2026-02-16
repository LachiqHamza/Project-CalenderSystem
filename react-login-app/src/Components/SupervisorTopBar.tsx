// components/SupervisorTopBar.tsx
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { Portal } from './../config/Portal';
import {
  Settings,
  LogOut,
  User,
  ChevronDown,
  Zap,
  Users,
  BarChart3,
} from 'lucide-react';

const MENU_WIDTH = 256; // w-64

const SupervisorTopBar: React.FC = () => {
  const navigate = useNavigate();

  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);

  // refs
  const profileWrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // position for portal menu
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const username = authService.getUsername();
  const user = {
    name: username ?? 'Superviseur',
    email: username
      ? `${username.toLowerCase().replace(/\s+/g, '.')}@entreprise.com`
      : 'superviseur@entreprise.com',
    role: 'SUPERVISEUR' as const,
  };

  const notifications = [
    { id: 1, text: "Nouveau quota assigné", time: "5 min", read: false },
    { id: 2, text: "Rapport mensuel disponible", time: "1 h", read: false },
    { id: 3, text: "2 rendez-vous urgents", time: "2 h", read: true },
  ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async (): Promise<void> => {
    await authService.logout();
    navigate('/login');
  };

  const toggleProfileMenu = (): void => {
    setIsProfileOpen((v) => !v);
    setIsNotificationsOpen(false);
  };

  const toggleNotifications = (): void => {
    setIsNotificationsOpen((v) => !v);
    setIsProfileOpen(false);
  };

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      const target = event.target as Node;

      // close profile menu if click outside wrapper AND outside portal menu
      if (isProfileOpen) {
        // if click is on the button/wrapper -> keep
        const wrap = profileWrapRef.current;
        if (wrap && wrap.contains(target)) return;

        // if click is inside the menu itself -> keep (we mark menu root with data attribute)
        const menuEl = document.querySelector('[data-supervisor-profile-menu="true"]');
        if (menuEl && menuEl.contains(target)) return;

        setIsProfileOpen(false);
      }

      // close notifications (not used here, kept for your logic)
      if (isNotificationsOpen) {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileOpen, isNotificationsOpen]);

  // Position menu when opened (Portal uses fixed)
  useLayoutEffect(() => {
    if (!isProfileOpen) return;

    const updatePos = () => {
      const btn = buttonRef.current;
      if (!btn) return;

      const r = btn.getBoundingClientRect();

      // right aligned: left = buttonRight - menuWidth
      const left = Math.max(8, Math.min(window.innerWidth - MENU_WIDTH - 8, r.right - MENU_WIDTH));
      const top = r.bottom + 8;

      setMenuPos({ top, left });
    };

    updatePos();

    window.addEventListener('resize', updatePos);
    // capture scroll from any container as well
    window.addEventListener('scroll', updatePos, true);

    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [isProfileOpen]);

  return (
    <header className="relative z-50 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 text-white shadow-2xl border-b border-white/10 backdrop-blur-sm">
      <div className="max-w-9xl mx-auto px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo / Title */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/10">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  Panel Superviseur
                </h1>
                <p className="text-blue-200 text-sm">Gestion et supervision</p>
              </div>
            </div>
          </div>

          {/* Right user section */}
          <div className="flex items-center space-x-4">
            {/* Notifications example (kept if you want later) */}
            {/* <button onClick={toggleNotifications}>...</button> */}

            {/* Profile */}
            <div className="relative" ref={profileWrapRef}>
              <button
                ref={buttonRef}
                onClick={toggleProfileMenu}
                className="flex items-center space-x-3 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50 p-2 bg-white/10 hover:bg-white/20 transition-all duration-200 backdrop-blur-sm border border-white/10 hover:border-white/20 group"
              >
                <div className="text-right hidden lg:block">
                  <p className="font-bold text-white text-sm">{user.name}</p>
                  <p className="text-blue-200 text-xs">Superviseur Principal</p>
                </div>

                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center border-2 border-white/20 shadow-lg group-hover:scale-105 transition-transform">
                    <span className="text-white font-bold text-sm">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-white/70 transition-transform duration-200 ${
                    isProfileOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* PORTAL MENU (always on top) */}
              {isProfileOpen && (
                <Portal>
                  <div
                    data-supervisor-profile-menu="true"
                    className="fixed z-[9999] w-64 bg-white rounded-2xl shadow-2xl py-3 border border-gray-200/20"
                    style={{ top: menuPos.top, left: menuPos.left }}
                  >
                    {/* Profile header */}
                    <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-blue-50/30 rounded-t-2xl">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center border-2 border-white shadow-lg">
                          <span className="text-white font-bold text-lg">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-800 text-sm truncate">{user.name}</p>
                          <p className="text-gray-500 text-xs truncate">{user.email}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <Zap className="w-3 h-3 text-amber-500" />
                            <span className="text-xs font-medium text-amber-600">Superviseur</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    

                    {/* Logout */}
                    <div className="border-t border-gray-100 pt-2">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-3 text-sm text-rose-600 hover:bg-rose-50/50 transition-all duration-200 group rounded-b-2xl"
                      >
                        <LogOut className="w-4 h-4 mr-3" />
                        <span>Déconnexion</span>
                      </button>
                    </div>
                  </div>
                </Portal>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default SupervisorTopBar;
