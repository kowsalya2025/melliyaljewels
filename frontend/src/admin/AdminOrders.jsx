import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Printer, Search } from 'lucide-react';
import api, { formatINR } from '../services/api';
import { useStore } from '../context/StoreContext';
import BrandLogo from '../components/BrandLogo';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export default function AdminOrders() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [statusForm, setStatusForm] = useState({
    order_status: '',
    payment_status: '',
    tracking_number: '',
    courier_name: '',
  });
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/api/admin/orders?${params.toString()}`);
      setOrders(res.data?.data || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrder = async (id) => {
    try {
      const res = await api.get(`/api/admin/orders/${id}`);
      const o = res.data?.data;
      setSelected(o);
      setStatusForm({
        order_status: o.order_status,
        payment_status: o.payment_status,
        tracking_number: o.tracking_number || '',
        courier_name: o.courier_name || '',
      });
    } catch {
      showToast('Failed to load order details', 'danger');
    }
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.put(`/api/admin/orders/${selected.id}/status`, statusForm);
      showToast('Order updated! Stock restored automatically if cancelled/returned.');
      await openOrder(selected.id);
      loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update order', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="no-print">
        <div className="mb-4">
          <h2 className="font-serif-luxury fw-bold mb-0">Order Management & Invoices</h2>
          <p className="small text-muted mb-0">
            Track orders, update statuses, attach courier tracking, cancel with automatic stock restoration, and print invoices.
          </p>
        </div>

        <div className="boutique-panel p-3 mb-4">
          <div className="row g-2">
            <div className="col-md-5">
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search order ID, customer name, mobile..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-4">
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Order Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="boutique-panel p-3">
          <div className="table-responsive">
            <table className="table align-middle small mb-0">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-4 text-muted">
                      Loading orders...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-4 text-muted">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id}>
                      <td className="fw-bold">{o.order_number}</td>
                      <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                      <td>
                        <div className="fw-semibold">{o.customer_name}</div>
                        <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                          {o.customer_mobile} • {o.city}
                        </div>
                      </td>
                      <td className="fw-bold">{formatINR(o.total_amount)}</td>
                      <td>
                        <div>{o.payment_method === 'UPI_ONLINE' ? 'UPI / Online' : 'COD'}</div>
                        <span
                          className={`badge ${
                            o.payment_status === 'Paid'
                              ? 'bg-success-subtle text-success'
                              : 'bg-warning-subtle text-dark'
                          }`}
                        >
                          {o.payment_status}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            ['Cancelled', 'Returned'].includes(o.order_status)
                              ? 'bg-danger-subtle text-danger'
                              : o.order_status === 'Delivered'
                              ? 'bg-success-subtle text-success'
                              : 'bg-warning-subtle text-dark'
                          }`}
                        >
                          {o.order_status}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-brown d-inline-flex align-items-center gap-1"
                          onClick={() => openOrder(o.id)}
                        >
                          <Eye size={14} /> Manage / Invoice
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Order Detail & Printable Invoice Modal */}
      {selected && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 1080 }}
          onClick={() => setSelected(null)}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content print-area">
              <div className="modal-header no-print">
                <h5 className="modal-title font-serif-luxury fw-bold">
                  Order {selected.order_number}
                </h5>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-gold btn-sm d-flex align-items-center gap-1"
                    onClick={() => window.print()}
                  >
                    <Printer size={15} /> Print Invoice
                  </button>
                  <button type="button" className="btn-close" onClick={() => setSelected(null)} />
                </div>
              </div>

              <div className="modal-body p-4">
                {/* Printable Invoice Header */}
                <div className="d-flex justify-content-between align-items-start pb-3 mb-4 border-bottom">
                  <div>
                    <BrandLogo height={48} />
                    <div className="small text-muted mt-2">TAX / RETAIL INVOICE</div>
                  </div>
                  <div className="text-end small">
                    <div className="fw-bold fs-6">Order: {selected.order_number}</div>
                    <div>Date: {new Date(selected.created_at).toLocaleString('en-IN')}</div>
                    <div>Payment: {selected.payment_method === 'UPI_ONLINE' ? 'UPI / Online' : 'Cash on Delivery'} ({selected.payment_status})</div>
                  </div>
                </div>

                {/* Customer & Address */}
                <div className="row g-3 mb-4 small">
                  <div className="col-md-6">
                    <div className="p-3 rounded border bg-light">
                      <div className="fw-bold mb-1">Billed & Shipped To</div>
                      <div>{selected.customer_name}</div>
                      <div>
                        {selected.house_no}, {selected.street}
                      </div>
                      <div>
                        {selected.city}, {selected.district}, {selected.state} - {selected.pin_code}
                      </div>
                      <div>Mobile: {selected.customer_mobile} • Email: {selected.customer_email}</div>
                    </div>
                  </div>
                  <div className="col-md-6 no-print">
                    <form onSubmit={handleUpdateOrder} className="p-3 rounded border bg-white">
                      <div className="fw-bold mb-2">Update Order & Tracking</div>
                      <div className="row g-2">
                        <div className="col-6">
                          <label className="small text-muted">Order Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={statusForm.order_status}
                            onChange={(e) => setStatusForm({ ...statusForm, order_status: e.target.value })}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-6">
                          <label className="small text-muted">Payment Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={statusForm.payment_status}
                            onChange={(e) => setStatusForm({ ...statusForm, payment_status: e.target.value })}
                          >
                            {['Pending', 'Paid', 'Failed', 'Refunded'].map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-6">
                          <input
                            className="form-control form-control-sm"
                            placeholder="Courier Name"
                            value={statusForm.courier_name}
                            onChange={(e) => setStatusForm({ ...statusForm, courier_name: e.target.value })}
                          />
                        </div>
                        <div className="col-6">
                          <input
                            className="form-control form-control-sm"
                            placeholder="Tracking Number"
                            value={statusForm.tracking_number}
                            onChange={(e) => setStatusForm({ ...statusForm, tracking_number: e.target.value })}
                          />
                        </div>
                        <div className="col-12 mt-2">
                          <button type="submit" className="btn btn-brown btn-sm w-100" disabled={saving}>
                            {saving ? 'Updating...' : 'Save Order Update'}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Ordered Items */}
                <table className="table table-bordered small align-middle mb-4">
                  <thead className="table-light">
                    <tr>
                      <th>Code</th>
                      <th>Jewellery Item</th>
                      <th>Variant / Size</th>
                      <th className="text-end">Unit Price</th>
                      <th className="text-center">Qty</th>
                      <th className="text-end">Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="fw-bold">{item.product_code}</td>
                        <td>{item.product_name}</td>
                        <td>{item.variant_label || '-'}</td>
                        <td className="text-end">{formatINR(item.unit_price)}</td>
                        <td className="text-center">{item.quantity}</td>
                        <td className="text-end fw-semibold">{formatINR(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Invoice Totals */}
                <div className="row justify-content-end small">
                  <div className="col-md-5">
                    <div className="d-flex justify-content-between py-1">
                      <span>Subtotal</span>
                      <span>{formatINR(selected.subtotal)}</span>
                    </div>
                    {Number(selected.discount_amount) > 0 && (
                      <div className="d-flex justify-content-between py-1 text-success">
                        <span>Discount ({selected.coupon_code || 'Offer'})</span>
                        <span>-{formatINR(selected.discount_amount)}</span>
                      </div>
                    )}
                    <div className="d-flex justify-content-between py-1">
                      <span>Shipping</span>
                      <span>{Number(selected.shipping_amount) === 0 ? 'FREE' : formatINR(selected.shipping_amount)}</span>
                    </div>
                    <div className="d-flex justify-content-between py-2 border-top fw-bold fs-6">
                      <span>Grand Total</span>
                      <span>{formatINR(selected.total_amount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
