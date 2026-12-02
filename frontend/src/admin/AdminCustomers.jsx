import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Search, ToggleLeft, ToggleRight } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminCustomers() {
  const { showToast } = useStore();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/api/admin/customers${q}`);
      setCustomers(res.data?.data || []);
    } catch {
      setCustomers([]);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (id) => {
    try {
      const res = await api.patch(`/api/admin/customers/${id}/toggle`);
      showToast(res.data?.message || 'Customer updated');
      load();
    } catch {
      showToast('Unable to update customer', 'danger');
    }
  };

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/api/admin/customers/${id}`);
      setSelected(res.data?.data);
    } catch {
      showToast('Failed to load customer details', 'danger');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="font-serif-luxury fw-bold mb-0">Customer Management</h2>
        <p className="small text-muted mb-0">View customer profiles, order history, and account status.</p>
      </div>

      <div className="boutique-panel p-3 mb-4">
        <div className="input-group input-group-sm" style={{ maxWidth: '400px' }}>
          <span className="input-group-text bg-white">
            <Search size={14} />
          </span>
          <input
            type="text"
            className="form-control"
            placeholder="Search by name, email, or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="boutique-panel p-3">
        <div className="table-responsive">
          <table className="table align-middle small mb-0">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Status</th>
                <th className="text-end">Details</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="fw-semibold">{c.full_name}</td>
                  <td>
                    <div>{c.email}</div>
                    <div className="text-muted">{c.mobile}</div>
                  </td>
                  <td>{c.order_count}</td>
                  <td className="fw-bold">{formatINR(c.total_spent)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm border-0 p-0"
                      onClick={() => toggleStatus(c.id)}
                    >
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
                    <button type="button" className="btn btn-sm btn-outline-brown" onClick={() => viewDetail(c.id)}>
                      <Eye size={14} className="me-1" /> Profile & Orders
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080 }}
          onClick={() => setSelected(null)}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-serif-luxury fw-bold">{selected.full_name}</h5>
                <button type="button" className="btn-close" onClick={() => setSelected(null)} />
              </div>
              <div className="modal-body small">
                <div className="mb-3">
                  <strong>Email:</strong> {selected.email} • <strong>Mobile:</strong> {selected.mobile}
                </div>
                <h6 className="fw-bold">Saved Addresses</h6>
                {selected.addresses?.length === 0 ? (
                  <p className="text-muted">No saved addresses.</p>
                ) : (
                  <ul className="list-group mb-3">
                    {selected.addresses.map((a) => (
                      <li key={a.id} className="list-group-item">
                        <strong>{a.label}:</strong> {a.house_no}, {a.street}, {a.city}, {a.district}, {a.state} - {a.pin_code}
                      </li>
                    ))}
                  </ul>
                )}
                <h6 className="fw-bold">Order History ({selected.orders?.length || 0})</h6>
                {selected.orders?.length === 0 ? (
                  <p className="text-muted">No orders yet.</p>
                ) : (
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.orders.map((o) => (
                        <tr key={o.id}>
                          <td className="fw-bold">{o.order_number}</td>
                          <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                          <td>{formatINR(o.total_amount)}</td>
                          <td>{o.order_status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
