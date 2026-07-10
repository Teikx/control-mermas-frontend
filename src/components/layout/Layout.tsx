import React, { useState } from 'react';
import Sidebar from './Sidebar';
import { Menu } from 'lucide-react';
import './Layout.css';

const Layout = ({ children }: { children: React.ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="layout-container">
      {/* Mobile top bar */}
      <header className="mobile-header">
        <button className="hamburger-btn" onClick={toggleSidebar} aria-label="Abrir menú">
          <Menu className="h-6 w-6" />
        </button>
        <span className="mobile-title">Control Mermas</span>
      </header>

      {/* Sidebar with state controls */}
      <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      {/* Overlay backdrop on mobile */}
      {isSidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <div className="main-content">
        {children}
      </div>
    </div>
  );
};

export default Layout;
