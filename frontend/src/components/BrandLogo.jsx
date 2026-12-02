import React from 'react';
import melliyalLogo from '../assets/melliyal-logo.png';

/**
 * Official MelliYal Boutique Brand Identity.
 * Renders the preserved circular gold & Tamil lettering logo alongside clean boutique typography.
 */
export default function BrandLogo({ variant = 'light', height = 56, showTagline = true }) {
  const isDarkBg = variant === 'dark';

  return (
    <div className="d-inline-flex align-items-center gap-2">
      <img
        src={melliyalLogo}
        alt="MelliYal Boutique — மெல்லியல் Boutique"
        className="brand-logo-img flex-shrink-0"
        style={{
          height: `${height}px`,
          width: `${height}px`,
          objectFit: 'contain',
          borderRadius: '50%',
          boxShadow: '0 3px 12px rgba(73, 53, 31, 0.16)',
        }}
      />
      <div className="text-start lh-1 min-w-0">
        <div
          className="brand-wordmark-tamil"
          style={{
            fontSize: height < 48 ? '0.68rem' : height >= 76 ? '0.84rem' : '0.78rem',
            color: isDarkBg ? '#DFC686' : '#A68438',
            fontWeight: 600,
            letterSpacing: '0.03em',
          }}
        >
          மெல்லியல் Boutique
        </div>
        <div
          className="font-serif-luxury fw-bold brand-wordmark-title"
          style={{
            fontSize: height < 48 ? '1.15rem' : height >= 76 ? '1.62rem' : '1.42rem',
            color: isDarkBg ? '#F8F3E9' : '#49351F',
            lineHeight: 1.08,
          }}
        >
          MelliYal Boutique
        </div>
        {showTagline && (
          <div
            className="brand-tagline-sub"
            style={{
              fontSize: '0.58rem',
              letterSpacing: '0.15em',
              color: isDarkBg ? '#E9DDC8' : '#725A40',
              fontWeight: 600,
              marginTop: '2px',
            }}
          >
            ALL JEWELS. ONE PLACE. YOU.
          </div>
        )}
      </div>
    </div>
  );
}
