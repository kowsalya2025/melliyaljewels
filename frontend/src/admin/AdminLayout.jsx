import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FolderTree,
  Gem,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useStore } from '../context/StoreContext';
import api from '../services/api';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: <LayoutDashboard size={17} />, end: true },
  { to: '/admin/products', label: 'Products & Codes', icon: <Gem size={17} /> },
  { to: '/admin/categories', label: 'Categories', icon: <FolderTree size={17} /> },
  { to: '/admin/inventory', label: 'Inventory', icon: <Boxes size={17} /> },
  { to: '/admin/orders', label: 'Orders & Invoices', icon: <ShoppingCart size={17} /> },
  { to: '/admin/customers', label: 'Customers', icon: <Users size={17} /> },
  { to: '/admin/offers', label: 'Offers & Coupons', icon: <Tag size={17} /> },
  { to: '/admin/content', label: 'Website Content', icon: <Palette size={17} /> },
  { to: '/admin/reports', label: 'Sales & Reports', icon: <BarChart3 size={17} /> },
];

export default function AdminLayout() {
  const { admin, authReady, adminLogout, showToast } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });

  if (!authReady) {
    return <div className="p-5 text-center text-muted">Verifying admin session...</div>;
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/auth/password', pwForm);
      setPwModalOpen(false);
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      showToast('Admin password updated successfully.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update password.', 'danger');
    }
  };

  return (
    <div className="admin-shell d-flex flex-column flex-lg-row">
      {/* Desktop Sidebar */}
      <aside className="admin-sidebar d-none d-lg-flex flex-column p-3 no-print">
        <div className="pb-3 mb-3 border-bottom border-secondary border-opacity-25">
          <BrandLogo height={64} />
          <div className="small opacity-75 mt-2">Owner Management Panel</div>
        </div>

        <nav className="flex-grow-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-3 border-top border-secondary border-opacity-25 d-flex flex-column gap-2">
          <Link to="/" className="btn btn-sm btn-outline-light d-flex align-items-center justify-content-center gap-2">
            <ExternalLink size={14} /> View Storefront
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-outline-warning d-flex align-items-center justify-content-center gap-2"
            onClick={() => setPwModalOpen(true)}
          >
            <KeyRound size={14} /> Change Password
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger d-flex align-items-center justify-content-center gap-2"
            onClick={adminLogout}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        {/* Topbar */}
        <header className="bg-white border-bottom px-3 px-md-4 py-2 d-flex align-items-center justify-content-between no-print">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <button
              type="button"
              className="btn btn-sm btn-outline-brown d-lg-none flex-shrink-0"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span className="fw-semibold small text-muted text-truncate">
              Signed in as <strong className="text-dark">{admin.name}</strong>{' '}
              <span className="d-none d-sm-inline">({admin.email})</span>
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 d-lg-none">
            <Link to="/" className="btn btn-sm btn-outline-brown">
              Store
            </Link>
            <button type="button" className="btn btn-sm btn-danger" onClick={adminLogout}>
              Logout
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="d-lg-none p-3 no-print" style={{ backgroundColor: 'var(--my-brown)' }}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              className="btn btn-sm btn-outline-warning w-100 mt-2"
              onClick={() => {
                setSidebarOpen(false);
                setPwModalOpen(true);
              }}
            >
              Change Password
            </button>
          </div>
        )}

        <main className="p-3 p-md-4 flex-grow-1">
          <Outlet />
        </main>
      </div>

      {/* Change Admin Password Modal */}
      {pwModalOpen && (
        <div
          className="modal d-block no-print"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080 }}
          onClick={() => setPwModalOpen(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-serif-luxury fw-bold">Change Admin Password</h5>
                <button type="button" className="btn-close" onClick={() => setPwModalOpen(false)} />
              </div>
              <form onSubmit={handlePasswordChange}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Current Password</label>
                    <input
                      type="password"
                      required
                      className="form-control"
                      value={pwForm.current_password}
                      onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">New Password (min 8 chars)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      className="form-control"
                      value={pwForm.new_password}
                      onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      className="form-control"
                      value={pwForm.confirm_password}
                      onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={() => setPwModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold">
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
