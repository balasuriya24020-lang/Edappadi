import React, { useState } from 'react';

interface IconProps {
  iconKey: string;
  className?: string;
}

export const CategoryArtIcon: React.FC<IconProps> = ({ iconKey, className = 'w-9 h-9' }) => {
  switch (iconKey) {
    case 'shopping-bag':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="8" y="14" width="32" height="28" rx="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.4" />
          <path d="M16 14V11C16 7.686 19.582 5 24 5C28.418 5 32 7.686 32 11V14" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18" cy="24" r="3" fill="#FACC15" stroke="#15803D" strokeWidth="1.8" />
          <circle cx="30" cy="24" r="3" fill="#FACC15" stroke="#15803D" strokeWidth="1.8" />
          <path d="M18 33H30" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'chips-packet':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M12 8L15 11L18 8L21 11L24 8L27 11L30 8L33 11L36 8V40L33 37L30 40L27 37L24 40L21 37L18 40L15 37L12 40V8Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="7" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
          <path d="M21 24C22.5 22 25.5 22 27 24" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'carrot':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M29 13C31 9 35 7 39 8C38 12 36 16 32 17" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 11C26 8 28 5 31 5" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 14C32 18 33 23 26 30L13 40C10.5 41.5 7.5 38.5 9 36L19 23C25 16 25 14 28 14Z" fill="#FB923C" stroke="#C2410C" strokeWidth="2.2" />
          <path d="M20 24L24 28M15 31L18 34" stroke="#FFEDD5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 14C24 9 27 6 31 6" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 12C20 11 17 8 17 6C21 6 24 9 24 12Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.8" />
          <path d="M24 16C19 13 11 15 11 25C11 35 17 42 22 42C23.5 42 24 41 24 41C24 41 24.5 42 26 42C31 42 37 35 37 25C37 15 29 13 24 16Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="2.2" />
          <path d="M16 22C16 19.5 17.5 18 19.5 18" stroke="#FEE2E2" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'food-plate':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <ellipse cx="24" cy="30" rx="18" ry="10" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.2" />
          <path d="M12 28C12 20 17.5 16 24 16C30.5 16 36 20 36 28H12Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.2" />
          <path d="M19 12C19 9 21 8 21 6M24 11C24 8 26 7 26 5M29 12C29 9 31 8 31 6" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M11 22C8 19 9 11 17 11H31C39 11 40 19 37 22V37C37 39.2 35.2 41 33 41H15C12.8 41 11 39.2 11 37V22Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2.2" />
          <path d="M16 20H32" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="29" r="1.5" fill="#B45309" />
          <circle cx="28" cy="28" r="1.5" fill="#B45309" />
          <circle cx="24" cy="34" r="1.5" fill="#B45309" />
        </svg>
      );
    case 'milk-bottle':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="6" width="12" height="5" rx="2" fill="#15803D" />
          <path d="M19 11H29L33 19V38C33 40.2 31.2 42 29 42H19C16.8 42 15 40.2 15 38V19L19 11Z" fill="#FFFFFF" stroke="#15803D" strokeWidth="2.2" />
          <rect x="16" y="23" width="16" height="10" fill="#FEF08A" stroke="#15803D" strokeWidth="1.6" />
          <path d="M21 28H27" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'juice-bottle':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="19" y="6" width="10" height="4" rx="1.5" fill="#EA580C" />
          <path d="M20 10H28L31 18V39C31 40.7 29.7 42 28 42H20C18.3 42 17 40.7 17 39V18L20 10Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="2.2" />
          <circle cx="24" cy="28" r="4.5" fill="#FB923C" stroke="#FFFFFF" strokeWidth="1.8" />
        </svg>
      );
    case 'indian-sweets':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <ellipse cx="24" cy="36" rx="18" ry="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.2" />
          <circle cx="17" cy="28" r="6.5" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          <circle cx="31" cy="28" r="6.5" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <circle cx="24" cy="18" r="6.5" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
          <circle cx="24" cy="17" r="1.4" fill="#15803D" />
        </svg>
      );
    case 'ice-cream-cone':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M16 24L24 43L32 24H16Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="24" cy="17" r="9" fill="#FCA5A5" stroke="#BE123C" strokeWidth="2.2" />
          <circle cx="24" cy="8" r="2.5" fill="#DC2626" />
        </svg>
      );
    case 'chicken':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M15 29C10 24 12 13 21 11C29 9 36 16 33 24C31 29 25 32 21 31L15 37" fill="#FED7AA" stroke="#C2410C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M17 31L11 37" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="9.5" cy="36.5" r="2.5" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.8" />
          <circle cx="12.5" cy="39.5" r="2.5" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.8" />
        </svg>
      );
    case 'cleaning-products':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M18 11H28L31 15H18V11Z" fill="#15803D" />
          <path d="M21 15H27V19L33 24V39C33 40.7 31.7 42 30 42H18C16.3 42 15 40.7 15 39V24L21 19V15Z" fill="#BBF7D0" stroke="#15803D" strokeWidth="2.2" />
          <path d="M28 13H35M35 13L37 16" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M21 30H27M24 27V33" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'shampoo-bottle':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 7V13M20 7H30" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="16" y="13" width="16" height="29" rx="5" fill="#FEF9C3" stroke="#15803D" strokeWidth="2.2" />
          <path d="M24 22C21.5 25.5 21 28 24 31C27 28 26.5 25.5 24 22Z" fill="#22C55E" />
        </svg>
      );
    case 'notebook-pen':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="8" width="22" height="32" rx="3" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.2" />
          <path d="M15 16H27M15 22H27M15 28H23" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
          <path d="M36 12L40 16L30 38L25 39L26 34L36 12Z" fill="#FACC15" stroke="#A16207" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const TownArtIcon: React.FC<IconProps> = ({ iconKey, className = 'w-8 h-8' }) => {
  switch (iconKey) {
    case 'temple':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M8 34H32V28H8V34Z" fill="#FACC15" stroke="#15803D" strokeWidth="2" />
          <path d="M11 28L13 20H27L29 28H11Z" fill="#DCFCE7" stroke="#15803D" strokeWidth="2" />
          <path d="M14 20L16 12H24L26 20H14Z" fill="#FEF08A" stroke="#15803D" strokeWidth="2" />
          <path d="M18 12L20 6L22 12H18Z" fill="#15803D" />
          <rect x="17" y="28" width="6" height="6" fill="#15803D" />
        </svg>
      );
    case 'river':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <circle cx="29" cy="11" r="4" fill="#FACC15" />
          <path d="M6 22C11 19 15 19 20 22C25 25 29 25 34 22" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 29C11 26 15 26 20 29C25 32 29 32 34 29" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 16L14 10L20 16" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'fort':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M6 34L12 18H28L34 34H6Z" fill="#DCFCE7" stroke="#15803D" strokeWidth="2" />
          <path d="M12 18V12H16V15H20V12H24V15H28V18H12Z" fill="#FACC15" stroke="#15803D" strokeWidth="2" strokeLinejoin="round" />
          <path d="M17 34V26C17 24.3 18.3 23 20 23C21.7 23 23 24.3 23 26V34" fill="#15803D" />
        </svg>
      );
    case 'market':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M7 17L10 9H30L33 17H7Z" fill="#FACC15" stroke="#15803D" strokeWidth="2" strokeLinejoin="round" />
          <rect x="9" y="17" width="22" height="16" rx="2" fill="#DCFCE7" stroke="#15803D" strokeWidth="2" />
          <rect x="16" y="23" width="8" height="10" fill="#15803D" />
        </svg>
      );
    case 'hills':
    default:
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path d="M5 32L15 14L23 26L28 19L35 32H5Z" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="29" cy="10" r="4" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
        </svg>
      );
  }
};

interface ResilientProductImageProps {
  src: string;
  alt: string;
  iconKey?: string;
  className?: string;
}

export const ResilientProductImage: React.FC<ResilientProductImageProps> = ({
  src,
  alt,
  iconKey = 'shopping-bag',
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#EEF5EE] p-3 text-center">
        <CategoryArtIcon iconKey={iconKey} className="w-10 h-10 mb-1" />
        <span className="text-[11px] font-medium text-[#15803D] line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
