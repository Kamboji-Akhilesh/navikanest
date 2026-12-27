// Starting catalogue, loaded once by scripts/setup.js. Prices and materials are placeholders; edit them in /admin.
const v = (id, ...names) => names.map((name, i) => ({ name, img: `/img/${id}-${i + 1}.${id === 'pista' ? 'svg' : 'webp'}` }));

export const products = [
  { id: 'mirror', section: 'Mirror Crafts', title: 'Festive Mirror Mandala', blurb: 'Festive wall plates that catch the light.', base: 999, material: 'MDF round, acrylic paint, cut mirrors', dim: '12 in round', variants: v('mirror', 'Turquoise', 'Royal Purple', 'Coral', 'Cobalt') },
  { id: 'lippan', section: 'Lippan Art', title: 'Songbird Lippan Plate', blurb: 'Raised clay-work with little mirrors.', base: 1299, material: 'MDF base, lippan clay, acrylics, mirrors', dim: '12 in round', variants: v('lippan', 'Lavender Rim', 'Aqua Rim', 'Rose Rim', 'Sky Rim') },
  { id: 'pipe', section: 'Pipe Cleaner Crafts', title: 'Forever Lily Bouquet', blurb: 'Bouquets that never wilt.', base: 449, material: 'Chenille stems, florist wrap, satin ribbon', dim: 'About 14 in tall', variants: v('pipe', 'Pink & Violet', 'Lime Pop', 'Ocean Blue') },
  { id: 'resin', section: 'Basic Resin Art', title: 'Forever Keepsake Plaque', blurb: 'Names and dates, sealed in shimmer.', base: 1499, material: 'Epoxy resin, pearls, gold flakes, wooden slice stand', dim: '8 in round', variants: v('resin', 'Blossom Pink', 'Periwinkle', 'Lilac') },
  { id: 'mandala', section: 'Mandala Art', title: 'Lotus Mandala Canvas', blurb: 'Hand-drawn symmetry on stretched canvas.', base: 699, material: 'Stretched cotton canvas, fine-tip acrylic marker', dim: '8 × 8 in', variants: v('mandala', 'Royal Blue', 'Maroon', 'Emerald', 'Violet') },
  { id: 'simple', section: 'Simple Art', title: 'Little Krishna Sketch', blurb: 'Gentle line sketches for quiet corners.', base: 599, material: 'Canvas board, graphite and ink', dim: '8 × 10 in', variants: v('simple', 'Graphite', 'Sepia', 'Indigo Ink') },
  { id: 'pista', section: 'Pista Shell Craft', title: 'Pista Bloom Plaque', blurb: 'Pistachio shells turned into blooms.', base: 549, material: 'Pistachio shells, MDF round, acrylics', dim: '10 in round', note: 'Illustration shown. Product photo coming soon.', variants: v('pista', 'Natural', 'Rose', 'Honey') },
];

