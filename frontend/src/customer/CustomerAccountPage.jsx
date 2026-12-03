import React, { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, Truck, User } from 'lucide-react';
import api, { formatINR, formatPaymentMethodLabel, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

const TRACKING_STEPS = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'];

export default function CustomerAccountPage() {
  const { customer, setCustomer, authReady, customerLogout, showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'orders';

  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [profileForm, setProfileForm] = useState({ full_name: '', mobile: '' });
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '' });
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    full_name: '',
    mobile: '',
    house_no: '',
    street: '',
    city: '',
    district: '',
    state: 'Tamil Nadu',
    pin_code: '',
    is_default: false,
  });
  const [showAddrForm, setShowAddrForm] = useState(false);

  useEffect(() => {
    if (customer) {
      setProfileForm({ full_name: customer.full_name || '', mobile: customer.mobile || '' });
      loadAccountData();
    }
  }, [customer]);

  const loadAccountData = async () => {
    try {
      const [ordRes, addrRes, wishRes] = await Promise.all([
        api.get('/api/orders/my'),
        api.get('/api/addresses'),
        api.get('/api/wishlist'),
      ]);
      setOrders(ordRes.data?.data || []);
      setAddresses(addrRes.data?.data || []);
      setWishlist(wishRes.data?.data || []);
    } catch {
      // ignore
    }
  };

  if (!authReady) {
    return <div className="container py-5 text-center text-muted">Loading account...</div>;
  }

  if (!customer) {
    return <Navigate to="/login" replace />;
  }

  const openOrderDetail = async (id) => {
    try {
      const res = await api.get(`/api/orders/my/${id}`);
      setSelectedOrder(res.data?.data);
    } catch {
      showToast('Unable to load order details.', 'danger');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/api/auth/profile', profileForm);
      setCustomer(res.data?.data?.customer);
      showToast('Profile updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'danger');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/auth/password', passForm);
      setPassForm({ current_password: '', new_password: '' });
      showToast('Password changed successfully');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to change password.', 'danger');
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/addresses', addrForm);
      setShowAddrForm(false);
      setAddrForm({
        label: 'Home',
        full_name: customer.full_name,
        mobile: customer.mobile,
        house_no: '',
        street: '',
        city: '',
        district: '',
        state: 'Tamil Nadu',
        pin_code: '',
        is_default: false,
      });
      loadAccountData();
      showToast('Address saved');
    } catch (err) {
      const errs = err.response?.data?.errors;
      const msg = errs ? Object.values(errs)[0] : err.response?.data?.message;
      showToast(msg || 'Could not save address.', 'danger');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/api/addresses/${id}`);
      loadAccountData();
      showToast('Address removed');
    } catch {
      showToast('Unable to delete address', 'danger');
    }
  };

  return (
    <div className="container py-4 py-lg-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <span className="section-eyebrow">CUSTOMER ACCOUNT</span>
          <h1 className="font-serif-luxury fw-bold mb-0">Namaskaram, {customer.full_name}</h1>
        </div>
        <button type="button" className="btn btn-outline-brown btn-sm d-flex align-items-center gap-2" onClick={customerLogout}>
          <LogOut size={15} /> Logout
        </button>
      </div>

      <div className="row g-4">
        <div className="col-lg-3">
          <div className="boutique-panel p-3 d-flex flex-column gap-1">
            {[
              { id: 'orders', label: 'My Orders & Tracking', icon: <Package size={16} /> },
              { id: 'wishlist', label: 'Saved Wishlist', icon: <Heart size={16} /> },
              { id: 'addresses', label: 'Saved Addresses', icon: <MapPin size={16} /> },
              { id: 'profile', label: 'Profile & Password', icon: <User size={16} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams({ tab: tab.id })}
                className={`btn btn-sm text-start d-flex align-items-center gap-2 py-2 ${
                  activeTab === tab.id ? 'btn-brown' : 'btn-light'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="col-lg-9">
          {/* MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="boutique-panel p-4">
              <h4 className="font-serif-luxury fw-bold mb-3">My Orders</h4>
              {orders.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted small mb-3">You have not placed any orders yet.</p>
                  <Link to="/shop" className="btn btn-gold btn-sm px-4">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle small">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="fw-bold">{o.order_number}</td>
                          <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                          <td>{o.item_count}</td>
                          <td className="fw-semibold">{formatINR(o.total_amount)}</td>
                          <td>
                            {formatPaymentMethodLabel(o.payment_method)} •{' '}
                            <span className="text-muted">{o.payment_status}</span>
                          </td>
                          <td>
                            <span className="badge bg-warning-subtle text-dark">{o.order_status}</span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-brown btn-sm"
                              onClick={() => openOrderDetail(o.id)}
                            >
                              View & Track
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedOrder && (
                <div className="mt-4 p-4 rounded-3 border" style={{ backgroundColor: 'var(--my-ivory)' }}>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <h5 className="font-serif-luxury fw-bold mb-1">
                        Order {selectedOrder.order_number}
                      </h5>
                      <div className="small text-muted">
                        Placed on {new Date(selectedOrder.created_at).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setSelectedOrder(null)}
                    >
                      Close
                    </button>
                  </div>

                  {/* Animated Order Tracking Road */}
                  {!['Cancelled', 'Returned'].includes(selectedOrder.order_status) ? (
                    <div className="mb-4">
                      {(() => {
                        const currentIdx = Math.max(0, TRACKING_STEPS.indexOf(selectedOrder.order_status));
                        const pct = Math.round((currentIdx / (TRACKING_STEPS.length - 1)) * 100);
                        return (
                          <div className="tracking-road">
                            <div className="tracking-road-fill" style={{ width: `${pct}%` }} />
                            <div className="tracking-courier-marker" style={{ left: `${pct}%` }}>
                              <Truck size={16} />
                            </div>
                          </div>
                        );
                      })()}
                      <div className="d-flex flex-wrap gap-2">
                        {TRACKING_STEPS.map((step, i) => {
                          const currentIdx = TRACKING_STEPS.indexOf(selectedOrder.order_status);
                          const done = i <= currentIdx;
                          return (
                            <div
                              key={step}
                              className={`px-3 py-1 rounded-pill small fw-semibold border ${
                                done ? 'text-white' : 'bg-white text-muted'
                              }`}
                              style={done ? { backgroundColor: 'var(--my-gold-dark)' } : {}}
                            >
                              {i + 1}. {step}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="alert alert-danger py-2 small mb-3">
                      Order Status: <strong>{selectedOrder.order_status}</strong>
                    </div>
                  )}

                  {selectedOrder.tracking_number && (
                    <div className="alert alert-light border small py-2 mb-3">
                      Courier: <strong>{selectedOrder.courier_name || 'Partner Courier'}</strong> • Tracking No:{' '}
                      <code>{selectedOrder.tracking_number}</code>
                    </div>
                  )}

                  <div className="d-flex flex-column gap-2 mb-3">
                    {selectedOrder.items?.map((item) => (
                      <div key={item.id} className="bg-white p-2 rounded border d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                          <img
                            src={resolveMediaUrl(item.product_image)}
                            alt={item.product_name}
                            className="rounded"
                            style={{ width: '48px', height: '48px', objectFit: 'cover' }}
                          />
                          <div className="small">
                            <div className="fw-semibold">{item.product_name}</div>
                            <div className="text-muted">
                              {item.product_code} {item.variant_label ? `• ${item.variant_label}` : ''} × {item.quantity}
                            </div>
                          </div>
                        </div>
                        <span className="small fw-bold">{formatINR(item.line_total)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="small text-muted">
                    <strong>Shipping To:</strong> {selectedOrder.house_no}, {selectedOrder.street}, {selectedOrder.city},{' '}
                    {selectedOrder.district}, {selectedOrder.state} - {selectedOrder.pin_code}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="boutique-panel p-4">
              <h4 className="font-serif-luxury fw-bold mb-3">My Wishlist</h4>
              {wishlist.length === 0 ? (
                <p className="small text-muted mb-0">No saved jewellery pieces yet.</p>
              ) : (
                <div className="row g-3">
                  {wishlist.map((p) => (
                    <div key={p.id} className="col-6 col-md-4">
                      <ProductCard product={p} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="boutique-panel p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="font-serif-luxury fw-bold mb-0">Saved Addresses</h4>
                <button
                  type="button"
                  className="btn btn-gold btn-sm d-flex align-items-center gap-1"
                  onClick={() => setShowAddrForm((v) => !v)}
                >
                  <Plus size={15} /> Add Address
                </button>
              </div>

              {showAddrForm && (
                <form onSubmit={handleCreateAddress} className="p-3 rounded border bg-light mb-4">
                  <div className="row g-2">
                    <div className="col-md-4">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Label (Home/Work)"
                        value={addrForm.label}
                        onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="Full Name"
                        value={addrForm.full_name}
                        onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        required
                        maxLength={10}
                        className="form-control form-control-sm"
                        placeholder="Mobile (10 digits)"
                        value={addrForm.mobile}
                        onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value })}
                      />
                    </div>
                    <div className="col-md-5">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="House / Door No."
                        value={addrForm.house_no}
                        onChange={(e) => setAddrForm({ ...addrForm, house_no: e.target.value })}
                      />
                    </div>
                    <div className="col-md-7">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="Street"
                        value={addrForm.street}
                        onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="City"
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="District"
                        value={addrForm.district}
                        onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        required
                        className="form-control form-control-sm"
                        placeholder="State"
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <input
                        required
                        maxLength={6}
                        className="form-control form-control-sm"
                        placeholder="PIN Code"
                        value={addrForm.pin_code}
                        onChange={(e) => setAddrForm({ ...addrForm, pin_code: e.target.value })}
                      />
                    </div>
                    <div className="col-12 mt-2">
                      <button type="submit" className="btn btn-brown btn-sm">
                        Save Address
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="row g-3">
                {addresses.map((a) => (
                  <div key={a.id} className="col-md-6">
                    <div className="p-3 rounded-3 border bg-white h-100 d-flex justify-content-between align-items-start">
                      <div className="small">
                        <span className="badge bg-secondary-subtle text-dark mb-1">{a.label}</span>
                        <div className="fw-bold">{a.full_name}</div>
                        <div className="text-muted">
                          {a.house_no}, {a.street}, {a.city}, {a.district}, {a.state} - {a.pin_code}
                        </div>
                        <div className="mt-1">Mobile: {a.mobile}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger border-0"
                        onClick={() => handleDeleteAddress(a.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROFILE & PASSWORD */}
          {activeTab === 'profile' && (
            <div className="row g-4">
              <div className="col-md-6">
                <div className="boutique-panel p-4">
                  <h5 className="font-serif-luxury fw-bold mb-3">Profile Details</h5>
                  <form onSubmit={handleSaveProfile} className="d-flex flex-column gap-3">
                    <div>
                      <label className="form-label small fw-semibold">Full Name</label>
                      <input
                        required
                        className="form-control"
                        value={profileForm.full_name}
                        onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold">Email</label>
                      <input className="form-control" disabled value={customer.email} />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold">Mobile</label>
                      <input
                        required
                        maxLength={10}
                        className="form-control"
                        value={profileForm.mobile}
                        onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn btn-gold">
                      Update Profile
                    </button>
                  </form>
                </div>
              </div>

              <div className="col-md-6">
                <div className="boutique-panel p-4">
                  <h5 className="font-serif-luxury fw-bold mb-3">Change Password</h5>
                  <form onSubmit={handleChangePassword} className="d-flex flex-column gap-3">
                    <div>
                      <label className="form-label small fw-semibold">Current Password</label>
                      <input
                        type="password"
                        required
                        className="form-control"
                        value={passForm.current_password}
                        onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label small fw-semibold">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        className="form-control"
                        value={passForm.new_password}
                        onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn btn-brown">
                      Update Password
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
