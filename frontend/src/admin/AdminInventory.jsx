import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownUp, History } from 'lucide-react';
import api, { formatINR, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminInventory() {
  const { showToast } = useStore();
  const [filter, setFilter] = useState('all');
  const [summary, setSummary] = useState({});
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('stock'); // 'stock' | 'history'

  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ action: 'addition', quantity: 5, notes: '' });
  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [ovRes, histRes] = await Promise.all([
        api.get(`/api/admin/inventory?filter=${filter}`),
        api.get('/api/admin/inventory/history'),
      ]);
      setSummary(ovRes.data?.data?.summary || {});
      setProducts(ovRes.data?.data?.products || []);
      setHistory(histRes.data?.data || []);
    } catch {
      // ignore
    }
  }, [filter]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustModal) return;
    setSaving(true);
    try {
      await api.post('/api/admin/inventory/adjust', {
        product_id: adjustModal.id,
        action: adjustForm.action,
        quantity: Number(adjustForm.quantity),
        notes: adjustForm.notes,
      });
      showToast('Inventory updated safely');
      setAdjustModal(null);
      loadOverview();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to adjust stock', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="font-serif-luxury fw-bold mb-0">Inventory Management</h2>
          <p className="small text-muted mb-0">
            Track live stock, handle additions/reductions, prevent negative stock, and audit movement history.
          </p>
        </div>
        <div className="btn-group btn-group-sm">
          <button
            type="button"
            className={`btn ${tab === 'stock' ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => setTab('stock')}
          >
            Current Stock
          </button>
          <button
            type="button"
            className={`btn ${tab === 'history' ? 'btn-brown' : 'btn-outline-brown'}`}
            onClick={() => setTab('history')}
          >
            <History size={14} className="me-1" /> Movement History
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="kpi-card">
            <div className="small text-muted">Total SKUs</div>
            <div className="fs-4 fw-bold">{summary.total_skus || 0}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="kpi-card">
            <div className="small text-muted">Total Units in Stock</div>
            <div className="fs-4 fw-bold">{summary.total_units || 0}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="kpi-card">
            <div className="small text-muted">Low Stock Alerts</div>
            <div className="fs-4 fw-bold text-warning">{summary.low_stock_count || 0}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="kpi-card">
            <div className="small text-muted">Out of Stock</div>
            <div className="fs-4 fw-bold text-danger">{summary.out_of_stock_count || 0}</div>
          </div>
        </div>
      </div>

      {tab === 'stock' ? (
        <div className="boutique-panel p-3">
          <div className="d-flex flex-wrap gap-2 mb-3">
            {[
              { id: 'all', label: 'All Products' },
              { id: 'low_stock', label: 'Low Stock Alerts' },
              { id: 'out_of_stock', label: 'Out of Stock' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`btn btn-sm ${filter === f.id ? 'btn-gold' : 'btn-outline-brown'}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="table-responsive">
            <table className="table align-middle small mb-0">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Code</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Current Stock</th>
                  <th>Threshold</th>
                  <th className="text-end">Adjust Stock</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <img
                          src={resolveMediaUrl(p.primary_image)}
                          alt={p.name}
                          className="rounded border"
                          style={{ width: '40px', height: '40px', objectFit: 'cover' }}
                        />
                        <span className="fw-semibold">{p.name}</span>
                      </div>
                    </td>
                    <td><span className="product-code-pill">{p.product_code}</span></td>
                    <td>{p.category_name}</td>
                    <td>{formatINR(p.selling_price)}</td>
                    <td>
                      <span
                        className={`badge ${
                          Number(p.stock_quantity) === 0
                            ? 'bg-danger-subtle text-danger'
                            : Number(p.stock_quantity) <= Number(p.low_stock_threshold)
                            ? 'bg-warning-subtle text-dark'
                            : 'bg-success-subtle text-success'
                        }`}
                      >
                        {p.stock_quantity}
                      </span>
                    </td>
                    <td>{p.low_stock_threshold}</td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-brown d-inline-flex align-items-center gap-1"
                        onClick={() => {
                          setAdjustModal(p);
                          setAdjustForm({ action: 'addition', quantity: 5, notes: '' });
                        }}
                      >
                        <ArrowDownUp size={14} /> Update Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="boutique-panel p-3">
          <div className="table-responsive">
            <table className="table align-middle small mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Before → After</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.created_at).toLocaleString('en-IN')}</td>
                    <td>
                      <span className="product-code-pill me-1">{h.product_code}</span> {h.product_name}
                    </td>
                    <td><span className="badge bg-light text-dark border">{h.change_type}</span></td>
                    <td className={Number(h.quantity_change) >= 0 ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                      {Number(h.quantity_change) >= 0 ? `+${h.quantity_change}` : h.quantity_change}
                    </td>
                    <td>{h.previous_stock} → {h.new_stock}</td>
                    <td className="text-muted">{h.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustModal && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080 }}
          onClick={() => setAdjustModal(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-serif-luxury fw-bold">
                  Adjust Stock — {adjustModal.product_code}
                </h5>
                <button type="button" className="btn-close" onClick={() => setAdjustModal(null)} />
              </div>
              <form onSubmit={handleAdjust}>
                <div className="modal-body d-flex flex-column gap-3">
                  <div className="small text-muted">
                    <strong>{adjustModal.name}</strong> • Current Stock: <strong>{adjustModal.stock_quantity}</strong>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Adjustment Type</label>
                    <select
                      className="form-select"
                      value={adjustForm.action}
                      onChange={(e) => setAdjustForm({ ...adjustForm, action: e.target.value })}
                    >
                      <option value="addition">Add Stock (+)</option>
                      <option value="reduction">Reduce Stock (-)</option>
                      <option value="adjustment">Set Exact Stock Level (=)</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Quantity</label>
                    <input
                      type="number"
                      min={adjustForm.action === 'adjustment' ? 0 : 1}
                      required
                      className="form-control"
                      value={adjustForm.quantity}
                      onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Reason / Notes</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. New vendor batch arrived"
                      value={adjustForm.notes}
                      onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={() => setAdjustModal(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gold" disabled={saving}>
                    {saving ? 'Updating...' : 'Apply Stock Update'}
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
