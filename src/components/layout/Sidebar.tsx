import React, { useEffect, useState, startTransition } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { addTransitionType } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  CalendarDays,
  Users,
  Sun,
  Moon,
  LogOut,
  X
} from 'lucide-react';
import './Layout.css';

/**
 * Route ordering for determining navigation direction.
 * Lower index = earlier in the hierarchy.
 */
const ROUTE_ORDER = ['/dashboard', '/productos', '/lotes', '/usuarios'];

function getRouteIndex(path: string): number {
  const idx = ROUTE_ORDER.indexOf(path);
  return idx === -1 ? ROUTE_ORDER.length : idx;
}

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const handleLogout = () => {
    onClose?.();
    startTransition(() => {
      addTransitionType('login-transition');
      logout();
      navigate('/login');
    });
  };

  /**
   * Navigate with a directional view transition.
   * Compares the current route index with the target to determine
   * whether to use nav-forward or nav-back.
   */
  const handleNavigate = (to: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    onClose?.();
    if (location.pathname === to) return; // already there

    const currentIdx = getRouteIndex(location.pathname);
    const targetIdx = getRouteIndex(to);
    const direction = targetIdx > currentIdx ? 'nav-forward' : 'nav-back';

    startTransition(() => {
      addTransitionType(direction);
      navigate(to);
    });
  };

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`} style={{ viewTransitionName: 'site-sidebar' }}>
      <div className="sidebar-header">
        <h2>Control Mermas</h2>
        {onClose && (
          <button className="sidebar-close-btn" onClick={onClose} aria-label="Cerrar menú">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav>
        <NavLink
          to="/dashboard"
          onClick={handleNavigate('/dashboard')}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <LayoutDashboard className="h-4 w-4 mr-2" />
          Dashboard
        </NavLink>
        <NavLink
          to="/productos"
          onClick={handleNavigate('/productos')}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <Package className="h-4 w-4 mr-2" />
          Productos
        </NavLink>
        <NavLink
          to="/lotes"
          onClick={handleNavigate('/lotes')}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <CalendarDays className="h-4 w-4 mr-2" />
          Lotes
        </NavLink>
        <NavLink
          to="/usuarios"
          onClick={handleNavigate('/usuarios')}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <Users className="h-4 w-4 mr-2" />
          Usuarios
        </NavLink>
      </nav>

      <button
        className="theme-btn"
        onClick={() => setIsDarkMode(!isDarkMode)}
        title="Cambiar tema (Claro / Oscuro)"
      >
        {isDarkMode ? (
          <>
            <Sun className="h-4 w-4 text-amber-500 animate-pulse" />
            <span>Modo Claro</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4 text-sky-600" />
            <span>Modo Oscuro</span>
          </>
        )}
      </button>

      <button className="logout-btn" onClick={handleLogout}>
        <LogOut className="h-4 w-4" />
        <span>Cerrar Sesión</span>
      </button>
    </div>
  );
};

export default Sidebar;
