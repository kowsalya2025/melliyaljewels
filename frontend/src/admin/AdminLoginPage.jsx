import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import api, { setCsrfToken } from '../services/api';
import { useStore } from '../context/StoreContext';
import BrandLogo from '../components/BrandLogo';

export default function AdminLoginPage() {
  const { admin, setAdmin, showToast } = useStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (admin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/admin/auth/login', {
        email,
        password,
        remember,
      });
      if (res.data?.data?.csrf_token) setCsrfToken(res.data.data.csrf_token);
      setAdmin(res.data?.data?.admin);
      showToast('Welcome to MelliYaal Admin Console');
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center p-3"
      style={{ backgroundColor: 'var(--my-ivory)' }}
    >
      <div className="boutique-panel p-4 p-md-5 w-100" style={{ maxWidth: '440px' }}>
        <div className="text-center mb-4">
          <BrandLogo height={88} />
          <div className="mt-3 d-inline-flex align-items-center gap-1 px-3 py-1 rounded-pill small fw-semibold" style={{ backgroundColor: 'var(--my-beige-soft)' }}>
            <Lock size={13} /> Owner & Admin Console
          </div>
        </div>

        {error && <div className="alert alert-danger small py-2">{error}</div>}

        <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          <div>
            <label className="form-label small fw-semibold">Admin Email</label>
            <input
              type="email"
              required
              className="form-control"
              placeholder="admin@melliyalboutique.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label small fw-semibold">Password</label>
            <input
              type="password"
              required
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-check">
            <input
              type="checkbox"
              className="form-check-input"
              id="remAdmin"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <label className="form-check-label small" htmlFor="remAdmin">
              Remember my session securely
            </label>
          </div>
          <button type="submit" className="btn btn-brown py-2" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="text-center mt-4 pt-3 border-top">
          <Link to="/" className="small text-muted text-decoration-none">
            ← Return to MelliYaal Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
