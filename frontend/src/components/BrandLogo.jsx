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
        style={{
          height: `${height}px`,
          width: `${height}px`,
          objectFit: 'contain',
          borderRadius: '50%',
          boxShadow: '0 2px 10px rgba(73, 53, 31, 0.14)',
        }}
      />
      <div className="text-start lh-1">
        <div
          style={{
            fontSize: height < 48 ? '0.68rem' : '0.78rem',
            color: isDarkBg ? '#DFC686' : '#A68438',
            fontWeight: 600,
            letterSpacing: '0.03em',
          }}
        >
          மெல்லியல் Boutique
        </div>
        <div
          className="font-serif-luxury fw-bold"
          style={{
            fontSize: height < 48 ? '1.15rem' : '1.42rem',
            color: isDarkBg ? '#F8F3E9' : '#49351F',
            lineHeight: 1.08,
          }}
        >
          MelliYal Boutique
        </div>
        {showTagline && (
          <div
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
