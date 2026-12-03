import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../services/api';
import BrandLogo from './BrandLogo';

const QUICK_TOPICS = [
  {
    label: 'Bridal & Festive Sets',
    message: 'Namaskaram MelliYal Boutique! I would love styling & pricing details for bridal/festive jewellery sets.',
  },
  {
    label: 'Bangle Size Guide',
    message: 'Namaskaram MelliYal Boutique! Could you help me pick the right bangle size before ordering?',
  },
  {
    label: 'Live Photos / Video',
    message: 'Namaskaram MelliYal Boutique! Could you share live photos or a short video of your antique gold pieces?',
  },
  {
    label: 'Order & Dispatch Help',
    message: 'Namaskaram MelliYal Boutique! I need an update regarding my order and delivery timeline.',
  },
];

export function WhatsAppGlyph({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.98.58 3.91 1.67 5.56L2 22l4.55-1.64a9.98 9.98 0 0 0 5.49 1.64h.01c5.53 0 10.02-4.49 10.02-10.02C22.07 6.49 17.57 2 12.04 2Zm5.82 14.23c-.24.69-1.42 1.32-1.97 1.4-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.29-5.07-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.38.79-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.6.84 2.06.91 2.21.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.69-.15.28.1 1.78.84 2.08.99.31.15.51.23.59.35.08.13.08.73-.16 1.42Z" />
    </svg>
  );
}

export default function WhatsAppConcierge() {
  const { siteConfig } = useStore();
  const settings = siteConfig?.settings || {};
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const sendMessage = (e) => {
    e.preventDefault();
    const text =
      note.trim() ||
      'Namaskaram MelliYal Boutique! I would like to enquire about your jewellery collection.';
    const url = buildWhatsAppUrl(settings.whatsapp_number, text);
    window.open(url, '_blank', 'noopener,noreferrer');
    setNote('');
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="wa-concierge-anchor no-print">
      {open && (
        <div
          className="wa-concierge-card"
          role="dialog"
          aria-label="MelliYal WhatsApp Boutique Concierge"
        >
          <div className="wa-concierge-head">
            <div className="d-flex align-items-center gap-2 min-w-0">
              <div className="wa-concierge-crest flex-shrink-0">
                <BrandLogo height={34} />
              </div>
              <div className="min-w-0">
                <div className="d-flex align-items-center gap-2">
                  <span className="font-serif-luxury fw-bold text-white text-truncate" style={{ fontSize: '0.96rem' }}>
                    MelliYal Stylist Desk
                  </span>
                </div>
                <div className="d-flex align-items-center gap-1" style={{ fontSize: '0.72rem', color: '#EED9AC' }}>
                  <span className="wa-live-dot" />
                  <span>Online on WhatsApp • Fast boutique reply</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="wa-concierge-close"
              aria-label="Close concierge"
              onClick={() => setOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          <div className="wa-concierge-body">
            <div className="wa-greeting-bubble">
              <div className="d-flex align-items-center gap-1 mb-1" style={{ color: 'var(--my-gold-dark)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em' }}>
                <Sparkles size={12} /> BOUTIQUE CONCIERGE
              </div>
              <p className="mb-0 small" style={{ color: 'var(--my-brown)', lineHeight: 1.45 }}>
                Namaskaram! Need live jewellery videos, bridal matching, or bangle size help? Choose a quick topic or message us directly.
              </p>
            </div>

            <div className="wa-topic-grid">
              {QUICK_TOPICS.map((topic) => (
                <a
                  key={topic.label}
                  href={buildWhatsAppUrl(settings.whatsapp_number, topic.message)}
                  target="_blank"
                  rel="noreferrer"
                  className="wa-topic-chip"
                  onClick={() => setOpen(false)}
                >
                  <span>{topic.label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>

            <form onSubmit={sendMessage} className="wa-concierge-form">
              <input
                type="text"
                className="form-control form-control-sm wa-concierge-input"
                placeholder="Ask about a product, price or size..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button type="submit" className="btn btn-whatsapp-luxury btn-sm px-3 flex-shrink-0" title="Start WhatsApp Chat">
                <Send size={14} />
                <span className="d-none d-sm-inline">Chat</span>
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`wa-concierge-trigger ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-label="Open WhatsApp Jewellery Concierge"
        title="Enquire or Order on WhatsApp"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="wa-trigger-medallion">
          <WhatsAppGlyph size={20} />
          <span className="wa-live-dot wa-trigger-dot" />
        </span>
        <span className="wa-trigger-copy d-none d-sm-flex flex-column text-start">
          <span className="wa-trigger-eyebrow">Boutique Concierge</span>
          <span className="wa-trigger-label">WhatsApp Enquiry</span>
        </span>
      </button>
    </div>
  );
}
