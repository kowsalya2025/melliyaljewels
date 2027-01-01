import React from 'react';
import { Link } from 'react-router-dom';
import { Ruler, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatWhatsAppDisplay } from '../services/api';
import SeoHead from '../components/SeoHead';

export default function DeliveryReturnsPage() {
  const { siteConfig } = useStore();
  const settings = siteConfig?.settings || {};
  const shipFee = settings.shipping_fee || '60';
  const freeThreshold = settings.free_shipping_threshold || '999';
  const waDisplay = formatWhatsAppDisplay(settings.whatsapp_number || '918526855565');

  return (
    <div className="container py-4 py-lg-5">
      <SeoHead
        title="Delivery, COD & Returns Policy"
        description="Pan-India delivery rates, 1–2 day dispatch timeline, Cash on Delivery verification, bangle size guide (2.2–2.8), and unboxing-video exchange policy at MelliYaal Boutique."
        path="/delivery-returns"
      />
      <div className="boutique-panel p-4 p-md-5 mx-auto" style={{ maxWidth: '880px' }}>
        <div className="text-center mb-4">
          <span className="section-eyebrow">TRANSPARENT BOUTIQUE POLICIES</span>
          <h1 className="font-serif-luxury fw-bold mb-2">Delivery, COD & Returns</h1>
          <div className="gold-divider" />
          <p className="small text-muted mb-0">
            Clear shipping rates, dispatch timelines, and exchange guidelines for every MelliYaal Boutique order.
          </p>
        </div>

        <div className="row g-4">
          <div className="col-md-6">
            <div className="p-3 p-md-4 rounded-3 border h-100" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <Truck size={18} style={{ color: 'var(--my-gold-dark)' }} />
                <h5 className="font-serif-luxury fw-bold mb-0">Shipping & Delivery</h5>
              </div>
              <ul className="small text-muted mb-0 ps-3 d-flex flex-column gap-2">
                <li>
                  <strong>Delivery Charge:</strong> ₹{shipFee} flat Pan-India shipping;{' '}
                  <strong>FREE delivery</strong> on orders above ₹{freeThreshold}.
                </li>
                <li>
                  <strong>Dispatch Time:</strong> Orders are packed and dispatched within{' '}
                  <strong>1–2 working days</strong> after confirmation.
                </li>
                <li>
                  <strong>Estimated Arrival:</strong> 3–5 working days within Tamil Nadu; 5–7 working days for other states.
                </li>
              </ul>
            </div>
          </div>

          <div className="col-md-6">
            <div className="p-3 p-md-4 rounded-3 border h-100" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <Wallet size={18} style={{ color: 'var(--my-gold-dark)' }} />
                <h5 className="font-serif-luxury fw-bold mb-0">Payment & COD Terms</h5>
              </div>
              <ul className="small text-muted mb-0 ps-3 d-flex flex-column gap-2">
                <li>
                  <strong>WhatsApp Order (Prepaid):</strong> Confirm on WhatsApp ({waDisplay}) via UPI / GPay / PhonePe before dispatch.
                </li>
                <li>
                  <strong>Cash on Delivery (COD):</strong> Available across serviceable PIN codes. Please keep your phone reachable — we confirm address & order details via call/WhatsApp before packing COD parcels.
                </li>
              </ul>
            </div>
          </div>

          <div className="col-md-6">
            <div className="p-3 p-md-4 rounded-3 border h-100" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <ShieldCheck size={18} style={{ color: 'var(--my-gold-dark)' }} />
                <h5 className="font-serif-luxury fw-bold mb-0">Returns & Exchanges</h5>
              </div>
              <ul className="small text-muted mb-0 ps-3 d-flex flex-column gap-2">
                <li>
                  <strong>Damaged or Wrong Item:</strong> Eligible for a free replacement or full refund. Please share a{' '}
                  <strong>360-degree uncut parcel unboxing video</strong> on WhatsApp within <strong>24 hours</strong> of delivery.
                </li>
                <li>
                  <strong>Size / Colour Care:</strong> Please verify your bangle size before ordering. Used items or requests without an unboxing video cannot be accepted for hygiene and craft safety.
                </li>
              </ul>
            </div>
          </div>

          <div className="col-md-6">
            <div className="p-3 p-md-4 rounded-3 border h-100" style={{ backgroundColor: 'var(--my-ivory)' }}>
              <div className="d-flex align-items-center gap-2 mb-2">
                <Ruler size={18} style={{ color: 'var(--my-gold-dark)' }} />
                <h5 className="font-serif-luxury fw-bold mb-0">Indian Bangle Size Guide</h5>
              </div>
              <p className="small text-muted mb-2">
                Measure the inside diameter of a bangle you already wear comfortably with a ruler:
              </p>
              <div className="row g-2 small text-center">
                {[
                  { size: '2.2', mm: '54 mm' },
                  { size: '2.4', mm: '57 mm' },
                  { size: '2.6', mm: '60 mm' },
                  { size: '2.8', mm: '64 mm' },
                ].map((s) => (
                  <div key={s.size} className="col-3">
                    <div className="bg-white border rounded-2 py-2">
                      <div className="fw-bold">{s.size}</div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        {s.mm}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-4 pt-2 d-flex flex-wrap justify-content-center gap-2">
          <Link to="/shop" className="btn btn-gold px-4">
            Browse Bangles
          </Link>
          <Link to="/contact" className="btn btn-outline-brown px-4">
            Contact Us for Size Help
          </Link>
        </div>
      </div>
    </div>
  );
}
