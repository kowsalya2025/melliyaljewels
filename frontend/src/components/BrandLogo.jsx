import React from 'react';
import melliyalLogo from '../assets/melliyal-logo.png';

/**
 * Official MelliYaal Boutique Brand Logo.
 * Renders only the preserved circular gold & Tamil lettering logo emblem.
 */
export default function BrandLogo({ height = 64 }) {
  return (
    <div className="d-inline-flex align-items-center">
      <img
        src={melliyalLogo}
        alt="MelliYaal Boutique — மெல்லியாழ்"
        className="brand-logo-img flex-shrink-0"
        style={{
          height: `${height}px`,
          width: `${height}px`,
          objectFit: 'contain',
          borderRadius: '50%',
          boxShadow: '0 3px 12px rgba(73, 53, 31, 0.16)',
        }}
      />
    </div>
  );
}
