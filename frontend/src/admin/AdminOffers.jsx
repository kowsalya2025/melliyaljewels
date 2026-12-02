import React, { useEffect, useState } from 'react';
import { Edit3, Plus, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';

const EMPTY_COUPON = {
  id: null,
  code: '',
  title: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  min_purchase_amount: '0',
  max_discount_amount: '',
  usage_limit: '',
  expires_at: '',
  is_active: true,
};

export default function AdminOffers() {
  const { showToast } = useStore();
  const [coupons, setCoupons] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_COUPON);

  const load = async () => {
    try {
      const res = await api.get('/api/admin/coupons');
      setCoupons(res.data?.data || []);
    } catch {
      setCoupons([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (c = null) => {
    if (c) {
      setForm({
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description || '',
        discount_type: c.discount_type,
        discount_value: String(c.discount_value),
        min_purchase_amount: String(c.min_purchase_amount || 0),
        max_discount_amount: c.max_discount_amount !== null ? String(c.max_discount_amount) : '',
        usage_limit: c.usage_limit !== null ? String(c.usage_limit) : '',
        expires_at: c.expires_at ? c.expires_at.slice(0, 16).replace(' ', 'T') : '',
        is_active: Number(c.is_active) === 1,
      });
    } else {
      setForm(EMPTY_COUPON);
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        await api.put(`/api/admin/coupons/${form.id}`, form);
        showToast('Coupon updated');
      } else {
        await api.post('/api/admin/coupons', form);
        showToast('Coupon created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to save coupon', 'danger');
    }
  };

  const toggle = async (id) => {
    try {
      const res = await api.patch(`/api/admin/coupons/${id}/toggle`);
      showToast(res.data?.message || 'Updated');
      load();
    } catch {
      showToast('Failed to toggle coupon', 'danger');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await api.delete(`/api/admin/coupons/${id}`);
      showToast('Coupon deleted');
      load();
    } catch {
      showToast('Failed to delete coupon', 'danger');
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Offers & Discount Coupons</h2>
          <p className="small text-muted mb-0">Create percentage or fixed-amount coupons, minimum order rules, and expiry dates.</p>
        </div>
        <button type="button" className="btn btn-gold d-flex align-items-center gap-2" onClick={() => openModal()}>
          <Plus size={17} /> Create Coupon
        </button>
      </div>

      <div className="boutique-panel p-3">
        <div className="table-responsive">
          <table className="table align-middle small mb-0">
            <thead>
              <tr>
                <th>Code</th>
                <th>Offer Title</th>
                <th>Discount</th>
                <th>Min Purchase</th>
                <th>Usage</th>
                <th>Expiry</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><span className="product-code-pill">{c.code}</span></td>
                  <td>
                    <div className="fw-semibold">{c.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>{c.description}</div>
                  </td>
                  <td className="fw-bold">
                    {c.discount_type === 'percentage' ? `${c.discount_value}%` : formatINR(c.discount_value)}
                  </td>
                  <td>{formatINR(c.min_purchase_amount)}</td>
                  <td>{c.used_count} / {c.usage_limit || '∞'}</td>
                  <td>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN') : 'No Expiry'}</td>
                  <td>
                    <button type="button" className="btn btn-sm border-0 p-0" onClick={() => toggle(c.id)}>
                      {Number(c.is_active) === 1 ? (
                        <span className="text-success fw-semibold d-flex align-items-center gap-1">
                          <ToggleRight size={19} /> Active
                        </span>
                      ) : (
                        <span className="text-muted d-flex align-items-center gap-1">
                          <ToggleLeft size={19} /> Inactive
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="text-end">
                    <button type="button" className="btn btn-sm btn-outline-brown me-1" onClick={() => openModal(c)}>
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(c.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080 }}
          onClick={() => setModalOpen(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-serif-luxury fw-bold">
                  {form.id ? 'Edit Coupon' : 'Create Offer Coupon'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setModalOpen(false)} />
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Coupon Code *</label>
                      <input
                        required
                        className="form-control text-uppercase"
                        placeholder="DIWALI15"
                        value={form.code}
                        onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Offer Title *</label>
                      <input
                        required
                        className="form-control"
                        placeholder="Festive 15% Off"
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Description</label>
                    <input
                      className="form-control"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Discount Type</label>
                      <select
                        className="form-select"
                        value={form.discount_type}
                        onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed Amount (₹)</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Discount Value *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        className="form-control"
                        value={form.discount_value}
                        onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="row g-2">
                    <div className="col-4">
                      <label className="form-label small fw-semibold">Min Order (₹)</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={form.min_purchase_amount}
                        onChange={(e) => setForm({ ...form, min_purchase_amount: e.target.value })}
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label small fw-semibold">Max Cap (₹)</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={form.max_discount_amount}
                        onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
                      />
                    </div>
                    <div className="col-4">
                      <label className="form-label small fw-semibold">Usage Limit</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={form.usage_limit}
                        onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Expires At</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={form.expires_at}
                      onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                    />
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="cpActive"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    <label className="form-check-label small" htmlFor="cpActive">
                      Active
                    </label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold">
                    Save Coupon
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
