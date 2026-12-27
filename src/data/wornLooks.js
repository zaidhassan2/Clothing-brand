// Shared mapping between garments, model looks, and worn preview images.
// Used by both WornPreview.jsx and ShopTheLook.jsx.

export const WORN_IMAGES_BY_GARMENT = {
  'rail-01': ['model-men.webp', 'model-men-back.webp'],
  'rail-02': ['model-men.webp', 'model-men-back.webp'],
  'rail-03': ['worn-rail-03.webp', 'worn-rail-03-back.webp'],
  'rail-04': ['model-women.webp', 'model-women-back.webp'],
  'rail-05': ['worn-rail-05.webp', 'worn-rail-05-back.webp'],
  'rail-06': ['model-women.webp', 'model-women-back.webp'],
  'rail-07': ['model-boys.webp', 'model-boys-back.webp'],
  'rail-08': ['model-girls.webp', 'model-girls-back.webp'],
  'rail-09': ['worn-rail-09.webp', 'worn-rail-09-back.webp'],
  'rail-10': ['worn-rail-10.webp', 'worn-rail-10-back.webp'],
  'rail-11': ['worn-rail-11.webp', 'worn-rail-11-back.webp'],
  'rail-12': ['worn-rail-12.webp', 'worn-rail-12-back.webp'],
  'rail-13': ['worn-rail-13.webp', 'worn-rail-13-back.webp'],
  'rail-14': ['worn-rail-14.webp', 'worn-rail-14-back.webp'],
  'rail-15': ['worn-rail-15.webp', 'worn-rail-15-back.webp'],
  'rail-16': ['worn-rail-16.webp', 'worn-rail-16-back.webp'],
};

export const TRY_ON_IDS_BY_KIT = {
  'look-men': ['rail-01', 'rail-02', 'rail-03', 'rail-09', 'rail-10', 'rail-11'],
  'look-women': ['rail-04', 'rail-05', 'rail-06', 'rail-12', 'rail-13', 'rail-14'],
  'look-boys': ['rail-07', 'rail-15'],
  'look-girls': ['rail-08', 'rail-16'],
};

export function getWornImages(garmentId) {
  return (
    WORN_IMAGES_BY_GARMENT[garmentId] || [
      `worn-${garmentId}.webp`,
      `worn-${garmentId}-back.webp`,
    ]
  );
}
