import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Sparkles, Tag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../services/api';
import BrandLogo from './BrandLogo';

/**
 * Luxury boutique welcome & festive offer popup (shown once per session).
 */
export default function BoutiqueOfferPopup() {
  const { siteConfig, showToast } = useStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('melliyal_offer_popup_seen')) return;
    const timer = window.setTimeout(() => {
      setOpen(true);
      sessionStorage.setItem('melliyal_offer_popup_seen', '1');
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) return null;

  const settings = siteConfig?.settings || {};
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    'Namaskaram MelliYal Boutique! I saw your festive offer and would like to enquire about your jewellery collection.'
  );

  const copyCode = () => {
    navigator.clipboard?.writeText('MELLIYAL10');
    showToast('Coupon MELLIYAL10 copied!');
  };

  return (
    <div
      className="modal d-block mobile-drawer-backdrop no-print"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(34, 24, 14, 0.56)', zIndex: 1085 }}
      onClick={() => setOpen(false)}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-content border-0 overflow-hidden modal-luxury-pop"
          style={{
            borderRadius: '20px',
            backgroundColor: 'var(--my-ivory)',
            border: '1px solid var(--my-gold)',
            boxShadow: '0 24px 60px rgba(34, 24, 14, 0.32)',
          }}
        >
          <div className="p-4 p-md-5 text-center position-relative">
            <button
              type="button"
              className="icon-btn-boutique position-absolute top-0 end-0 m-3"
              aria-label="Close Offer Popup"
              onClick={() => setOpen(false)}
            >
              <X size={17} />
            </button>

            <div className="mb-3">
              <BrandLogo height={72} />
            </div>

            <span className="section-eyebrow d-inline-flex align-items-center gap-1">
              <Sparkles size={13} /> WELCOME TO MELLIYAL BOUTIQUE
            </span>
            <h3 className="font-serif-luxury fw-bold mb-2">
              Handcrafted South Indian Elegance
            </h3>
            <p className="small text-muted mb-3">
              Enjoy <strong>10% OFF</strong> on orders above ₹799 and <strong>FREE Pan-India Shipping</strong> above ₹{settings.free_shipping_threshold || 999}.
            </p>

            <div
              className="p-3 rounded-3 bg-white border d-flex align-items-center justify-content-between gap-2 mb-4"
              style={{ borderStyle: 'dashed' }}
            >
              <div className="d-flex align-items-center gap-2 small">
                <Tag size={16} style={{ color: 'var(--my-gold-dark)' }} />
                <span>Use Code:</span>
                <strong className="fs-6" style={{ color: 'var(--my-brown)' }}>
                  MELLIYAL10
                </strong>
              </div>
              <button type="button" className="btn btn-outline-gold btn-sm fw-bold" onClick={copyCode}>
                Copy Code
              </button>
            </div>

            <div className="d-flex flex-column flex-sm-row gap-2">
              <Link
                to="/shop"
                className="btn btn-gold flex-grow-1 py-2"
                onClick={() => setOpen(false)}
              >
                Explore Collection
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline-brown flex-grow-1 py-2 d-inline-flex align-items-center justify-content-center gap-2"
              >
                <MessageCircle size={17} /> Enquire on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
