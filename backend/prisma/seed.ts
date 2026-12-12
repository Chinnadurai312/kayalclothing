/* Seeds a complete demo store: 24 products, collections, banners, testimonials,
   coupons, an admin, a demo customer and some past orders for the reports. */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

const db = new PrismaClient();

const img = (kind: 'product' | 'banner' | 'tile', colour: string, label: string, view = 1) =>
  `/api/img/${kind}?${new URLSearchParams({ c: colour, l: label, v: String(view) }).toString()}`;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

// Deterministic pseudo-random numbers so every seed gives the same store.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const COLLECTIONS = [
  { slug: 'festive-collection', title: 'Festive Collection', description: 'Silks and shimmer for every celebration.', colour: '#B23A48' },
  { slug: 'cotton-salwars', title: 'Cotton Salwars', description: 'Breathable everyday cottons, made for Tamil Nadu summers.', colour: '#0F5257' },
  { slug: 'party-wear-salwars', title: 'Party Wear Salwars', description: 'Georgette, sequins and mirror work for evenings out.', colour: '#6D1A36' },
  { slug: 'co-ords', title: 'Co-ords', description: 'Easy matching sets for work, travel and weekends.', colour: '#C0603D' },
  { slug: 'long-dresses', title: 'Long Dresses', description: 'Flowing maxis and Anarkali gowns.', colour: '#1F7A5A' },
  { slug: 'plus-size', title: 'Plus Size', description: 'Thoughtfully cut from XL to 6XL.', colour: '#C9A227' },
];

const STD = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const EXT = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
const PLUS = ['XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];

type Seed = {
  title: string;
  category: string;
  fabric: string;
  occasion: string;
  setType: string;
  sleeve: string;
  neck: string;
  mrp: number;
  price: number;
  colours: [string, string][];
  sizes: string[];
  tags: string[];
  bestseller?: boolean;
  stock?: 'soldout' | 'low';
  age: number; // days since added
  blurb: string;
};

const PRODUCTS: Seed[] = [
  // Festive Collection
  { title: 'Teal Chanderi 3-Piece Set', category: 'festive-collection', fabric: 'Chanderi', occasion: 'Festive', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Round neck', mrp: 3299, price: 2799, colours: [['Teal', '#0F5257'], ['Maroon', '#7A1F2B']], sizes: EXT, tags: ['festive', 'chanderi', 'zari'], bestseller: true, age: 5, blurb: 'A light Chanderi kurta with a fine zari border, paired with straight pants and a sheer dupatta.' },
  { title: 'Pure Silk Anarkali Set with Zari Border', category: 'festive-collection', fabric: 'Pure Silk', occasion: 'Wedding', setType: '3-piece with dupatta', sleeve: 'Full sleeve', neck: 'Sweetheart neck', mrp: 5499, price: 4499, colours: [['Temple Gold', '#C9A227'], ['Rani Pink', '#C2185B']], sizes: STD, tags: ['festive', 'wedding', 'silk', 'anarkali'], age: 12, blurb: 'A flared pure silk Anarkali with a wide temple-motif zari border, made for wedding mornings.' },
  { title: 'Banarasi Silk Straight Kurta Set', category: 'festive-collection', fabric: 'Banarasi', occasion: 'Festive', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Mandarin collar', mrp: 3999, price: 3499, colours: [['Mustard', '#D4A017'], ['Emerald', '#1F7A5A']], sizes: STD, tags: ['festive', 'banarasi', 'handloom'], age: 40, blurb: 'Handloom Banarasi silk woven with small buttas, finished with a contrast dupatta.' },
  { title: 'Rose Gold Tissue Silk Set with Lining', category: 'festive-collection', fabric: 'Tissue', occasion: 'Wedding', setType: '3-piece with dupatta', sleeve: 'Elbow sleeve', neck: 'V neck', mrp: 4500, price: 3999, colours: [['Rose Gold', '#B76E79']], sizes: STD, tags: ['festive', 'wedding', 'tissue'], stock: 'soldout', age: 60, blurb: 'Shimmering tissue silk, fully lined in soft cotton so it sits comfortably all day.' },
  // Cotton Salwars
  { title: 'Indigo Block-Print Cotton Salwar Set', category: 'cotton-salwars', fabric: 'Cotton', occasion: 'Daily', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Round neck', mrp: 1799, price: 1399, colours: [['Indigo', '#2E3A87'], ['Rust', '#B7472A']], sizes: EXT, tags: ['cotton', 'block print', 'everyday'], bestseller: true, age: 3, blurb: 'Hand block-printed pure cotton with a mul dupatta. Soft from the first wash.' },
  { title: 'Mul Mul Cotton Kurta with Palazzo', category: 'cotton-salwars', fabric: 'Mul Mul', occasion: 'Daily', setType: '2-piece', sleeve: 'Short sleeve', neck: 'Boat neck', mrp: 1599, price: 1299, colours: [['Mint', '#98C9A3'], ['Peach', '#F4B183']], sizes: STD, tags: ['cotton', 'mul mul', 'summer'], age: 8, blurb: 'Feather-light mul mul that breathes through the hottest afternoons.' },
  { title: 'Kalamkari Cotton Straight Kurta', category: 'cotton-salwars', fabric: 'Cotton', occasion: 'Office', setType: 'Kurta only', sleeve: '3/4 sleeve', neck: 'Mandarin collar', mrp: 1299, price: 1199, colours: [['Mustard', '#C99A2E']], sizes: EXT, tags: ['cotton', 'kalamkari', 'office'], age: 70, blurb: 'Kalamkari-inspired print on a crisp straight kurta. Pairs with jeans or leggings.' },
  { title: 'Ivory Chikankari-Style Cotton Suit', category: 'cotton-salwars', fabric: 'Cotton', occasion: 'Office', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Round neck', mrp: 2299, price: 1899, colours: [['Ivory', '#E9E2D0']], sizes: STD, tags: ['cotton', 'embroidery', 'office'], stock: 'low', age: 22, blurb: 'Tonal thread embroidery on soft cotton, finished with a lightweight dupatta.' },
  // Party Wear Salwars
  { title: 'Sequin Georgette Sharara Set', category: 'party-wear-salwars', fabric: 'Georgette', occasion: 'Party', setType: '3-piece with dupatta', sleeve: 'Sleeveless', neck: 'V neck', mrp: 4299, price: 3699, colours: [['Black', '#1E1E24'], ['Wine', '#6D1A36']], sizes: STD, tags: ['party', 'sequin', 'sharara'], bestseller: true, age: 6, blurb: 'A short georgette kurta with scattered sequins over a flared sharara.' },
  { title: 'Mirror-Work Rayon Anarkali Set', category: 'party-wear-salwars', fabric: 'Rayon', occasion: 'Party', setType: '3-piece with dupatta', sleeve: 'Full sleeve', neck: 'Round neck', mrp: 2999, price: 2499, colours: [['Royal Blue', '#2348A0']], sizes: EXT, tags: ['party', 'mirror work', 'anarkali'], age: 35, blurb: 'Hand-placed mirror work on the yoke of a swirling rayon Anarkali.' },
  { title: 'Embroidered Georgette Palazzo Set', category: 'party-wear-salwars', fabric: 'Georgette', occasion: 'Party', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Square neck', mrp: 3499, price: 2999, colours: [['Bottle Green', '#1C5C3C'], ['Lilac', '#9C89B8']], sizes: STD, tags: ['party', 'embroidery', 'palazzo'], age: 18, blurb: 'Thread and sequin embroidery on flowing georgette, with wide palazzos.' },
  { title: 'Plum Festive Party Kurta Set', category: 'party-wear-salwars', fabric: 'Rayon', occasion: 'Party', setType: '2-piece', sleeve: 'Full sleeve', neck: 'Keyhole neck', mrp: 2799, price: 2799, colours: [['Plum', '#5E2750']], sizes: STD, tags: ['party'], stock: 'soldout', age: 90, blurb: 'Deep plum rayon kurta with gold foil detailing and straight pants.' },
  // Co-ords
  { title: 'Kayal Wave Print Rayon Co-ord', category: 'co-ords', fabric: 'Rayon', occasion: 'Daily', setType: '2-piece', sleeve: 'Short sleeve', neck: 'Notch collar', mrp: 1899, price: 1499, colours: [['Teal', '#0F5257'], ['Sand', '#D8C3A5']], sizes: EXT, tags: ['co-ord', 'print', 'travel'], bestseller: true, age: 2, blurb: 'Our signature backwater wave print on a relaxed shirt and pant set.' },
  { title: 'Mul Mul Cotton Lounge Co-ord', category: 'co-ords', fabric: 'Mul Mul', occasion: 'Daily', setType: '2-piece', sleeve: 'Short sleeve', neck: 'Round neck', mrp: 1699, price: 1399, colours: [['Sage', '#9CAF88']], sizes: STD, tags: ['co-ord', 'lounge', 'cotton'], age: 15, blurb: 'Soft mul mul co-ord for slow mornings and long train rides.' },
  { title: 'Chanderi Kurti and Pant Co-ord', category: 'co-ords', fabric: 'Chanderi', occasion: 'Office', setType: '2-piece', sleeve: '3/4 sleeve', neck: 'V neck', mrp: 2499, price: 2199, colours: [['Powder Blue', '#8FB3D9']], sizes: STD, tags: ['co-ord', 'office', 'chanderi'], age: 45, blurb: 'A short Chanderi kurti with cigarette pants: polished enough for meetings.' },
  { title: 'Terracotta Cotton Shirt Co-ord', category: 'co-ords', fabric: 'Cotton', occasion: 'Office', setType: '2-piece', sleeve: 'Full sleeve', neck: 'Shirt collar', mrp: 1999, price: 1999, colours: [['Terracotta', '#C0603D']], sizes: EXT, tags: ['co-ord', 'office'], age: 55, blurb: 'A breezy cotton shirt and wide pant set in an earthy terracotta.' },
  // Long Dresses
  { title: 'Tiered Cotton Maxi Dress', category: 'long-dresses', fabric: 'Cotton', occasion: 'Daily', setType: 'Kurta only', sleeve: 'Short sleeve', neck: 'Round neck', mrp: 1899, price: 1599, colours: [['Mustard', '#D9A93B'], ['Navy', '#1F2F5C']], sizes: STD, tags: ['dress', 'maxi', 'cotton'], age: 10, blurb: 'A three-tier cotton maxi with pockets. Yes, real pockets.' },
  { title: 'Floral Georgette Anarkali Gown', category: 'long-dresses', fabric: 'Georgette', occasion: 'Festive', setType: 'Kurta only', sleeve: 'Full sleeve', neck: 'V neck', mrp: 3299, price: 2799, colours: [['Blush', '#E8A5A5']], sizes: STD, tags: ['dress', 'gown', 'festive', 'anarkali'], bestseller: true, age: 25, blurb: 'A floor-length georgette gown with a soft floral print and fully lined bodice.' },
  { title: 'Rayon A-Line Long Kurta Dress', category: 'long-dresses', fabric: 'Rayon', occasion: 'Office', setType: 'Kurta only', sleeve: '3/4 sleeve', neck: 'Mandarin collar', mrp: 1499, price: 1199, colours: [['Olive', '#6B7B3A']], sizes: EXT, tags: ['dress', 'office'], age: 30, blurb: 'An A-line kurta dress that goes from desk to dinner.' },
  { title: 'Banarasi Silk Floor-Length Gown', category: 'long-dresses', fabric: 'Banarasi', occasion: 'Wedding', setType: 'Kurta only', sleeve: 'Elbow sleeve', neck: 'Sweetheart neck', mrp: 4999, price: 4299, colours: [['Ruby', '#9B111E']], sizes: STD, tags: ['dress', 'gown', 'wedding', 'banarasi'], stock: 'low', age: 14, blurb: 'Rich Banarasi silk cut into a fitted, floor-length gown for receptions.' },
  // Plus Size
  { title: 'Plus Size Cotton Salwar Set', category: 'plus-size', fabric: 'Cotton', occasion: 'Daily', setType: '3-piece with dupatta', sleeve: '3/4 sleeve', neck: 'Round neck', mrp: 1999, price: 1599, colours: [['Teal', '#0F5257'], ['Coral', '#E26D5C']], sizes: PLUS, tags: ['plus size', 'cotton', 'everyday'], bestseller: true, age: 4, blurb: 'Generous, comfortable cotton salwar set with side pockets and an elastic-back pant.' },
  { title: 'Plus Size Chanderi Festive Set', category: 'plus-size', fabric: 'Chanderi', occasion: 'Festive', setType: '3-piece with dupatta', sleeve: 'Elbow sleeve', neck: 'V neck', mrp: 3499, price: 2999, colours: [['Gold', '#C9A227']], sizes: PLUS, tags: ['plus size', 'festive', 'chanderi'], age: 20, blurb: 'Festive Chanderi with zari buttas, cut with extra ease through bust and hip.' },
  { title: 'Plus Size Rayon Co-ord', category: 'plus-size', fabric: 'Rayon', occasion: 'Office', setType: '2-piece', sleeve: '3/4 sleeve', neck: 'Notch collar', mrp: 1999, price: 1699, colours: [['Black', '#1E1E24']], sizes: PLUS, tags: ['plus size', 'co-ord', 'office'], age: 50, blurb: 'A smart rayon co-ord that drapes well and travels without creasing.' },
  { title: 'Plus Size Georgette Party Anarkali', category: 'plus-size', fabric: 'Georgette', occasion: 'Party', setType: '3-piece with dupatta', sleeve: 'Full sleeve', neck: 'Round neck', mrp: 3999, price: 3499, colours: [['Wine', '#6D1A36']], sizes: PLUS, tags: ['plus size', 'party', 'anarkali'], age: 33, blurb: 'A floaty georgette Anarkali with embroidered yoke, made for evening functions.' },
];

const CARE: Record<string, string> = {
  Cotton: 'Hand wash cold separately for the first two washes. Dry in shade. Warm iron.',
  'Mul Mul': 'Gentle hand wash in cold water. Do not wring. Dry flat in shade.',
  Chanderi: 'Dry clean recommended. Store folded in muslin.',
  Banarasi: 'Dry clean only. Store wrapped in a soft cotton cloth, away from sunlight.',
  'Pure Silk': 'Dry clean only. Refold every few months to protect the zari.',
  Tissue: 'Dry clean only. Steam iron on low from the reverse.',
  Georgette: 'Dry clean recommended, or gentle hand wash cold. Do not bleach.',
  Rayon: 'Hand wash cold with mild detergent. Dry in shade. Iron on low.',
};

const SET_CONTENTS: Record<string, string> = {
  'Kurta only': 'Kurta / dress only.',
  '2-piece': 'Kurta and bottom.',
  '3-piece with dupatta': 'Kurta, bottom and dupatta.',
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const REVIEW_LINES = [
  ['Beautiful fabric', 'The colour is exactly like the photos and the fabric is so soft. Wore it all day without any discomfort.'],
  ['Perfect fit', 'Ordered my usual size and it fit perfectly. The size chart is accurate.'],
  ['Got so many compliments', 'Wore this to a family function and everyone asked where I bought it.'],
  ['Good quality for the price', 'Stitching is neat and the dupatta is lovely. Delivery was quick too.'],
  ['Nice, but runs slightly large', 'Lovely set. I would suggest going one size down if you are between sizes.'],
];
const REVIEWERS = ['Priya', 'Lakshmi', 'Divya', 'Anitha', 'Meena', 'Kavya', 'Revathi', 'Nandhini', 'Sowmya', 'Harini'];

async function main() {
  console.log('Clearing old data…');
  await db.$transaction([
    db.orderEvent.deleteMany(),
    db.returnRequest.deleteMany(),
    db.orderItem.deleteMany(),
    db.order.deleteMany(),
    db.review.deleteMany(),
    db.wishlistItem.deleteMany(),
    db.stockAlert.deleteMany(),
    db.productCollection.deleteMany(),
    db.productImage.deleteMany(),
    db.variant.deleteMany(),
    db.product.deleteMany(),
    db.collection.deleteMany(),
    db.banner.deleteMany(),
    db.testimonial.deleteMany(),
    db.reel.deleteMany(),
    db.coupon.deleteMany(),
    db.address.deleteMany(),
    db.otpCode.deleteMany(),
    db.user.deleteMany(),
    db.siteSetting.deleteMany(),
    db.newsletterSubscriber.deleteMany(),
    db.contactMessage.deleteMany(),
  ]);

  console.log('Collections…');
  for (const [i, c] of COLLECTIONS.entries()) {
    await db.collection.create({
      data: { slug: c.slug, title: c.title, description: c.description, image: img('tile', c.colour, c.title), sortOrder: i, showInNav: true, isCategory: true },
    });
  }
  // Automatic collection: any product tagged "wedding".
  await db.collection.create({
    data: { slug: 'wedding-edit', title: 'The Wedding Edit', description: 'Silks and gowns for every wedding function.', image: img('tile', '#9B111E', 'Wedding Edit'), ruleTag: 'wedding', sortOrder: 10, showInNav: false, isCategory: false },
  });

  console.log('Products…');
  const productIds: { id: string; slug: string; title: string; price: number; mrp: number; variants: { id: string; colour: string; size: string; sku: string }[]; image: string }[] = [];
  for (const [i, p] of PRODUCTS.entries()) {
    const slug = slugify(p.title);
    const variants = p.colours.flatMap(([colour, hex]) =>
      p.sizes.map((size) => {
        let stock = Math.floor(rand() * 14) + 2;
        if (p.stock === 'soldout') stock = 0;
        if (p.stock === 'low') stock = size === 'M' ? 2 : 0;
        return { colour, colourHex: hex, size, sku: `KY-${String(i + 1).padStart(3, '0')}-${colour.replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${size}`, stock };
      }),
    );
    const images = p.colours.flatMap(([colour, hex]) => [
      { url: img('product', hex, `${p.title} in ${colour}, front view`, 1), alt: `${p.title} in ${colour}, front view`, colour },
      { url: img('product', hex, `${p.title} in ${colour}, detail view`, 2), alt: `${p.title} in ${colour}, detail view`, colour },
    ]);
    const created = await db.product.create({
      data: {
        slug,
        title: p.title,
        description: `${p.blurb}\n\nDesigned in Coimbatore and stitched by our partner tailors in Tamil Nadu. Every piece is checked for finish, colour-fastness and fit before it is packed.`,
        category: p.category,
        fabric: p.fabric,
        occasion: p.occasion,
        setType: p.setType,
        sleeve: p.sleeve,
        neck: p.neck,
        tags: p.tags.join(','),
        mrp: p.mrp,
        price: p.price,
        careInfo: CARE[p.fabric],
        setContents: SET_CONTENTS[p.setType],
        fitNotes: p.category === 'plus-size' ? 'Model is 5\'4" and wears 3XL. Relaxed fit with extra ease at the bust and hip.' : 'Model is 5\'5" and wears S. Regular fit; take your usual size.',
        isBestseller: p.bestseller ?? false,
        featuredRank: p.bestseller ? i : 50 + i,
        salesCount: Math.floor(rand() * 120) + (p.bestseller ? 150 : 10),
        createdAt: daysAgo(p.age),
        seoTitle: `${p.title} | Kayal Clothing`,
        seoDescription: `${p.blurb} Free shipping above ₹999, COD available.`.slice(0, 160),
        images: { create: images.map((im, position) => ({ ...im, position })) },
        variants: { create: variants },
        collections: { create: [{ collection: { connect: { slug: p.category } } }] },
      },
      include: { variants: true },
    });
    productIds.push({ id: created.id, slug, title: p.title, price: p.price, mrp: p.mrp, variants: created.variants, image: images[0].url });

    // A few approved reviews per product.
    const reviewCount = Math.floor(rand() * 5) + (p.bestseller ? 4 : 1);
    let sum = 0;
    for (let r = 0; r < reviewCount; r++) {
      const rating = rand() > 0.25 ? 5 : rand() > 0.4 ? 4 : 3;
      const [title, body] = REVIEW_LINES[Math.floor(rand() * REVIEW_LINES.length)];
      sum += rating;
      await db.review.create({
        data: {
          productId: created.id,
          authorName: REVIEWERS[Math.floor(rand() * REVIEWERS.length)],
          rating,
          title,
          body,
          photos: r === 0 && p.bestseller ? JSON.stringify([img('tile', p.colours[0][1], 'Customer photo')]) : '[]',
          verified: true,
          status: 'APPROVED',
          createdAt: daysAgo(Math.floor(rand() * 60)),
        },
      });
    }
    await db.product.update({ where: { id: created.id }, data: { ratingAvg: sum / reviewCount, ratingCount: reviewCount } });
  }

  console.log('Banners, testimonials, reels, coupons…');
  await db.banner.createMany({
    data: [
      { title: 'The Festive Edit is here', subtitle: 'Chanderi, Banarasi and pure silk, woven for the season of lights.', ctaLabel: 'Shop festive', ctaLink: '/collections/festive-collection', image: img('banner', '#0F5257', 'The Festive Edit'), position: 0 },
      { title: 'New drop: Kayal Wave co-ords', subtitle: 'Our signature backwater print, in easy matching sets.', ctaLabel: 'Shop co-ords', ctaLink: '/collections/co-ords', image: img('banner', '#B23A48', 'Kayal Wave co-ords'), position: 1 },
      { title: 'Cool cottons for every day', subtitle: 'Soft block prints and mul mul, from ₹1,199.', ctaLabel: 'Shop cotton', ctaLink: '/collections/cotton-salwars', image: img('banner', '#1F7A5A', 'Everyday cottons'), position: 2 },
    ],
  });

  await db.testimonial.createMany({
    data: [
      { name: 'Sangeetha R.', location: 'Coimbatore', tag: 'Cotton Salwar', quote: 'The cotton is so soft and the colours have not faded after many washes. My go-to for office now.', rating: 5, photo: img('tile', '#2E3A87', 'Sangeetha'), position: 0 },
      { name: 'Aishwarya M.', location: 'Chennai', tag: 'Festive Set', quote: 'Wore the Chanderi set for Deepavali and got so many compliments. Fits beautifully.', rating: 5, photo: img('tile', '#0F5257', 'Aishwarya'), position: 1 },
      { name: 'Fathima S.', location: 'Madurai', tag: 'Plus Size', quote: 'Finally a brand that gets plus-size fits right. Comfortable and graceful.', rating: 5, photo: img('tile', '#E26D5C', 'Fathima'), position: 2 },
      { name: 'Deepa K.', location: 'Bengaluru', tag: 'Co-ord', quote: 'The wave print co-ord is my travel favourite. Quick delivery to Bengaluru too.', rating: 5, photo: img('tile', '#D8C3A5', 'Deepa'), position: 3 },
      { name: 'Janani V.', location: 'Tiruchirappalli', tag: 'Long Dress', quote: 'The maxi dress has pockets and it is so breezy. Ordered a second colour already.', rating: 4, photo: img('tile', '#D9A93B', 'Janani'), position: 4 },
      { name: 'Rekha P.', location: 'Hyderabad', tag: 'Party Wear', quote: 'Lovely sequin work, not itchy at all. Exchange for size was very smooth.', rating: 5, photo: img('tile', '#6D1A36', 'Rekha'), position: 5 },
    ],
  });

  const reelProducts = productIds.filter((p) => ['kayal-wave-print-rayon-co-ord', 'teal-chanderi-3-piece-set', 'sequin-georgette-sharara-set', 'floral-georgette-anarkali-gown'].includes(p.slug));
  await db.reel.createMany({
    data: reelProducts.map((p, position) => ({ title: p.title, videoUrl: '', poster: p.image, productSlug: p.slug, position })),
  });

  await db.coupon.createMany({
    data: [
      { code: 'VANAKKAM10', description: '10% off your first order (up to ₹500)', type: 'PERCENT', value: 10, maxDiscount: 500, firstOrderOnly: true },
      { code: 'FESTIVE15', description: '15% off orders above ₹2,499 (up to ₹1,000)', type: 'PERCENT', value: 15, minOrder: 2499, maxDiscount: 1000 },
    ],
  });

  console.log('Users and demo orders…');
  await db.user.create({ data: { name: 'Kayal Admin', email: 'admin@kayalclothing.in', passwordHash: await bcrypt.hash('Admin@123', 10), role: 'ADMIN' } });
  const customer = await db.user.create({
    data: {
      name: 'Priya Raman',
      email: 'customer@kayalclothing.in',
      phone: '9876500001',
      passwordHash: await bcrypt.hash('Customer@123', 10),
      addresses: { create: { name: 'Priya Raman', phone: '9876500001', line1: '24, Gandhi Street', line2: 'Saibaba Colony', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641011', isDefault: true } },
    },
  });

  const statuses = ['DELIVERED', 'DELIVERED', 'DELIVERED', 'SHIPPED', 'PACKED', 'PLACED'];
  const flow = ['PLACED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  for (let n = 0; n < 18; n++) {
    const age = Math.floor(rand() * 28);
    const status = n === 0 ? 'DELIVERED' : statuses[Math.floor(rand() * statuses.length)];
    const pick = productIds.filter((p) => p.variants.length)[Math.floor(rand() * productIds.length) % productIds.length];
    const v = pick.variants[Math.floor(rand() * pick.variants.length)];
    const qty = rand() > 0.8 ? 2 : 1;
    const subtotal = pick.price * qty;
    const shipping = subtotal >= 999 ? 0 : 79;
    const cod = rand() > 0.5;
    const total = subtotal + shipping + (cod ? 49 : 0);
    const created = daysAgo(n === 0 ? 3 : age);
    const reached = flow.indexOf(status);
    await db.order.create({
      data: {
        orderNo: `KY${String(created.getFullYear() % 100)}${String(created.getMonth() + 1).padStart(2, '0')}${String(created.getDate()).padStart(2, '0')}${String(100000 + n)}`,
        accessKey: crypto.randomBytes(18).toString('base64url'),
        userId: n < 6 ? customer.id : null,
        email: n < 6 ? 'customer@kayalclothing.in' : `guest${n}@example.com`,
        phone: n < 6 ? '9876500001' : `98765${String(10000 + n)}`,
        shipName: n < 6 ? 'Priya Raman' : `${REVIEWERS[n % REVIEWERS.length]} S.`,
        line1: '24, Gandhi Street',
        city: n % 3 === 0 ? 'Chennai' : 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: n % 3 === 0 ? '600017' : '641011',
        subtotal,
        shipping,
        codFee: cod ? 49 : 0,
        gstIncluded: Math.round((subtotal * 5) / 105),
        total,
        paymentMethod: cod ? 'COD' : 'RAZORPAY',
        paymentStatus: cod ? (status === 'DELIVERED' ? 'PAID' : 'PENDING') : 'PAID',
        status,
        courier: reached >= 2 ? 'Delhivery' : null,
        awb: reached >= 2 ? `DL${1000000 + n * 7919}` : null,
        deliveredAt: status === 'DELIVERED' ? daysAgo(n === 0 ? 1 : Math.max(0, age - 3)) : null,
        createdAt: created,
        items: { create: { productId: pick.id, productSlug: pick.slug, variantId: v.id, sku: v.sku, title: pick.title, colour: v.colour, size: v.size, price: pick.price, mrp: pick.mrp, qty, image: pick.image } },
        events: { create: flow.slice(0, reached + 1).map((s, k) => ({ status: s, note: k === 0 ? 'Order placed' : '', createdAt: new Date(created.getTime() + k * 86_400_000) })) },
      },
    });
  }

  console.log('\nDone. Demo logins:');
  console.log('  Admin:    admin@kayalclothing.in / Admin@123');
  console.log('  Customer: customer@kayalclothing.in / Customer@123 (phone 9876500001)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
