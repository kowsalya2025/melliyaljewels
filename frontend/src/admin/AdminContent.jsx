import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import api, { compressImageForUpload, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminContent() {
  const { refreshSiteConfig, showToast } = useStore();
  const [settings, setSettings] = useState({});
  const [banners, setBanners] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [messages, setMessages] = useState([]);

  const [bannerForm, setBannerForm] = useState({
    id: null,
    title: '',
    subtitle: '',
    badge_text: '',
    cta_text: 'Shop Now',
    cta_link: '/shop',
    placement: 'hero',
    sort_order: 1,
    is_active: true,
    image_url: '',
  });
  const [bannerFile, setBannerFile] = useState(null);
  const [revForm, setRevForm] = useState({ customer_name: '', location: 'Chennai, Tamil Nadu', rating: 5, comment: '' });

  const load = async () => {
    try {
      const res = await api.get('/api/admin/content');
      const d = res.data?.data || {};
      setSettings(d.settings || {});
      setBanners(d.banners || []);
      setTestimonials(d.testimonials || []);
      setMessages(d.messages || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put('/api/admin/settings', settings);
      await refreshSiteConfig();
      showToast('Website settings & content saved!');
    } catch {
      showToast('Failed to save settings.', 'danger');
    }
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      if (bannerForm.id) fd.append('id', String(bannerForm.id));
      fd.append('title', bannerForm.title);
      fd.append('subtitle', bannerForm.subtitle);
      fd.append('badge_text', bannerForm.badge_text);
      fd.append('cta_text', bannerForm.cta_text);
      fd.append('cta_link', bannerForm.cta_link);
      fd.append('placement', bannerForm.placement);
      fd.append('sort_order', String(bannerForm.sort_order));
      fd.append('is_active', bannerForm.is_active ? '1' : '0');
      if (bannerForm.image_url) fd.append('image_url', bannerForm.image_url);
      if (bannerFile) {
        const preparedBanner = await compressImageForUpload(bannerFile);
        fd.append('image', preparedBanner);
      }

      await api.post('/api/admin/banners', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBannerForm({
        id: null,
        title: '',
        subtitle: '',
        badge_text: '',
        cta_text: 'Shop Now',
        cta_link: '/shop',
        placement: 'hero',
        sort_order: 1,
        is_active: true,
        image_url: '',
      });
      setBannerFile(null);
      await Promise.all([load(), refreshSiteConfig()]);
      showToast('Banner saved!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save banner.', 'danger');
    }
  };

  const deleteBanner = async (id) => {
    await api.delete(`/api/admin/banners/${id}`);
    await Promise.all([load(), refreshSiteConfig()]);
    showToast('Banner removed');
  };

  const addTestimonial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/testimonials', revForm);
      setRevForm({ customer_name: '', location: 'Chennai, Tamil Nadu', rating: 5, comment: '' });
      await Promise.all([load(), refreshSiteConfig()]);
      showToast('Testimonial added');
    } catch {
      showToast('Failed to add testimonial', 'danger');
    }
  };

  const deleteTestimonial = async (id) => {
    await api.delete(`/api/admin/testimonials/${id}`);
    await Promise.all([load(), refreshSiteConfig()]);
    showToast('Testimonial deleted');
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h2 className="font-serif-luxury fw-bold mb-0">Website Content & Store Settings</h2>
        <p className="small text-muted mb-0">
          Update promotional messages, banners, About Us story, contact details, social links, shipping fees, and UPI gateway without touching code.
        </p>
      </div>

      {/* Global Settings Form */}
      <form onSubmit={saveSettings} className="boutique-panel p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="font-serif-luxury fw-bold mb-0">Promotions, Contact, Shipping & Payment Config</h5>
          <button type="submit" className="btn btn-gold btn-sm d-flex align-items-center gap-1">
            <Save size={15} /> Save All Settings
          </button>
        </div>

        <div className="row g-3 small">
          <div className="col-md-9">
            <label className="form-label fw-semibold">Homepage Announcement Bar Message</label>
            <input
              className="form-control"
              value={settings.announcement_text || ''}
              onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Show Announcement Bar</label>
            <select
              className="form-select"
              value={settings.announcement_active || '1'}
              onChange={(e) => setSettings({ ...settings, announcement_active: e.target.value })}
            >
              <option value="1">Visible</option>
              <option value="0">Hidden</option>
            </select>
          </div>

          <div className="col-md-4">
            <label className="form-label fw-semibold">Contact Phone</label>
            <input
              className="form-control"
              value={settings.contact_phone || ''}
              onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">WhatsApp Number (with country code)</label>
            <input
              className="form-control"
              value={settings.whatsapp_number || ''}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Support Email</label>
            <input
              className="form-control"
              value={settings.contact_email || ''}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
            />
          </div>

          <div className="col-md-8">
            <label className="form-label fw-semibold">Business Address</label>
            <input
              className="form-control"
              value={settings.business_address || ''}
              onChange={(e) => setSettings({ ...settings, business_address: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Instagram URL</label>
            <input
              className="form-control"
              value={settings.instagram_url || ''}
              onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
            />
          </div>

          <div className="col-md-3">
            <label className="form-label fw-semibold">Shipping Charge (₹)</label>
            <input
              type="number"
              className="form-control"
              value={settings.shipping_fee || '60'}
              onChange={(e) => setSettings({ ...settings, shipping_fee: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Free Shipping Above (₹)</label>
            <input
              type="number"
              className="form-control"
              value={settings.free_shipping_threshold || '999'}
              onChange={(e) => setSettings({ ...settings, free_shipping_threshold: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Merchant UPI ID</label>
            <input
              className="form-control"
              value={settings.upi_id || ''}
              onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Payment Gateway Mode</label>
            <select
              className="form-select"
              value={settings.payment_gateway_mode || 'upi_intent_demo'}
              onChange={(e) => setSettings({ ...settings, payment_gateway_mode: e.target.value })}
            >
              <option value="upi_intent_demo">UPI Intent / Direct</option>
              <option value="razorpay_test">Razorpay Test Mode</option>
              <option value="razorpay_live">Razorpay Live Mode</option>
            </select>
          </div>

          <div className="col-md-5">
            <label className="form-label fw-semibold">About Us Heading</label>
            <input
              className="form-control"
              value={settings.about_title || ''}
              onChange={(e) => setSettings({ ...settings, about_title: e.target.value })}
            />
          </div>
          <div className="col-md-7">
            <label className="form-label fw-semibold">Footer Note</label>
            <input
              className="form-control"
              value={settings.footer_note || ''}
              onChange={(e) => setSettings({ ...settings, footer_note: e.target.value })}
            />
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold">About Us Story</label>
            <textarea
              rows={3}
              className="form-control"
              value={settings.about_content || ''}
              onChange={(e) => setSettings({ ...settings, about_content: e.target.value })}
            />
          </div>
        </div>
      </form>

      {/* Banners Manager */}
      <div className="boutique-panel p-4">
        <h5 className="font-serif-luxury fw-bold mb-3">Homepage Banners</h5>
        <div className="row g-3 mb-4">
          {banners.map((b) => (
            <div key={b.id} className="col-md-4">
              <div className="border rounded-3 overflow-hidden bg-light h-100 d-flex flex-column">
                <img
                  src={resolveMediaUrl(b.image_url)}
                  alt={b.title}
                  style={{ height: '140px', width: '100%', objectFit: 'cover' }}
                />
                <div className="p-3 small flex-grow-1 d-flex flex-column justify-content-between">
                  <div>
                    <span className="badge bg-dark mb-1">{b.placement}</span>
                    <div className="fw-bold">{b.title}</div>
                    <div className="text-muted">{b.subtitle}</div>
                  </div>
                  <div className="d-flex gap-2 mt-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-brown flex-grow-1"
                      onClick={() =>
                        setBannerForm({
                          ...b,
                          is_active: Number(b.is_active) === 1,
                        })
                      }
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => deleteBanner(b.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={saveBanner} className="p-3 rounded bg-light border row g-2 small">
          <div className="col-12 fw-bold">
            {bannerForm.id ? 'Edit Banner' : 'Add New Banner'}
          </div>
          <div className="col-md-4">
            <input
              required
              className="form-control form-control-sm"
              placeholder="Banner Title"
              value={bannerForm.title}
              onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <input
              className="form-control form-control-sm"
              placeholder="Subtitle"
              value={bannerForm.subtitle}
              onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
            />
          </div>
          <div className="col-md-2">
            <select
              className="form-select form-select-sm"
              value={bannerForm.placement}
              onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
            >
              <option value="hero">Hero</option>
              <option value="promo">Promo</option>
              <option value="collection">Collection</option>
            </select>
          </div>
          <div className="col-md-2">
            <input
              className="form-control form-control-sm"
              placeholder="CTA Link (/shop)"
              value={bannerForm.cta_link}
              onChange={(e) => setBannerForm({ ...bannerForm, cta_link: e.target.value })}
            />
          </div>
          <div className="col-md-5">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-control form-control-sm"
              onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="col-md-4">
            <input
              className="form-control form-control-sm"
              placeholder="Badge Text (e.g. FESTIVE EDIT)"
              value={bannerForm.badge_text}
              onChange={(e) => setBannerForm({ ...bannerForm, badge_text: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <button type="submit" className="btn btn-brown btn-sm w-100">
              {bannerForm.id ? 'Update Banner' : 'Save Banner'}
            </button>
          </div>
        </form>
      </div>

      {/* Testimonials & Contact Messages */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <h5 className="font-serif-luxury fw-bold mb-3">Customer Testimonials</h5>
            <form onSubmit={addTestimonial} className="row g-2 mb-3 small">
              <div className="col-6">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="Customer Name"
                  value={revForm.customer_name}
                  onChange={(e) => setRevForm({ ...revForm, customer_name: e.target.value })}
                />
              </div>
              <div className="col-6">
                <input
                  className="form-control form-control-sm"
                  placeholder="City, State"
                  value={revForm.location}
                  onChange={(e) => setRevForm({ ...revForm, location: e.target.value })}
                />
              </div>
              <div className="col-9">
                <input
                  required
                  className="form-control form-control-sm"
                  placeholder="Testimonial comment..."
                  value={revForm.comment}
                  onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                />
              </div>
              <div className="col-3">
                <button type="submit" className="btn btn-gold btn-sm w-100">
                  <Plus size={14} /> Add
                </button>
              </div>
            </form>
            <div className="d-flex flex-column gap-2 small">
              {testimonials.map((t) => (
                <div key={t.id} className="p-2 border rounded bg-light d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <strong>{t.customer_name}</strong> ({t.location})
                    <div className="text-muted">“{t.comment}”</div>
                  </div>
                  <button type="button" className="btn btn-sm btn-outline-danger border-0" onClick={() => deleteTestimonial(t.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="boutique-panel p-4 h-100">
            <h5 className="font-serif-luxury fw-bold mb-3">Contact Form Inquiries</h5>
            {messages.length === 0 ? (
              <p className="small text-muted mb-0">No customer messages yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2 small">
                {messages.map((m) => (
                  <div key={m.id} className="p-2 border rounded bg-light">
                    <div className="d-flex justify-content-between">
                      <strong>{m.name}</strong>
                      <span className="text-muted">{new Date(m.created_at).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="text-muted">{m.email} • {m.mobile}</div>
                    <div className="fw-semibold mt-1">{m.subject}</div>
                    <div>{m.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
