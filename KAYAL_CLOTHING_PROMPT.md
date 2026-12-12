# Build Prompt: Kayal Clothing

Copy everything below the line into your AI coding tool (Claude Code, Cursor, v0, Bolt, Lovable and similar tools).

---

## Role & goal

You are a senior full-stack engineer and e-commerce designer. Build **Kayal Clothing**, a production-ready, mobile-first online store for **women's Indian ethnic wear**: salwar suits, kurta sets, Anarkalis, co-ords, long dresses and festive silk. The audience is Indian women aged 22–55 who shop mostly on their phones and pay in INR.

**Brand:** "Kayal" (கயல்) is a Tamil word for the carp fish, a classical symbol of graceful eyes and good fortune, and it also suggests calm backwaters. The brand is homegrown, based in Tamil Nadu, and makes traditional clothes that are comfortable enough to wear every day.
- Tagline: **"Grace that flows."**
- Tone: warm, rooted and honest, never loud. Use short sentences and an occasional Tamil word, such as *Vanakkam* in the welcome.
- All branding, copy, imagery and the founder story must be **original**. Use the reference store only for the feature set and page structure. Do not copy its name, text, images or story.

## Tech stack (change if you prefer)

- **Frontend:** Angular 22 (standalone components, signals, zoneless), TypeScript, Bootstrap 5 (grid and utilities), Angular Material (dialogs, menus, sliders, bottom sheets)
- **Backend:** a separate Next.js app used only as a JSON API (route handlers under `/api`), with Prisma on **Supabase (PostgreSQL)**. Use the transaction pooler for the app and the session pooler for migrations. All data goes through the backend: the browser never talks to Supabase directly, and row-level security with no policies keeps Supabase's public REST API out of the tables. The Angular dev server proxies `/api` to the backend.
- **Auth:** phone OTP and email/password login, issued by the API as a signed JWT that Angular sends as a Bearer token. NextAuth and Clerk are not used, because they expect a Next.js frontend. Guests can check out without an account and view their order through a private link.
- **Payments:** Razorpay (UPI, cards, net banking, wallets) and Cash on Delivery
- **Images:** Cloudinary or a similar service, with responsive, lazy-loaded images
- **Email/SMS:** order confirmations through Resend (email) and an SMS/WhatsApp provider
- **Deploy:** Vercel, with seeded demo data so the app runs right after cloning

## Visual design system

- **Palette:**
  - Kayal Teal `#0F5257` (primary, buttons and links)
  - Temple Gold `#C9A227` (accents, badges and dividers)
  - Kumkum Red `#B23A48` (sale badges and alerts)
  - Ivory `#FAF6EF` (page background)
  - Charcoal `#2B2B2B` (text)
  - Sand `#E8DFD0` (cards and borders)
- **Type:** a serif display face for headings, such as *Cormorant Garamond* or *Playfair Display*, and a clean sans-serif for UI and body text, such as *Inter* or *Mulish*. The logo is set in spaced capitals: **K A Y A L**.
- **Motifs:** a subtle fish-eye or wave line motif used as section dividers, generous whitespace, rounded-sm corners and soft shadows. Product photos come first.
- Must meet WCAG AA contrast, have visible focus states and support reduced motion.

## Information architecture

**Top navigation:** Home · Shop ▾ · New Arrivals · Sale · About Us · Contact
**Shop dropdown:** All · Festive Collection · Cotton Salwars · Party Wear Salwars · Co-ords · Long Dresses · Plus Size
**Header right:** Search, Wishlist, Account and Cart (with a count badge). The header sticks to the top when the user scrolls.

**Product attributes** (use these as filters, not just words in the product title):
- Category
- Fabric: Cotton, Mul Mul, Chanderi, Banarasi, Pure Silk, Tissue, Georgette, Rayon
- Occasion: Daily, Office, Festive, Wedding, Party
- Colour
- Size: XS–4XL, with Plus Size up to 6XL
- Set type: kurta only, 2-piece, or 3-piece with dupatta
- Sleeve and neck style

## Pages & features

### 1. Home page (in this order)
1. **Announcement bar**, which can rotate: "Free shipping above ₹999 · COD available · Easy 7-day exchange"
2. **Header** (described above)
3. **Hero banner carousel** that admins can manage from the dashboard (for example, Festive Sale or New Drop), with a CTA button
4. **Trust strip** with icons: Fast Delivery · Homegrown in Tamil Nadu · Secure Payments · Quality Checked
5. **Shop by Category**: six image tiles
6. **New Arrivals**: a swipeable product carousel with a "View all" link
7. **Best Sellers**: a product grid
8. **Shop by Occasion**: Daily, Office, Festive and Wedding guest
9. **Customer Love**: average star rating with review count, photo testimonials and a "Verified buyer" tick
10. **Watch & Shop**: short vertical reel videos, each linked to its product
11. **Our Story**: an original founder story with an image and a "Read more" link to About Us
12. **Why Kayal**: three pillars: Rooted in Tradition, Quality Checked Before Dispatch, Delivered Across India
13. **Instagram grid**: six tiles that link to @kayalclothing
14. **Newsletter signup**: offer 10% off the first order
15. **Footer**: shop links, help links (Shipping, Returns & Exchange, Size Guide, FAQ, Track Order), policies (Privacy, Terms, Refund), contact details, social icons, payment icons and © Kayal Clothing

### 2. Collection / listing page
- Banner with the collection title and product count
- **Filters**:
  - On desktop, a sidebar; on mobile, a bottom-sheet drawer
  - Filter by availability, price range slider (₹), size, colour swatches, fabric, occasion, set type and discount %
  - Show the active filters as chips that can be removed, and a "Clear all" button
- **Sort:** Featured, Best selling, Newest, Price low→high, Price high→low, Discount, A–Z and Z–A
- **Grid:** 2 columns on mobile, 3 on tablet, 4 on desktop. Use infinite scroll or "Load more".
- **Product card:**
  - Swap to the second image on hover
  - Badges: New, Sale −X%, Bestseller, Only 2 left, Sold out
  - Wishlist heart and colour swatch dots
  - Price with the MRP struck through
  - Quick Add (opens a size picker) and Quick View modal
- Sold-out items show "Notify me" instead of "Add to cart" and sort to the end of the list.

### 3. Product detail page
- **Images:** a gallery with thumbnails, pinch and hover zoom, a full-screen view and an optional video
- **Details:** title, star rating with review count, price, MRP and "You save ₹X (Y%)", and "Inclusive of all taxes"
- **Colour variants:** shown as swatches that switch the product without reloading the page. Model these as variants of one product, not as duplicate products.
- **Size selector:** a **Size Chart** modal in inches and cm with a how-to-measure illustration, plus a low-stock warning for each size
- **Purchase:** quantity, **Add to Cart**, **Buy Now** and Wishlist buttons
- **Delivery:** pincode checker that shows the estimated delivery date and whether COD is available
- **Accordions:** Description, Fabric & Care, What's in the set, Fit notes (model height and size worn), Shipping & Returns
- **Contact:** WhatsApp "Ask about this product" button, which pre-fills the product name and link
- **Reviews:** star breakdown, photo reviews, filter by rating and a "Write a review" button that only verified buyers can use
- **Related products:** "Complete the look" and "You may also like" carousels, plus a Recently Viewed carousel
- **On mobile:** the Add to Cart bar sticks to the bottom of the screen

### 4. Cart & checkout
- **Slide-out cart drawer and a full cart page:**
  - Edit quantity or size, remove items and move them to the wishlist
  - Coupon code field
  - Progress bar: "Add ₹X more for free shipping"
- **Checkout** (single page with steps):
  - Contact, then address (auto-fill city and state from the pincode, save multiple addresses), then delivery, then payment
  - Payment options: Razorpay or Cash on Delivery. COD may carry an optional fee and be limited to certain pincodes or a maximum cart value.
  - Order summary with GST shown separately
- **Order confirmation page**, followed by an email and an SMS/WhatsApp message

### 5. Customer account
- Order history and order details with a tracking timeline (Placed → Packed → Shipped → Out for delivery → Delivered)
- Return or exchange requests (7-day window, reason and photo upload)
- Wishlist, saved addresses and profile

### 6. Content pages
- About Us (original brand story, the craftspeople and the values)
- Contact (form, WhatsApp, email, phone, business hours and a map)
- FAQ, Size Guide and Track Order (search by order ID and phone)
- Shipping, Returns & Exchange, Privacy and Terms

### 7. Search
- Instant search with suggestions, product thumbnails and popular searches
- Tolerates typos: "chanderi" should also match "chandheri"

### 8. Admin dashboard (`/admin`, admin role only)
- **Products:** create, edit and delete products with variants (colour × size), stock per SKU, MRP and sale price, multiple images, tags and SEO fields. Support CSV import.
- **Collections:** create collections, including automatic ones based on rules (for example, tag = festive)
- **Orders:** list with filters, status updates, invoice PDF, shipping label and AWB number entry
- **Customers, coupons and reviews:** manage customers, create percentage, flat-amount and free-shipping coupons, and moderate reviews
- **Storefront content:** edit homepage banners, the announcement bar and testimonials
- **Reports:** sales overview with revenue, orders, average order value (AOV), top products and low-stock alerts

## Non-functional requirements
- **Performance:** Lighthouse score of at least 90 on mobile. Use lazy-loaded routes, lazy images with explicit width and height (NgOptimizedImage once a real image CDN is in place) and skeleton loaders. Add Angular SSR or prerendering for product and collection pages before launch, so crawlers get full HTML.
- **SEO:** clean URLs (`/collections/cotton-salwars` and `/products/teal-chanderi-3-piece-set`), meta and Open Graph tags, Product, Breadcrumb and Review JSON-LD, a sitemap and robots.txt.
- **Analytics:** GA4 and Meta Pixel events: view_item, add_to_cart, begin_checkout and purchase.
- **Security:** validate input with Zod, rate-limit OTP and login, and verify Razorpay webhooks with signature checks. Store no card data.
- **Localisation:** INR formatting (₹1,399), Indian address format and pincode validation. Prepare for adding Tamil later through i18n.
- **Floating WhatsApp chat button** on every page.

## Seed data
- **Products:** 24 realistic demo products across all categories, priced ₹1,199–₹4,499, with some on sale and a few sold out
- **Images:** generated SVG placeholder illustrations served by the API (no third-party photos to license), with alt text
- **Other content:** six testimonials, three homepage banners, two coupons (`VANAKKAM10` and `FESTIVE15`) and one admin user

## Deliverables
1. A complete, runnable codebase with a README covering setup, environment variables and the seed command
2. A Prisma schema covering Product, Variant, Collection, Order, OrderItem, User, Address, Review, Coupon, Banner and Wishlist
3. Reusable components: ProductCard, FilterDrawer, SizeChartModal, CartDrawer and ReviewList
4. Basic tests for the cart, the checkout flow and the pricing and coupon logic

Build it in this order: design system → data model and seed data → catalogue (home, listing, product) → cart and checkout → account → admin → SEO and performance pass. After each step, summarise what you built and what comes next.
