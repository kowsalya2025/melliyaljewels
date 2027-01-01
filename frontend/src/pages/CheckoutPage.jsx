import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, Truck } from 'lucide-react';
import api, { buildWhatsAppUrl, formatINR, formatPaymentMethodLabel, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';
import { WhatsAppGlyph } from '../components/WhatsAppConcierge';

export default function CheckoutPage() {
  const { cart, customer, siteConfig, refreshCart, showToast } = useStore();
  const location = useLocation();

  const buyNowItem = location.state?.buyNowItem || null;
  const initialCoupon = location.state?.couponCode || '';

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    email: '',
    house_no: '',
    street: '',
    city: '',
    district: '',
    state: 'Tamil Nadu',
    pin_code: '',
    payment_method: 'WHATSAPP',
    coupon_code: initialCoupon,
    notes: '',
    save_address: true,
    upi_transaction_id: '',
  });
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [confirmedSnapshot, setConfirmedSnapshot] = useState(null);

  const settings = siteConfig?.settings || {};

  useEffect(() => {
    if (customer) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || customer.full_name || '',
        mobile: prev.mobile || customer.mobile || '',
        email: prev.email || customer.email || '',
      }));
      api
        .get('/api/addresses')
        .then((res) => {
          const list = res.data?.data || [];
          setSavedAddresses(list);
          const def = list.find((a) => Number(a.is_default) === 1) || list[0];
          if (def) {
            setForm((prev) => ({
              ...prev,
              full_name: def.full_name,
              mobile: def.mobile,
              house_no: def.house_no,
              street: def.street,
              city: def.city,
              district: def.district,
              state: def.state,
              pin_code: def.pin_code,
            }));
          }
        })
        .catch(() => {});
    }
  }, [customer]);

  const itemsToOrder = buyNowItem ? [buyNowItem] : cart.items || [];
  const subtotal = buyNowItem
    ? Number(buyNowItem.unit_price) * Number(buyNowItem.quantity)
    : Number(cart.subtotal || 0);

  useEffect(() => {
    if (initialCoupon && subtotal > 0) {
      api
        .post('/api/coupons/validate', { code: initialCoupon, subtotal })
        .then((res) => setCouponDiscount(Number(res.data?.data?.discount_amount || 0)))
        .catch(() => setCouponDiscount(0));
    }
  }, [initialCoupon, subtotal]);

  const applyCoupon = async () => {
    if (!form.coupon_code.trim()) return;
    try {
      const res = await api.post('/api/coupons/validate', {
        code: form.coupon_code.trim(),
        subtotal,
      });
      setCouponDiscount(Number(res.data?.data?.discount_amount || 0));
      showToast('Coupon applied!');
    } catch (err) {
      setCouponDiscount(0);
      showToast(err.response?.data?.message || 'Invalid coupon.', 'danger');
    }
  };

  const freeThreshold = Number(settings.free_shipping_threshold || 999);
  const shipFee = Number(settings.shipping_fee || 60);
  const afterDiscount = Math.max(0, subtotal - couponDiscount);
  const shipping = afterDiscount <= 0 || afterDiscount >= freeThreshold ? 0 : shipFee;
  const totalAmount = Math.max(0, afterDiscount + shipping);

  const handleSelectSavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      full_name: addr.full_name,
      mobile: addr.mobile,
      house_no: addr.house_no,
      street: addr.street,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      pin_code: addr.pin_code,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.payment_method === 'UPI_ONLINE' && !form.upi_transaction_id.trim()) {
      setErrorMsg('Please enter your UPI Reference / UTR ID after completing UPI payment, or switch to Cash on Delivery.');
      return;
    }

    setPlacing(true);
    try {
      const itemsSnapshot = [...itemsToOrder];
      const payload = {
        ...form,
        buy_now: buyNowItem
          ? {
              product_id: buyNowItem.product_id,
              variant_id: buyNowItem.variant_id,
              quantity: buyNowItem.quantity,
            }
          : null,
      };
      const res = await api.post('/api/orders', payload);
      setConfirmedSnapshot({
        items: itemsSnapshot,
        customer: { ...form },
      });
      setConfirmedOrder(res.data?.data);
      if (!buyNowItem) {
        await refreshCart();
      }
      showToast('Order placed successfully!');
    } catch (err) {
      const errs = err.response?.data?.errors;
      const firstErr = errs ? Object.values(errs)[0] : null;
      setErrorMsg(firstErr || err.response?.data?.message || 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    const c = confirmedSnapshot?.customer || form;
    const itemLines = (confirmedSnapshot?.items || [])
      .map(
        (it) =>
          `• ${it.name} (${it.product_code}${it.variant_label ? `, ${it.variant_label}` : ''}) x ${it.quantity} = ${formatINR(
            Number(it.unit_price) * Number(it.quantity)
          )}`
      )
      .join('\n');
    const waOrderUrl = buildWhatsAppUrl(
      settings.whatsapp_number,
      `Namaskaram MelliYaal Boutique! I placed Order *${confirmedOrder.order_number}*.\n\n*Items:*\n${itemLines}\n\n*Total:* ${formatINR(
        confirmedOrder.total_amount
      )}\n*Mode:* ${formatPaymentMethodLabel(confirmedOrder.payment_method)}\n\n*Delivery Address:*\n${c.full_name} (${c.mobile})\n${c.house_no}, ${c.street}, ${c.city}, ${c.district}, ${c.state} - ${c.pin_code}`
    );

    return (
      <div className="container py-5">
        <div className="boutique-panel p-4 p-md-5 mx-auto text-center" style={{ maxWidth: '620px' }}>
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
            style={{ width: '72px', height: '72px', backgroundColor: '#EAF5EE', color: 'var(--my-success)' }}
          >
            <CheckCircle2 size={38} />
          </div>
          <span className="section-eyebrow">THANK YOU FOR SHOPPING WITH MELLIYAAL BOUTIQUE</span>
          <h2 className="font-serif-luxury fw-bold mb-2">Your Order is Confirmed!</h2>
          <p className="text-muted small mb-4">
            Send your order confirmation on WhatsApp so our boutique team can verify availability, share live photos, and confirm dispatch.
          </p>

          <div className="p-3 rounded-3 border mb-4 text-start" style={{ backgroundColor: 'var(--my-ivory)' }}>
            <div className="d-flex justify-content-between py-1">
              <span className="text-muted small">Order ID</span>
              <strong className="text-dark">{confirmedOrder.order_number}</strong>
            </div>
            <div className="d-flex justify-content-between py-1">
              <span className="text-muted small">Total Amount</span>
              <strong>{formatINR(confirmedOrder.total_amount)}</strong>
            </div>
            <div className="d-flex justify-content-between py-1">
              <span className="text-muted small">Order Mode</span>
              <span>{formatPaymentMethodLabel(confirmedOrder.payment_method)}</span>
            </div>
            <div className="d-flex justify-content-between py-1">
              <span className="text-muted small">Status</span>
              <span className="badge bg-warning-subtle text-dark">{confirmedOrder.order_status}</span>
            </div>
          </div>

          <div className="d-flex flex-wrap justify-content-center gap-2">
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp-luxury px-4"
            >
              <WhatsAppGlyph size={18} /> Send Order on WhatsApp
            </a>
            {customer && (
              <Link to="/account" className="btn btn-brown px-4">
                Track My Order
              </Link>
            )}
            <Link to="/shop" className="btn btn-outline-brown px-4">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (itemsToOrder.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h3 className="font-serif-luxury fw-bold mb-2">Nothing to Checkout Yet</h3>
        <Link to="/shop" className="btn btn-gold mt-2">
          Browse Jewellery
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <div className="mb-4">
        <span className="section-eyebrow">SECURE BOUTIQUE CHECKOUT</span>
        <h1 className="font-serif-luxury fw-bold mb-0">Delivery & Payment</h1>
      </div>

      {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          <div className="col-lg-7">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div className="boutique-panel p-3 p-md-4 mb-4">
                <h6 className="fw-bold mb-2">Quick-Fill From Saved Addresses</h6>
                <div className="d-flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      className="btn btn-outline-brown btn-sm text-start"
                      onClick={() => handleSelectSavedAddress(addr)}
                    >
                      <strong>{addr.label}:</strong> {addr.house_no}, {addr.city} - {addr.pin_code}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Details */}
            <div className="boutique-panel p-4 mb-4">
              <h4 className="font-serif-luxury fw-bold mb-3">Customer & Shipping Address</h4>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Mobile Number (10 digits) *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    className="form-control"
                    placeholder="9876543210"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Email Address (Optional)</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="Optional — only if you want email updates"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-semibold">House / Door Number *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.house_no}
                    onChange={(e) => setForm({ ...form, house_no: e.target.value })}
                  />
                </div>
                <div className="col-md-7">
                  <label className="form-label small fw-semibold">Street / Area *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.street}
                    onChange={(e) => setForm({ ...form, street: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">City / Town *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">District *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                  />
                </div>
                <div className="col-md-7">
                  <label className="form-label small fw-semibold">State *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                  />
                </div>
                <div className="col-md-5">
                  <label className="form-label small fw-semibold">PIN Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    className="form-control"
                    placeholder="600001"
                    value={form.pin_code}
                    onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Delivery Notes (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Landmark or gift wrapping note"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
                {customer && (
                  <div className="col-12">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="saveAddr"
                        checked={form.save_address}
                        onChange={(e) => setForm({ ...form, save_address: e.target.checked })}
                      />
                      <label className="form-check-label small" htmlFor="saveAddr">
                        Save this address to my account
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order & Payment Options */}
            <div className="boutique-panel p-4">
              <h4 className="font-serif-luxury fw-bold mb-3">Order Confirmation Method</h4>
              <div className="d-flex flex-column gap-3">
                <label
                  className={`p-3 rounded-3 border d-flex align-items-start gap-3 cursor-pointer ${
                    form.payment_method === 'WHATSAPP' ? 'border-warning bg-light' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    className="form-check-input mt-1"
                    checked={form.payment_method === 'WHATSAPP'}
                    onChange={() => setForm({ ...form, payment_method: 'WHATSAPP' })}
                  />
                  <div>
                    <div className="fw-bold d-flex align-items-center gap-2">
                      <WhatsAppGlyph size={17} className="text-success" /> Order via WhatsApp (Recommended)
                    </div>
                    <div className="small text-muted">
                      Your order is saved with a unique Order ID, and you can confirm directly with our boutique on WhatsApp (GPay / PhonePe / Cash).
                    </div>
                  </div>
                </label>

                {settings.cod_enabled !== '0' && (
                  <label
                    className={`p-3 rounded-3 border d-flex align-items-start gap-3 cursor-pointer ${
                      form.payment_method === 'COD' ? 'border-warning bg-light' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      className="form-check-input mt-1"
                      checked={form.payment_method === 'COD'}
                      onChange={() => setForm({ ...form, payment_method: 'COD' })}
                    />
                    <div>
                      <div className="fw-bold d-flex align-items-center gap-2">
                        <Truck size={17} /> Cash on Delivery (COD)
                      </div>
                      <div className="small text-muted">
                        Pay securely in cash or UPI upon doorstep delivery across India.
                      </div>
                    </div>
                  </label>
                )}

                {settings.upi_enabled === '1' && (
                  <label
                    className={`p-3 rounded-3 border d-flex align-items-start gap-3 cursor-pointer ${
                      form.payment_method === 'UPI_ONLINE' ? 'border-warning bg-light' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      className="form-check-input mt-1"
                      checked={form.payment_method === 'UPI_ONLINE'}
                      onChange={() => setForm({ ...form, payment_method: 'UPI_ONLINE' })}
                    />
                    <div className="w-100">
                      <div className="fw-bold d-flex align-items-center gap-2">
                        <Smartphone size={17} /> UPI / Online Payment (GPay, PhonePe, Paytm, BHIM)
                      </div>
                      <div className="small text-muted mb-2">
                        Pay directly via UPI ID <strong>{settings.upi_id || 'melliyalboutique@okaxis'}</strong> (Mode:{' '}
                        {settings.payment_gateway_mode || 'upi_intent_demo'}).
                      </div>

                      {form.payment_method === 'UPI_ONLINE' && (
                        <div className="p-3 rounded-3 bg-white border mt-2">
                          <div className="small mb-2">
                            Pay <strong>{formatINR(totalAmount)}</strong> to UPI ID{' '}
                            <code className="text-dark fw-bold">{settings.upi_id || 'melliyalboutique@okaxis'}</code> and enter the 12-digit UTR / Reference ID below:
                          </div>
                          <div className="input-group input-group-sm">
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Enter UPI Transaction / UTR ID"
                              value={form.upi_transaction_id}
                              onChange={(e) => setForm({ ...form, upi_transaction_id: e.target.value })}
                            />
                            <button
                              type="button"
                              className="btn btn-outline-brown"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  upi_transaction_id: 'UPI' + Date.now().toString().slice(-10),
                                })
                              }
                            >
                              <CreditCard size={14} className="me-1" /> Simulate Test UPI
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="col-lg-5">
            <div className="boutique-panel p-4 sticky-lg-top" style={{ top: '92px' }}>
              <h4 className="font-serif-luxury fw-bold mb-3">Order Review</h4>

              <div className="d-flex flex-column gap-3 mb-3 pb-3 border-bottom">
                {itemsToOrder.map((item, i) => (
                  <div key={i} className="d-flex align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={resolveMediaUrl(item.image_url)}
                        alt={item.name}
                        className="rounded border"
                        style={{ width: '54px', height: '54px', objectFit: 'cover' }}
                      />
                      <div>
                        <div className="small fw-semibold">{item.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {item.product_code} {item.variant_label ? `• ${item.variant_label}` : ''} × {item.quantity}
                        </div>
                      </div>
                    </div>
                    <span className="small fw-bold">
                      {formatINR(Number(item.unit_price) * Number(item.quantity))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="input-group input-group-sm mb-3">
                <input
                  type="text"
                  className="form-control text-uppercase"
                  placeholder="Coupon code"
                  value={form.coupon_code}
                  onChange={(e) => setForm({ ...form, coupon_code: e.target.value })}
                />
                <button type="button" className="btn btn-outline-brown" onClick={applyCoupon}>
                  Apply
                </button>
              </div>

              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="d-flex justify-content-between text-success">
                    <span>Coupon Discount</span>
                    <span>-{formatINR(couponDiscount)}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Shipping</span>
                  <span>{shipping === 0 ? 'FREE' : formatINR(shipping)}</span>
                </div>
                <div className="d-flex justify-content-between fs-5 fw-bold border-top pt-2 mt-1">
                  <span>Payable Total</span>
                  <span>{formatINR(totalAmount)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-gold w-100 mt-4 py-2 d-flex align-items-center justify-content-center gap-2"
                disabled={placing}
              >
                <Lock size={16} />
                {placing ? 'Placing Order...' : `Place Order (${formatINR(totalAmount)})`}
              </button>

              <div className="text-center small text-muted mt-3 d-flex align-items-center justify-content-center gap-1">
                <ShieldCheck size={15} /> Encrypted Checkout • Authentic MelliYaal Boutique
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
