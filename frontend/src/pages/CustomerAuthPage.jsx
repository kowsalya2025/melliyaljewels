import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api, { setCsrfToken } from '../services/api';
import { useStore } from '../context/StoreContext';
import BrandLogo from '../components/BrandLogo';

export default function CustomerAuthPage() {
  const { customer, setCustomer, refreshCart, refreshWishlist, showToast } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    token: '',
    new_password: '',
  });
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (customer) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.post('/api/auth/login', {
          email: form.email,
          password: form.password,
        });
        if (res.data?.data?.csrf_token) setCsrfToken(res.data.data.csrf_token);
        setCustomer(res.data?.data?.customer);
        await Promise.all([refreshCart(), refreshWishlist()]);
        showToast('Welcome back to MelliYaal Boutique!');
        navigate('/account');
      } else if (mode === 'register') {
        const res = await api.post('/api/auth/register', {
          full_name: form.full_name,
          email: form.email,
          mobile: form.mobile,
          password: form.password,
        });
        if (res.data?.data?.csrf_token) setCsrfToken(res.data.data.csrf_token);
        setCustomer(res.data?.data?.customer);
        await Promise.all([refreshCart(), refreshWishlist()]);
        showToast('Account created successfully!');
        navigate('/account');
      } else if (mode === 'forgot') {
        const res = await api.post('/api/auth/forgot-password', { email: form.email });
        const tok = res.data?.data?.dev_reset_token || '';
        setDevToken(tok);
        if (tok) setForm((p) => ({ ...p, token: tok }));
        showToast(res.data?.message || 'Reset code generated');
        setMode('reset');
      } else if (mode === 'reset') {
        await api.post('/api/auth/reset-password', {
          email: form.email,
          token: form.token,
          new_password: form.new_password,
        });
        showToast('Password updated! Please sign in.');
        setMode('login');
      }
    } catch (err) {
      const errs = err.response?.data?.errors;
      const firstErr = errs ? Object.values(errs)[0] : null;
      setError(firstErr || err.response?.data?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="boutique-panel p-4 p-md-5 mx-auto" style={{ maxWidth: '470px' }}>
        <div className="text-center mb-4">
          <BrandLogo height={88} />
          <h3 className="font-serif-luxury fw-bold mt-3 mb-1">
            {mode === 'login'
              ? 'Customer Sign In'
              : mode === 'register'
              ? 'Create Boutique Account'
              : mode === 'forgot'
              ? 'Forgot Password'
              : 'Reset Your Password'}
          </h3>
          <p className="small text-muted mb-0">
            {mode === 'login'
              ? 'Access your orders, wishlist, and saved addresses.'
              : 'Join MelliYaal Boutique for effortless checkout & tracking.'}
          </p>
        </div>

        <div className="btn-group w-100 mb-4">
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        {error && <div className="alert alert-danger small py-2">{error}</div>}
        {devToken && mode === 'reset' && (
          <div className="alert alert-info small py-2">
            Development Reset Token auto-filled: <code>{devToken}</code>
          </div>
        )}

        <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="form-label small fw-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold">Mobile Number (10 digits)</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  className="form-control"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                />
              </div>
            </>
          )}

          <div>
            <label className="form-label small fw-semibold">Email Address</label>
            <input
              type="email"
              required
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          {(mode === 'login' || mode === 'register') && (
            <div>
              <label className="form-label small fw-semibold">Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="form-label small fw-semibold">Reset Token</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  value={form.token}
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="form-control"
                  value={form.new_password}
                  onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-gold py-2" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Request Password Reset'
              : 'Update Password'}
          </button>
        </form>

        <div className="text-center mt-3">
          {mode === 'login' ? (
            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none text-muted"
              onClick={() => setMode('forgot')}
            >
              Forgot your password?
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-link btn-sm text-decoration-none text-muted"
              onClick={() => setMode('login')}
            >
              Back to Sign In
            </button>
          )}
        </div>

        {mode === 'login' && (
          <div className="mt-3 p-2 rounded bg-light border text-center small text-muted">
            Demo Customer: <strong>priya.customer@example.com</strong> / <code>Password@123</code>
          </div>
        )}
      </div>
    </div>
  );
}
