const make = (n, department, category, name, price, fabric, shortDetails, extra = {}) => ({
  id: `rail-${n}`,
  frontImage: `rail-${n}.webp`,
  backImage: `rail-${n}-back.webp`,
  hangerImage: 'hanger.webp',
  hangerOffset: { x: 0, y: 15 },
  category,
  department,
  name,
  shortDetails,
  description: `${name} in ${fabric.toLowerCase()}, made for everyday wear.`,
  price,
  fabric,
  sizes: department === 'kids' ? ['4Y', '6Y', '8Y', '10Y'] : ['S', 'M', 'L', 'XL'],
  defaultSize: department === 'kids' ? '6Y' : 'M',
  swatchHint: '#8a8580',
  ...extra,
});

const clip = { hangerImage: 'hanger-clip.webp', hangerOffset: { x: 0, y: 19 } };

export const NEW_GARMENTS = [
  make('09', 'men', "Men's Jeans", 'Mid Blue Straight Jeans', 98, '100% Cotton Denim', 'Straight leg, five pockets', clip),
  make('10', 'men', "Men's Waistcoat", 'Black Tailored Waistcoat', 104, 'Wool Blend', 'V neck, button front, adjustable back'),
  make('11', 'men', "Men's T-shirt", 'Off White Crew Tee', 38, '100% Cotton', 'Crew neck, short sleeve'),
  make('12', 'women', "Women's Kurta", 'Mustard Long Kurta', 116, 'Cotton Lawn', 'Notched neck, white embroidery'),
  make('13', 'women', "Women's Jeans", 'Light Blue Wide Jeans', 96, '100% Cotton Denim', 'High rise, wide leg', clip),
  make('14', 'women', "Women's Skirt", 'Terracotta Pleated Skirt', 88, 'Pleated Crepe', 'Midi length, narrow waistband', clip),
  make('15', 'kids', "Boys' Kurta", 'White Cotton Kurta', 58, '100% Cotton', 'Band collar, short placket'),
  make('16', 'kids', "Girls' Party Dress", 'Lavender Party Dress', 84, 'Satin and Tulle', 'Sleeveless, ribbon waist'),
];
