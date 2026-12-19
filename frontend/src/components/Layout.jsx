import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/constants';
import {
  CloseIcon,
  DashboardIcon,
  LogoIcon,
  LogoutIcon,
  MenuIcon,
  PlusCircleIcon,
  UserIcon,
} from './Icons';

const Layout = ({ children }) => {
  const { user, isSupport, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" className="brand-link" onClick={closeSidebar}>
            <span className="brand-logo">
              <LogoIcon size={20} />
            </span>
            <div className="brand-text">
              <span className="brand-name">IT Support Desk</span>
              <span className="brand-tagline">Problem Management</span>
            </div>
          </Link>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={closeSidebar}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="nav-section-label">Workspace</span>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
            onClick={closeSidebar}
          >
            <DashboardIcon size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/problems/new"
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
            onClick={closeSidebar}
          >
            <PlusCircleIcon size={18} />
            <span>Create Problem</span>
          </NavLink>

          <span className="nav-section-label nav-section-spaced">Account</span>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
            onClick={closeSidebar}
          >
            <UserIcon size={18} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar avatar-sm">{initials}</div>
            <div className="sidebar-user-meta">
              <span className="sidebar-user-name">{user?.name}</span>
              <span className="sidebar-user-role">
                {getRoleLabel(user?.role)}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogoutIcon size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon size={20} />
            </button>
            <div className="topbar-title-group">
              <span className="topbar-app-name">IT Support Desk</span>
              <span className={`role-pill ${isSupport ? 'role-pill-support' : 'role-pill-employee'}`}>
                {getRoleLabel(user?.role)}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <Link to="/profile" className="topbar-profile">
              <div className="avatar avatar-sm avatar-blue">{initials}</div>
              <div className="topbar-profile-text">
                <span className="topbar-user-name">{user?.name}</span>
                <span className="topbar-user-email">{user?.email}</span>
              </div>
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm topbar-logout"
              onClick={handleLogout}
              title="Log out"
            >
              <LogoutIcon size={16} />
              <span className="topbar-logout-text">Logout</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
