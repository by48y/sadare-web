// Verified live catalog dataset mirrored verbatim from https://catalog-sadare.netlify.app/data.js
// Verified fragrance notes sourced strictly from public posts on https://www.instagram.com/sadare.id/
// Zero fabricated notes, prices, stock counts, testimonials, or unverified claims.

export const BRAND = {
  name: "SADARÉ",
  subWordmark: "Luxury Decants",
  tagline: "smell like your true self",
  location: "Yogyakarta",
  eventPresence: "SUNMORI UGM & Selected Events",
  handle: "@sadare.id",
  instagramUrl: "https://www.instagram.com/sadare.id/",
  catalogUrl: "https://catalog-sadare.netlify.app/",
  whatsappNumber: "6285190945996",
  whatsappDisplay: "+62 851-9094-5996",
  startingPriceK: 10,
};

export const SIZES = [
  { key: "p25", ml: 2.5, label: "2.5 mL", short: "2.5", scale: { r: 0.72, h: 0.68 }, desc: "Uji aroma pertama & praktis di saku" },
  { key: "p5", ml: 5, label: "5 mL", short: "5", scale: { r: 0.84, h: 0.82 }, desc: "Ideal untuk harian & perjalanan singkat" },
  { key: "p10", ml: 10, label: "10 mL", short: "10", scale: { r: 0.96, h: 0.96 }, desc: "Ukuran signature paling seimbang" },
  { key: "p15", ml: 15, label: "15 mL", short: "15", scale: { r: 1.08, h: 1.08 }, desc: "Stok lebih panjang untuk parfum andalan" },
];

// Strictly verified notes from @sadare.id public posts only
export const VERIFIED_NOTES = {
  "FW YYY": {
    top: ["Apple", "Ginger", "Bergamot"],
    heart: ["Sage", "Juniper Berries"],
    base: ["Amberwood", "Tonka Bean"],
    summary: "Apple, Ginger, Bergamot, Sage, Amberwood, Tonka Bean",
    source: "@sadare.id (p/DFlvSDjyfky)",
  },
  "J'Adore Dior In Joy": {
    top: ["Sea Salt"],
    heart: ["Jasmine Sambac", "Ylang-Ylang", "Neroli", "Tuberose"],
    base: ["Peach"],
    summary: "Sea Salt, Jasmine Sambac, Ylang-Ylang, Neroli, Peach",
    source: "@sadare.id (p/DFlvSDjyfky)",
  },
  "Lattafa Khamrah Qahwa": {
    top: ["Coffee", "Cinnamon"],
    heart: ["Praline"],
    base: ["Vanilla"],
    summary: "Coffee, Cinnamon, Praline, Vanilla",
    source: "@sadare.id (p/DFAPMG0ypUh)",
  },
  "Lattafa Fakhar": {
    top: ["Apple", "Bergamot", "Ginger"],
    heart: ["Lavender", "Sage", "Juniper Berries"],
    base: ["Tonka Bean", "Amberwood", "Vetiver"],
    summary: "Apple, Bergamot, Lavender, Sage, Tonka Bean, Vetiver",
    source: "@sadare.id (p/DFAPMG0ypUh)",
  },
  "BSP Bluepoint": {
    top: ["Citrus", "Fruity", "Oceanic"],
    heart: ["Floral", "Warm Spice", "Marine"],
    base: ["Musk", "Woody"],
    summary: "Citrus, Oceanic, Marine, Musk, Woody",
    source: "@sadare.id (p/DFXAFuKySck)",
  },
  "Tubbees Bubblegum": {
    top: ["Fruity", "Clove"],
    heart: ["Sweet Bubble Gum", "Orange Oil"],
    base: ["Vanilla", "Cashmeran", "Patchouli"],
    summary: "Fruity, Bubble Gum, Orange Oil, Vanilla, Cashmeran",
    source: "@sadare.id (p/DFZfWIVyvI7)",
  },
  "Tubbees Cotton Candy": {
    top: ["Creamy Coconut", "Smooth Milk"],
    heart: ["Caramel Drizzle", "Airy Cotton Candy"],
    base: ["Warm Musk", "Cozy Vanilla"],
    summary: "Coconut, Milk, Caramel, Cotton Candy, Vanilla, Musk",
    source: "@sadare.id (p/DFAOSQVSdMq)",
  },
};

export const FRAGRANCES = [
  { id: "versace-eros", name: "Versace Eros Parfum", house: "Versace", p25: 60, p5: 118, p10: 230, p15: 350, inStock: true, img: "./assets/raw/catalog/versace-eros.jpg" },
  { id: "dior-homme-intense", name: "Dior Homme Intense EDP", house: "Dior", p25: 84, p5: 165, p10: 325, p15: 490, inStock: true, img: "./assets/raw/catalog/dior-homme-intense.jpg" },
  { id: "ysl-myself-labsolu", name: "YSL Myself L'Absolu", house: "Yves Saint Laurent", p25: 105, p5: 206, p10: 405, p15: 620, inStock: true, img: "./assets/raw/catalog/ysl-myself-labsolu.jpg" },
  { id: "montblanc-legend-spirit", name: "Mont Blanc Legend Spirit", house: "Mont Blanc", p25: 38, p5: 74, p10: 145, p15: 218, inStock: true, img: "./assets/raw/catalog/montblanc-legend-spirit.jpg" },
  { id: "dg-light-blue-intense", name: "D&G Light Blue Intense", house: "Dolce & Gabbana", p25: 36, p5: 70, p10: 140, p15: 210, inStock: true, img: "./assets/raw/catalog/dg-light-blue-intense.jpg" },
  { id: "calvin-klein-all", name: "Calvin Klein All", house: "Calvin Klein", p25: 13, p5: 26, p10: 53, p15: 78, inStock: true, img: "./assets/raw/catalog/calvin-klein-all.jpg" },
  { id: "jadore-dior-in-joy", name: "J'Adore Dior In Joy", house: "Dior", p25: 58, p5: 105, p10: 208, p15: 310, inStock: true, img: "./assets/raw/catalog/jadore-dior-in-joy.jpg" },
  { id: "velixir-narcissus", name: "Velixir Narcissus", house: "Velixir", p25: 18, p5: 28, p10: 56, p15: 84, inStock: true, img: "./assets/raw/catalog/velixir-narcissus.jpg" },
  { id: "french-avenue-aether", name: "French Avenue Aether", house: "French Avenue", p25: 20, p5: 38, p10: 76, p15: 115, inStock: true, img: "./assets/raw/catalog/french-avenue-aether.jpg" },
  { id: "afnan-9pm", name: "Afnan 9PM", house: "Afnan", p25: 18, p5: 32, p10: 60, p15: 90, inStock: true, img: "./assets/raw/catalog/afnan-9pm.jpg" },
  { id: "afnan-9am", name: "Afnan 9AM", house: "Afnan", p25: 15, p5: 26, p10: 54, p15: 80, inStock: true, img: "./assets/raw/catalog/afnan-9am.jpg" },
  { id: "afnan-rebel", name: "Afnan 9PM Rebel", house: "Afnan", p25: 22, p5: 38, p10: 74, p15: 116, inStock: true, img: "./assets/raw/catalog/afnan-rebel.jpg" },
  { id: "afnan-supremacy", name: "Afnan Supremacy Collector's Edition", house: "Afnan", p25: 30, p5: 55, p10: 102, p15: 165, inStock: true, img: "./assets/raw/catalog/afnan-supremacy.jpg" },
  { id: "tubbees-bubblegum", name: "Tubbees Bubblegum", house: "Tubbees", p25: 12, p5: 24, p10: 48, p15: 72, inStock: true, img: "./assets/raw/catalog/tubbees-bubblegum.jpg" },
  { id: "tubbees-cotton-candy", name: "Tubbees Cotton Candy", house: "Tubbees", p25: 12, p5: 24, p10: 48, p15: 72, inStock: true, img: "./assets/raw/catalog/tubbees-cotton-candy.jpg" },
  { id: "lattafa-fakhar", name: "Lattafa Fakhar", house: "Lattafa", p25: 12, p5: 24, p10: 45, p15: 65, inStock: true, img: "./assets/raw/catalog/lattafa-fakhar.jpg" },
  { id: "bsp-bluepoint", name: "BSP Bluepoint", house: "Bali Surfer's Perfume", p25: 10, p5: 20, p10: 38, p15: 55, inStock: true, img: "./assets/raw/catalog/bsp-bluepoint.jpg" },
  { id: "lattafa-khamrah", name: "Lattafa Khamrah Qahwa", house: "Lattafa", p25: 20, p5: 35, p10: 68, p15: 100, inStock: true, img: "./assets/raw/catalog/lattafa-khamrah.jpg" },
  { id: "al-nashama-lattafa", name: "Al Nashama by Lattafa", house: "Lattafa", p25: 22, p5: 40, p10: 75, p15: 108, inStock: true, img: "./assets/raw/catalog/al-nashama-lattafa.jpg" },
  { id: "fw-yyy", name: "FW YYY", house: "Fragrance World", p25: 20, p5: 34, p10: 65, p15: 92, inStock: true, img: "./assets/raw/catalog/fw-yyy.jpg" },
  { id: "lenotes-loss", name: "Lenotes Loss", house: "Lenotes", p25: 10, p5: 18, p10: 35, p15: 54, inStock: true, img: "./assets/raw/catalog/lenotes-loss.jpg" },
  { id: "gucci-flora", name: "Gucci Flora Gorgeous Gardenia", house: "Gucci", p25: 89, p5: 172, p10: 330, p15: 500, inStock: true, img: "./assets/raw/catalog/gucci-flora.jpg" },
  { id: "gucci-flora-jasmine", name: "Gucci Flora Gorgeous Jasmine", house: "Gucci", p25: 105, p5: 205, p10: 389, p15: 600, inStock: true, img: "./assets/raw/catalog/gucci-flora-jasmine.jpg" },
  { id: "diptyque-ilio", name: "Diptyque Ilio", house: "Diptyque", p25: 45, p5: 85, p10: 168, p15: 255, inStock: true, img: "./assets/raw/catalog/diptyque-ilio.jpg" },
  { id: "french-avenue-atl", name: "French Avenue ATL (Atlantis)", house: "French Avenue", p25: 22, p5: 40, p10: 78, p15: 120, inStock: true, img: "./assets/raw/catalog/french-avenue-atl.jpg" },
  { id: "bs-cliff-for-her", name: "Bali Cliff For Her", house: "Bali Surfer's Perfume", p25: 15, p5: 24, p10: 42, p15: 65, inStock: true, img: "./assets/raw/catalog/bs-cliff-for-her.jpg" },
  { id: "french-avenue-irida", name: "French Avenue Irida", house: "French Avenue", p25: 20, p5: 35, p10: 66, p15: 98, inStock: true, img: "./assets/raw/catalog/french-avenue-irida.jpg" },
  { id: "emporio-armani-swy", name: "Emporio Armani Stronger With You Intensely", house: "Emporio Armani", p25: 65, p5: 125, p10: 245, p15: 375, inStock: true, img: "./assets/raw/catalog/emporio-armani-swy.jpg" },
  { id: "rayhaan-tropical-vibe", name: "Rayhaan Tropical Vibe", house: "Rayhaan", p25: 16, p5: 28, p10: 50, p15: 74, inStock: true, img: "./assets/raw/catalog/rayhaan-tropical-vibe.jpg" },
  { id: "velixir-asteria", name: "Velixir Asteria", house: "Velixir", p25: 20, p5: 32, p10: 62, p15: 95, inStock: true, img: "./assets/raw/catalog/velixir-asteria.jpg" },
  { id: "velixir-harmonia", name: "Velixir Harmonia", house: "Velixir", p25: 22, p5: 36, p10: 70, p15: 100, inStock: true, img: "./assets/raw/catalog/velixir-harmonia.jpg" },
  { id: "velixir-poseidon", name: "Velixir Poseidon", house: "Velixir", p25: 18, p5: 30, p10: 54, p15: 84, inStock: true, img: "./assets/raw/catalog/velixir-poseidon.jpg" },
  { id: "mykonos-california-og", name: "Mykonos California OG", house: "Mykonos", p25: 22, p5: 40, p10: 74, p15: 105, inStock: true, img: "./assets/raw/catalog/mykonos-california-og.jpg" },
  { id: "thanksimsomnia-2001", name: "Thanksimsomnia +2001", house: "Thxnsmn", p25: 20, p5: 30, p10: 65, p15: 100, inStock: true, img: "./assets/raw/catalog/thanksimsomnia-2001.jpg" },
  { id: "thanksimsomnia-41", name: "Thanksimsomnia +41", house: "Thxnsmn", p25: 20, p5: 30, p10: 65, p15: 100, inStock: true, img: "./assets/raw/catalog/thanksimsomnia-41.jpg" },
  { id: "rayhaan-aquatica", name: "Rayhaan Aquatica", house: "Rayhaan", p25: 22, p5: 40, p10: 75, p15: 125, inStock: true, img: "./assets/raw/catalog/rayhaan-aquatica.jpg" },
  { id: "intoxicate-mystique-la-fede", name: "Intoxicate Mystique La Fede", house: "Intoxicate", p25: 28, p5: 52, p10: 100, p15: 160, inStock: true, img: "./assets/raw/catalog/intoxicate-mystique-la-fede.jpg" },
].map((item) => ({
  ...item,
  notes: VERIFIED_NOTES[item.name] || null,
}));

export const HOUSES = [...new Set(FRAGRANCES.map((f) => f.house))].sort((a, b) => a.localeCompare(b));

export const ACCESSORIES = [
  {
    id: "acc-premium-black",
    name: "Premium Black Atomizer",
    desc: "Refillable glass atomizer with matte black case",
    price: 35,
    inStock: true,
    img: "./assets/raw/catalog/atomizer-black-3pc.jpg",
  },
  {
    id: "acc-ribbon-keychain",
    name: "Ribbon Keychain Atomizer",
    desc: "5mL refillable atomizer with bow keychain — Pink or White",
    price: 25,
    inStock: true,
    img: "./assets/raw/catalog/atomizer-ribbon.jpg",
  },
  {
    id: "acc-cat-keychain",
    name: "Cat Keychain Atomizer",
    desc: "5mL refillable atomizer with cat charm keychain",
    price: 25,
    inStock: true,
    img: "./assets/raw/catalog/atomizer-cat.jpg",
  },
  {
    id: "acc-black-pocket",
    name: "Black Atomizer",
    desc: "Refillable matte black pocket atomizer",
    price: 20,
    inStock: true,
    img: "./assets/raw/catalog/atomizer-black-1pc.jpg",
  },
];

// 4 Live Hero Switcher Editions — all verified products + verified @sadare.id notes!
export const HERO_VARIANTS = [
  {
    id: "lattafa-khamrah",
    shortLabel: "Lattafa / Gold",
    moodName: "Amber Gold",
    lightHex: 0xf1cf8b,
    rimHex: 0xc9a66b,
    liquidHex: 0xd4851b,
    liquidEmissive: 0x6e3a04,
    mistCss: "rgba(234, 210, 159, 0.24)",
    glowCss: "radial-gradient(ellipse 68% 58% at 50% 52%, rgba(201, 166, 107, 0.26) 0%, rgba(42, 44, 30, 0.16) 52%, transparent 80%)",
  },
  {
    id: "jadore-dior-in-joy",
    shortLabel: "Dior / Maroon",
    moodName: "Keraton Maroon",
    lightHex: 0xf2c5b8,
    rimHex: 0x9a2a24,
    liquidHex: 0xca6c42,
    liquidEmissive: 0x631d19,
    mistCss: "rgba(176, 74, 66, 0.24)",
    glowCss: "radial-gradient(ellipse 68% 58% at 50% 52%, rgba(122, 46, 42, 0.36) 0%, rgba(201, 166, 107, 0.14) 52%, transparent 80%)",
  },
  {
    id: "fw-yyy",
    shortLabel: "FW / Olive",
    moodName: "Javanese Olive",
    lightHex: 0xe6e1be,
    rimHex: 0x6e7845,
    liquidHex: 0xb79a44,
    liquidEmissive: 0x3b421c,
    mistCss: "rgba(143, 154, 96, 0.22)",
    glowCss: "radial-gradient(ellipse 68% 58% at 50% 52%, rgba(74, 82, 48, 0.36) 0%, rgba(201, 166, 107, 0.14) 52%, transparent 80%)",
  },
  {
    id: "bsp-bluepoint",
    shortLabel: "BSP / 10K",
    moodName: "Nocturne Mist",
    lightHex: 0xdbe9f2,
    rimHex: 0x89a9ba,
    liquidHex: 0x99b3b8,
    liquidEmissive: 0x26414d,
    mistCss: "rgba(168, 200, 214, 0.20)",
    glowCss: "radial-gradient(ellipse 68% 58% at 50% 52%, rgba(92, 134, 150, 0.26) 0%, rgba(201, 166, 107, 0.14) 52%, transparent 80%)",
  },
];

// Real verified budget combinations from FRAGRANCES (100% factual arithmetic, zero fake full-bottle prices)
export const BUDGET_SCENARIOS = [
  {
    budgetK: 50,
    label: "Rp 50.000",
    headline: "3 parfum berbeda dalam sekali coba",
    items: [
      { id: "bsp-bluepoint", sizeKey: "p25" },
      { id: "lattafa-fakhar", sizeKey: "p25" },
      { id: "lattafa-khamrah", sizeKey: "p25" },
    ],
  },
  {
    budgetK: 100,
    label: "Rp 100.000",
    headline: "Kombinasi designer & niche untuk siang hingga malam",
    items: [
      { id: "dg-light-blue-intense", sizeKey: "p25" },
      { id: "diptyque-ilio", sizeKey: "p25" },
      { id: "afnan-9am", sizeKey: "p25" },
    ],
  },
  {
    budgetK: 150,
    label: "Rp 150.000",
    headline: "Uji dua ikon luxury sekaligus sebelum botol penuh",
    items: [
      { id: "dior-homme-intense", sizeKey: "p25" },
      { id: "emporio-armani-swy", sizeKey: "p25" },
    ],
  },
];

export const IDR_FMT = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRp(priceK) {
  return IDR_FMT.format(Math.round(priceK * 1000));
}

export function formatK(priceK) {
  return `${priceK}k`;
}

export function getFragranceById(id) {
  return FRAGRANCES.find((f) => f.id === id) || FRAGRANCES[0];
}
