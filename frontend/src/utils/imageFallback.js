const FALLBACK_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e9eff8"/>
      <stop offset="100%" stop-color="#d5e1f3"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" fill="url(#bg)"/>
  <g fill="none" stroke="#3b71ca" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.75">
    <rect x="270" y="135" width="260" height="230" rx="8" fill="#ffffff" stroke="#3b71ca"/>
    <path d="M315 365V285h70v80" fill="#e9eff8"/>
    <rect x="315" y="175" width="44" height="36" rx="4" fill="#d5e1f3"/>
    <rect x="380" y="175" width="44" height="36" rx="4" fill="#d5e1f3"/>
    <rect x="445" y="175" width="44" height="36" rx="4" fill="#d5e1f3"/>
    <rect x="425" y="235" width="64" height="44" rx="4" fill="#d5e1f3"/>
  </g>
  <text x="400" y="420" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600" fill="#2c559d">
    NAMLAtech Hotel Image Unavailable
  </text>
</svg>
`.trim();

export const HOTEL_FALLBACK_IMAGE = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  FALLBACK_SVG
)}`;

export function handleHotelImageError(event) {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = HOTEL_FALLBACK_IMAGE;
}
