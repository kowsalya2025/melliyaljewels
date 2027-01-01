import React, { useEffect, useRef, useState } from 'react';
import { Plus, Save, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import api, { compressImageForUpload, resolveMediaUrl } from '../services/api';
import { useStore } from '../context/StoreContext';

const EMPTY_BANNER = {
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
};

export default function AdminContent() {
  const { refreshSiteConfig, showToast } = useStore();
  const [settings, setSettings] = useState({});
  const [banners, setBanners] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [messages, setMessages] = useState([]);

  const [bannerForm, setBannerForm] = useState(EMPTY_BANNER);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerFileKey, setBannerFileKey] = useState(0);
  const [savingBanner, setSavingBanner] = useState(false);
  const bannerFormRef = useRef(null);
  const [revForm, setRevForm] = useState({ customer_name: '', location: 'Namakkal, Tamil Nadu', rating: 5, comment: '' });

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

  const resetBannerForm = () => {
    setBannerForm(EMPTY_BANNER);
    setBannerFile(null);
    setBannerFileKey((k) => k + 1);
  };

  const startEditBanner = (b) => {
    setBannerForm({
      id: b.id,
      title: String(b.title || ''),
      subtitle: String(b.subtitle || ''),
      badge_text: String(b.badge_text || ''),
      cta_text: String(b.cta_text || 'Shop Now'),
      cta_link: String(b.cta_link || '/shop'),
      placement: String(b.placement || 'hero'),
      sort_order: Number(b.sort_order ?? 1),
      is_active: Number(b.is_active) === 1,
      image_url: String(b.image_url || ''),
    });
    setBannerFile(null);
    setBannerFileKey((k) => k + 1);
    window.setTimeout(() => {
      bannerFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    setSavingBanner(true);
    try {
      const fd = new FormData();
      if (bannerForm.id) fd.append('id', String(bannerForm.id));
      fd.append('title', String(bannerForm.title || '').trim());
      fd.append('subtitle', String(bannerForm.subtitle || '').trim());
      fd.append('badge_text', String(bannerForm.badge_text || '').trim());
      fd.append('cta_text', String(bannerForm.cta_text || 'Shop Now').trim());
      fd.append('cta_link', String(bannerForm.cta_link || '/shop').trim());
      fd.append('placement', String(bannerForm.placement || 'hero'));
      fd.append('sort_order', String(bannerForm.sort_order ?? 1));
      fd.append('is_active', bannerForm.is_active ? '1' : '0');
      if (bannerForm.image_url) fd.append('image_url', String(bannerForm.image_url));
      if (bannerFile) {
        const preparedBanner = await compressImageForUpload(bannerFile);
        fd.append('image', preparedBanner);
      }

      const res = await api.post('/api/admin/banners', fd);
      resetBannerForm();
      await Promise.all([load(), refreshSiteConfig()]);
      showToast(res.data?.message || (bannerForm.id ? 'Banner updated!' : 'Banner added!'));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save banner.', 'danger');
    } finally {
      setSavingBanner(false);
    }
  };

  const toggleBannerActive = async (b) => {
    try {
      const nextActive = Number(b.is_active) === 1 ? 0 : 1;
      await api.post('/api/admin/banners', {
        id: b.id,
        title: String(b.title || ''),
        subtitle: String(b.subtitle || ''),
        badge_text: String(b.badge_text || ''),
        cta_text: String(b.cta_text || 'Shop Now'),
        cta_link: String(b.cta_link || '/shop'),
        placement: String(b.placement || 'hero'),
        sort_order: Number(b.sort_order ?? 1),
        is_active: nextActive,
        image_url: String(b.image_url || ''),
      });
      await Promise.all([load(), refreshSiteConfig()]);
      showToast(nextActive ? 'Banner shown on storefront.' : 'Banner hidden from storefront.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update banner visibility.', 'danger');
    }
  };

  const deleteBanner = async (id) => {
    if (!window.confirm('Delete this homepage banner?')) return;
    try {
      await api.delete(`/api/admin/banners/${id}`);
      if (Number(bannerForm.id) === Number(id)) resetBannerForm();
      await Promise.all([load(), refreshSiteConfig()]);
      showToast('Banner removed');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete banner.', 'danger');
    }
  };

  const addTestimonial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/testimonials', revForm);
      setRevForm({ customer_name: '', location: 'Namakkal, Tamil Nadu', rating: 5, comment: '' });
      await Promise.all([load(), refreshSiteConfig()]);
      showToast('Testimonial added');
    } catch {
      showToast('Failed to add testimonial', 'danger');
    }
  };

  const deleteTestimonial = async (id) => {
    try {
      await api.delete(`/api/admin/testimonials/${id}`);
      await Promise.all([load(), refreshSiteConfig()]);
      showToast('Testimonial deleted');
    } catch {
      showToast('Failed to delete testimonial.', 'danger');
    }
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

          <div className="col-md-4">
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
              placeholder="https://instagram.com/melliyaal.boutique"
              value={settings.instagram_url || ''}
              onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Instagram Handle</label>
            <input
              className="form-control"
              placeholder="@melliyaal.boutique"
              value={settings.instagram_handle || ''}
              onChange={(e) => setSettings({ ...settings, instagram_handle: e.target.value })}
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
          {banners.map((b) => {
            const isEditingThis = Number(bannerForm.id) === Number(b.id);
            const isVisible = Number(b.is_active) === 1;
            return (
              <div key={b.id} className="col-md-4">
                <div
                  className={`rounded-3 overflow-hidden bg-light h-100 d-flex flex-column ${
                    isEditingThis ? 'border border-2 border-warning shadow-sm' : 'border'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(b.image_url)}
                    alt={b.title}
                    style={{ height: '140px', width: '100%', objectFit: 'cover', opacity: isVisible ? 1 : 0.55 }}
                  />
                  <div className="p-3 small flex-grow-1 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="badge bg-dark">{b.placement}</span>
                        <button
                          type="button"
                          className="btn btn-sm border-0 p-0"
                          onClick={() => toggleBannerActive(b)}
                          title="Toggle visibility on storefront"
                        >
                          {isVisible ? (
                            <span className="text-success small fw-semibold d-flex align-items-center gap-1">
                              <ToggleRight size={17} /> Active
                            </span>
                          ) : (
                            <span className="text-muted small fw-semibold d-flex align-items-center gap-1">
                              <ToggleLeft size={17} /> Hidden
                            </span>
                          )}
                        </button>
                      </div>
                      <div className="fw-bold">{b.title}</div>
                      <div className="text-muted">{b.subtitle}</div>
                    </div>
                    <div className="d-flex gap-2 mt-2">
                      <button
                        type="button"
                        className={`btn btn-sm flex-grow-1 ${isEditingThis ? 'btn-gold' : 'btn-outline-brown'}`}
                        onClick={() => startEditBanner(b)}
                      >
                        {isEditingThis ? 'Editing Below...' : 'Edit'}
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
            );
          })}
        </div>

        <form ref={bannerFormRef} onSubmit={saveBanner} className="p-3 p-md-4 rounded bg-light border row g-3 small">
          <div className="col-12 d-flex justify-content-between align-items-center">
            <span className="fw-bold fs-6">
              {bannerForm.id ? `Edit Banner (${bannerForm.placement})` : 'Add New Banner'}
            </span>
            {bannerForm.id && (
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetBannerForm}>
                Cancel Edit
              </button>
            )}
          </div>
          <div className="col-md-5">
            <label className="form-label fw-semibold mb-1">Banner Title *</label>
            <input
              required
              className="form-control form-control-sm"
              placeholder="e.g. Timeless Grace in Every Detail"
              value={bannerForm.title}
              onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
            />
          </div>
          <div className="col-md-7">
            <label className="form-label fw-semibold mb-1">Subtitle</label>
            <input
              className="form-control form-control-sm"
              placeholder="Short description shown under the title"
              value={bannerForm.subtitle}
              onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold mb-1">Placement</label>
            <select
              className="form-select form-select-sm"
              value={bannerForm.placement}
              onChange={(e) => setBannerForm({ ...bannerForm, placement: e.target.value })}
            >
              <option value="hero">Hero (Top Banner)</option>
              <option value="promo">Promo (Middle Left)</option>
              <option value="collection">Collection (Featured Band)</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold mb-1">Badge Text</label>
            <input
              className="form-control form-control-sm"
              placeholder="e.g. NEW FESTIVE EDIT"
              value={bannerForm.badge_text}
              onChange={(e) => setBannerForm({ ...bannerForm, badge_text: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold mb-1">Button Text</label>
            <input
              className="form-control form-control-sm"
              placeholder="e.g. Shop Bangles"
              value={bannerForm.cta_text}
              onChange={(e) => setBannerForm({ ...bannerForm, cta_text: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label fw-semibold mb-1">Button Link</label>
            <input
              className="form-control form-control-sm"
              placeholder="/shop or /shop?category=bangles"
              value={bannerForm.cta_link}
              onChange={(e) => setBannerForm({ ...bannerForm, cta_link: e.target.value })}
            />
          </div>
          <div className="col-md-5">
            <label className="form-label fw-semibold mb-1">Replace Banner Image (Optional)</label>
            <input
              key={bannerFileKey}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-control form-control-sm"
              onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="col-md-4 d-flex align-items-end pb-1">
            <div className="form-check">
              <input
                type="checkbox"
                id="bannerActiveChk"
                className="form-check-input"
                checked={bannerForm.is_active}
                onChange={(e) => setBannerForm({ ...bannerForm, is_active: e.target.checked })}
              />
              <label htmlFor="bannerActiveChk" className="form-check-label fw-semibold">
                Visible on Storefront
              </label>
            </div>
          </div>
          <div className="col-md-3 d-flex align-items-end">
            <button type="submit" disabled={savingBanner} className="btn btn-brown btn-sm w-100 py-2">
              {savingBanner ? 'Saving Banner...' : bannerForm.id ? 'Update Banner' : 'Save Banner'}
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
