export const SITE_CONFIG = {
  brandName: 'Clothing Brand',
  heroHeading: 'New Season',
  heroSubline: 'Pick a piece. Pull the rail to see more.',
  currency: '$',
  email: 'hello@clothingbrand.example',
  phone: '+00 000 000 0000',
  location: 'Flagship Studio, Open Daily',
  socials: [
    { label: 'Instagram', href: '#instagram' },
    { label: 'Pinterest', href: '#pinterest' },
    { label: 'Journal', href: '#journal' },
  ],
};

export function formatPrice(amount) {
  return `${SITE_CONFIG.currency}${amount}`;
}
