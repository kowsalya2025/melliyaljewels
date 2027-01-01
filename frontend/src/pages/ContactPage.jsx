import React, { useState } from 'react';
import { Instagram, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { buildWhatsAppUrl, formatWhatsAppDisplay } from '../services/api';
import { useStore } from '../context/StoreContext';
import { WhatsAppGlyph } from '../components/WhatsAppConcierge';
import SeoHead from '../components/SeoHead';

export default function ContactPage() {
  const { siteConfig, showToast } = useStore();
  const settings = siteConfig?.settings || {};

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post('/api/contact', form);
      showToast(res.data?.message || 'Message sent!');
      setForm({ name: '', email: '', mobile: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to send message.', 'danger');
    } finally {
      setSending(false);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    'Namaskaram MelliYaal Boutique! I would like to enquire about your jewellery collection.'
  );
  const waDisplay = formatWhatsAppDisplay(settings.whatsapp_number);

  return (
    <div className="container py-4 py-lg-5">
      <SeoHead
        title="Contact & WhatsApp Support"
        description="Call or WhatsApp MelliYaal Boutique (மெல்லியாழ்) in Paramathi Velur, Namakkal for bangle size guidance, bridal bulk orders, and dispatch tracking."
        path="/contact"
      />
      <div className="text-center mb-5">
        <span className="section-eyebrow">PERSONAL STYLING & SUPPORT</span>
        <h1 className="font-serif-luxury fw-bold mb-2">Contact {settings.business_name || 'MelliYaal Boutique'}</h1>
        <p className="text-muted small mx-auto" style={{ maxWidth: '580px' }}>
          Need help picking your bangle size, matching bridal jewellery with your saree, or tracking an order? Reach out to our boutique team directly.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="boutique-panel p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h4 className="font-serif-luxury fw-bold mb-4">Boutique Details</h4>
              <div className="d-flex flex-column gap-3 small">
                {settings.contact_phone && (
                  <div className="d-flex gap-3">
                    <Phone size={18} style={{ color: 'var(--my-gold-dark)' }} />
                    <div>
                      <div className="fw-bold">Call Support</div>
                      <div className="text-muted">{settings.contact_phone}</div>
                    </div>
                  </div>
                )}
                {waDisplay && (
                  <div className="d-flex gap-3">
                    <WhatsAppGlyph size={18} className="text-success flex-shrink-0 mt-1" />
                    <div>
                      <div className="fw-bold">WhatsApp Orders & Enquiry</div>
                      <div className="text-muted">{waDisplay}</div>
                    </div>
                  </div>
                )}
                {settings.contact_email && (
                  <div className="d-flex gap-3">
                    <Mail size={18} style={{ color: 'var(--my-gold-dark)' }} />
                    <div>
                      <div className="fw-bold">Email</div>
                      <div className="text-muted">{settings.contact_email}</div>
                    </div>
                  </div>
                )}
                {settings.business_address && (
                  <div className="d-flex gap-3">
                    <MapPin size={18} style={{ color: 'var(--my-gold-dark)' }} className="flex-shrink-0 mt-1" />
                    <div>
                      <div className="fw-bold">Boutique Location</div>
                      <div className="text-muted">{settings.business_address}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="d-flex flex-column gap-2 mt-4 pt-3 border-top">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp-luxury"
              >
                <WhatsAppGlyph size={18} /> Chat on WhatsApp
              </a>
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline-brown d-flex align-items-center justify-content-center gap-2"
                >
                  <Instagram size={17} /> Follow {settings.instagram_handle || '@melliyaal.boutique'}
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="boutique-panel p-4">
            <h4 className="font-serif-luxury fw-bold mb-3">Send Us a Message</h4>
            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Your Name *</label>
                <input
                  required
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Email Address *</label>
                <input
                  type="email"
                  required
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Mobile / WhatsApp</label>
                <input
                  type="tel"
                  maxLength={10}
                  className="form-control"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Subject *</label>
                <input
                  required
                  className="form-control"
                  placeholder="e.g. Bridal Bangle Size Help"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Message *</label>
                <textarea
                  required
                  rows={4}
                  className="form-control"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </div>
              <div className="col-12 d-flex flex-wrap gap-2">
                <button type="submit" className="btn btn-brown px-4 d-inline-flex align-items-center gap-2" disabled={sending}>
                  <Send size={16} /> {sending ? 'Sending...' : 'Submit Enquiry'}
                </button>
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsapp_number,
                    `Namaskaram MelliYaal Boutique!\nName: ${form.name || '-'}\nMobile: ${form.mobile || '-'}\nSubject: ${
                      form.subject || 'Jewellery Enquiry'
                    }\nMessage: ${form.message || 'Hi, I would like to know more about your jewellery collection.'}`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp-luxury px-4"
                >
                  <WhatsAppGlyph size={16} /> Send via WhatsApp
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
