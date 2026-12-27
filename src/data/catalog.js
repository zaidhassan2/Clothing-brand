import { NEW_GARMENTS } from './newGarments.js';

export const SHARED_ASSETS = {
  hanger: {
    file: 'hanger.webp',
    alt: 'Empty wooden hanger',
    label: 'Wooden Hanger',
  },
  hangerClip: {
    file: 'hanger-clip.webp',
    alt: 'Empty wooden clip hanger',
    label: 'Clip Hanger',
  },
  tote: {
    file: 'tote.webp',
    alt: 'Plain canvas tote bag',
    label: 'Canvas Tote',
  },
};

export const GARMENTS = [
  {
    id: 'rail-01',
    frontImage: 'rail-01.webp',
    backImage: 'rail-01-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 15 },
    category: "Men's Jacket",
    department: 'men',
    name: 'Olive Utility Jacket',
    shortDetails: 'Structured twill, relaxed shoulder, horn buttons, patch pockets',
    description:
      'An everyday field layer cut from brushed olive cotton twill with deep hip pockets and clean internal binding.',
    price: 148,
    fabric: '100% Cotton Twill',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    swatchHint: '#545B46',
  },
  {
    id: 'rail-02',
    frontImage: 'rail-02.webp',
    backImage: 'rail-02-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 15 },
    category: "Men's Shirt",
    department: 'men',
    name: 'Rust Cotton Overshirt',
    shortDetails: 'Midweight weave, straight hem, chest pocket, soft collar',
    description:
      'Worn open over tees or buttoned beneath a jacket, this rust overshirt softens naturally with every wash.',
    price: 92,
    fabric: '100% Brushed Cotton',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    swatchHint: '#8F4F38',
  },
  {
    id: 'rail-03',
    frontImage: 'rail-03.webp',
    backImage: 'rail-03-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 15 },
    category: "Men's Kurta",
    department: 'men',
    name: 'Charcoal Cotton Kurta',
    shortDetails: 'Band collar, concealed placket, side slits, relaxed drape',
    description:
      'A crisp straight-cut kurta in breathable charcoal cotton, finished with tonal stitching along the neckline.',
    price: 118,
    fabric: '100% Combed Cotton',
    sizes: ['S', 'M', 'L', 'XL'],
    defaultSize: 'M',
    swatchHint: '#3B3D40',
  },
  {
    id: 'rail-04',
    frontImage: 'rail-04.webp',
    backImage: 'rail-04-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 16 },
    category: "Women's Kurti",
    department: 'women',
    name: 'Cream Embroidered Kurti',
    shortDetails: 'Tonal threadwork, notched neckline, easy fit, breathable weave',
    description:
      'Soft ivory cotton patterned with understated tonal embroidery along the yoke and three-quarter sleeves.',
    price: 124,
    fabric: '100% Cotton Lawn',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'S',
    swatchHint: '#DFD6C7',
  },
  {
    id: 'rail-05',
    frontImage: 'rail-05.webp',
    backImage: 'rail-05-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 16 },
    category: "Women's Sweater",
    department: 'women',
    name: 'Oatmeal Knit Sweater',
    shortDetails: 'Ribbed crew neck, dropped sleeve, warm loft, clean cuff',
    description:
      'A calm everyday knit spun in a softly flecked oatmeal tone with balanced drape through the body.',
    price: 136,
    fabric: '85% Wool, 15% Cotton',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'M',
    swatchHint: '#CFC2B0',
  },
  {
    id: 'rail-06',
    frontImage: 'rail-06.webp',
    backImage: 'rail-06-back.webp',
    hangerImage: 'hanger-clip.webp',
    hangerOffset: { x: 0, y: 19 },
    category: "Women's Trousers",
    department: 'women',
    name: 'Dark Green Wide Trousers',
    shortDetails: 'High rise, single front pleat, wide leg, crisp press',
    description:
      'Tailored wide-leg trousers in dense forest cotton drill designed to hold a clean vertical line all day.',
    price: 112,
    fabric: '98% Cotton, 2% Elastane',
    sizes: ['XS', 'S', 'M', 'L'],
    defaultSize: 'M',
    swatchHint: '#364A3D',
  },
  {
    id: 'rail-07',
    frontImage: 'rail-07.webp',
    backImage: 'rail-07-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 15 },
    category: "Boys' Hoodie",
    department: 'kids',
    name: 'Navy Kids Hoodie',
    shortDetails: 'Loopback fleece, lined hood, ribbed cuffs, kangaroo pocket',
    description:
      'Built for daily movement in durable navy loopback cotton with double-stitched seams and soft interior.',
    price: 64,
    fabric: '100% Organic Cotton',
    sizes: ['4Y', '6Y', '8Y', '10Y'],
    defaultSize: '6Y',
    swatchHint: '#253349',
  },
  {
    id: 'rail-08',
    frontImage: 'rail-08.webp',
    backImage: 'rail-08-back.webp',
    hangerImage: 'hanger.webp',
    hangerOffset: { x: 0, y: 16 },
    category: "Girls' Frock",
    department: 'kids',
    name: 'Dusty Rose Cotton Frock',
    shortDetails: 'Gathered waist, breathable weave, back buttons, roomy skirt',
    description:
      'A gentle everyday cotton frock in muted dusty rose with neat sleeve cuffs and an easy flared hem.',
    price: 72,
    fabric: '100% Soft Cotton',
    sizes: ['4Y', '6Y', '8Y', '10Y'],
    defaultSize: '6Y',
    swatchHint: '#C49A9A',
  },
];

GARMENTS.push(...NEW_GARMENTS);

export const GARMENTS_BY_ID = Object.fromEntries(
  GARMENTS.map((garment) => [garment.id, garment])
);

export const CATEGORIES = [
  {
    id: 'men',
    title: 'Men',
    models: [{ file: 'model-men.webp', alt: 'Adult man wearing an olive jacket and dark trousers' }],
    groups: [
      {
        title: 'Tops',
        items: ['T-shirts', 'Shirts', 'Hoodies'],
      },
      {
        title: 'Bottoms',
        items: ['Jeans', 'Trousers', 'Shorts'],
      },
      {
        title: 'Traditional',
        items: ['Kurta', 'Shalwar Kameez', 'Waistcoat'],
      },
    ],
  },
  {
    id: 'women',
    title: 'Women',
    models: [{ file: 'model-women.webp', alt: 'Adult woman wearing a cream kurti and green trousers' }],
    groups: [
      {
        title: 'Tops',
        items: ['Tops', 'Shirts', 'Sweaters'],
      },
      {
        title: 'Bottoms',
        items: ['Jeans', 'Trousers', 'Skirts'],
      },
      {
        title: 'Traditional',
        items: ['Kurti', '3-Piece Suits', 'Dupattas'],
      },
    ],
  },
  {
    id: 'kids',
    title: 'Kids',
    models: [
      { file: 'model-boys.webp', alt: 'Young boy wearing a navy hoodie and jeans' },
      { file: 'model-girls.webp', alt: 'Young girl wearing a dusty rose frock' },
    ],
    tabs: [
      {
        id: 'boys',
        label: 'Boys',
        groups: [
          {
            title: 'Tops',
            items: ['T-shirts', 'Shirts', 'Hoodies'],
          },
          {
            title: 'Bottoms',
            items: ['Jeans', 'Trousers', 'Shorts'],
          },
          {
            title: 'Traditional',
            items: ['Kurta', 'Shalwar Kameez', 'Waistcoat'],
          },
        ],
      },
      {
        id: 'girls',
        label: 'Girls',
        groups: [
          {
            title: 'Tops',
            items: ['Tops', 'Shirts', 'Sweaters'],
          },
          {
            title: 'Bottoms',
            items: ['Jeans', 'Trousers', 'Skirts'],
          },
          {
            title: 'Dresses',
            items: ['Frocks', 'Party Dresses', 'Casual Dresses'],
          },
        ],
      },
    ],
  },
];

export const LOOK_KITS = [
  {
    id: 'look-men',
    label: 'Men',
    seenOn: 'him',
    frontImage: 'model-men.webp',
    backImage: 'model-men-back.webp',
    alt: 'Model wearing the olive utility jacket and rust overshirt',
    garmentIds: ['rail-01', 'rail-02'],
    kitDiscount: 20,
  },
  {
    id: 'look-women',
    label: 'Women',
    seenOn: 'her',
    frontImage: 'model-women.webp',
    backImage: 'model-women-back.webp',
    alt: 'Model wearing the cream embroidered kurti, oatmeal knit sweater, and dark green wide-leg trousers',
    garmentIds: ['rail-04', 'rail-05', 'rail-06'],
    kitDiscount: 28,
  },
  {
    id: 'look-boys',
    label: 'Boys',
    seenOn: 'him',
    frontImage: 'model-boys.webp',
    backImage: 'model-boys-back.webp',
    alt: 'Young boy wearing the navy hoodie',
    garmentIds: ['rail-07'],
    kitDiscount: 6,
  },
  {
    id: 'look-girls',
    label: 'Girls',
    seenOn: 'her',
    frontImage: 'model-girls.webp',
    backImage: 'model-girls-back.webp',
    alt: 'Young girl wearing the dusty rose cotton frock',
    garmentIds: ['rail-08'],
    kitDiscount: 8,
  },
];
