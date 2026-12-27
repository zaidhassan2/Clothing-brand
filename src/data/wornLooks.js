// Shared mapping between garments, model looks, and worn preview images.
// Used by both WornPreview.jsx and ShopTheLook.jsx.

export const WORN_IMAGES_BY_GARMENT = {
  'rail-01': ['model-men.png', 'model-men-back.png'],
  'rail-02': ['model-men.png', 'model-men-back.png'],
  'rail-03': ['worn-rail-03.png', 'worn-rail-03-back.png'],
  'rail-04': ['model-women.png', 'model-women-back.png'],
  'rail-05': ['worn-rail-05.png', 'worn-rail-05-back.png'],
  'rail-06': ['model-women.png', 'model-women-back.png'],
  'rail-07': ['model-boys.png', 'model-boys-back.png'],
  'rail-08': ['model-girls.png', 'model-girls-back.png'],
  'rail-09': ['worn-rail-09.png', 'worn-rail-09-back.png'],
  'rail-10': ['worn-rail-10.png', 'worn-rail-10-back.png'],
  'rail-11': ['worn-rail-11.png', 'worn-rail-11-back.png'],
  'rail-12': ['worn-rail-12.png', 'worn-rail-12-back.png'],
  'rail-13': ['worn-rail-13.png', 'worn-rail-13-back.png'],
  'rail-14': ['worn-rail-14.png', 'worn-rail-14-back.png'],
  'rail-15': ['worn-rail-15.png', 'worn-rail-15-back.png'],
  'rail-16': ['worn-rail-16.png', 'worn-rail-16-back.png'],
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
      `worn-${garmentId}.png`,
      `worn-${garmentId}-back.png`,
    ]
  );
}
