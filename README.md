# Kayal Clothing

An online store for women's ethnic wear: salwar sets, kurtas, co-ords, long dresses and festive silks, homegrown in Tamil Nadu.

| Folder | What it is |
|---|---|
| `frontend/` | Angular 22 storefront and admin (Bootstrap 5 + Angular Material) |
| `backend/` | Next.js 16, used only as a JSON API under `/api`, with Prisma |
| Supabase | PostgreSQL database holding all store data |

The browser only talks to the backend: the Angular dev server proxies `/api` to it, and the backend reads and writes Supabase through Prisma. The browser never connects to Supabase directly, and a migration locks Supabase's public REST API out of the tables (see [Database](#database-supabase)).

## Quick start

You need Node 22+ and npm, and a Supabase project (the free tier is enough).

```bash
# 1. API
cd backend
npm install
cp .env.example .env          # set JWT_SECRET, DATABASE_URL and DIRECT_URL (see below)
npm run db:migrate            # creates the tables in Supabase
npm run db:seed               # demo catalogue, orders, users, coupons
                              #   …or npm run db:copy-sqlite to bring over an existing prisma/dev.db
npm run dev                   # http://localhost:3000

# 2. Storefront (in a second terminal)
cd frontend
npm install
npm start                     # http://localhost:4200
```

If you change `frontend/angular.json` or `proxy.conf.json`, restart `npm start`, because the dev server doesn't reload them.

### Demo logins

| Role | Email | Password | Phone (OTP) |
|---|---|---|---|
| Admin | `admin@kayalclothing.in` | `Admin@123` | – |
| Customer | `customer@kayalclothing.in` | `Customer@123` | `9876500001` |

With no SMS provider configured and `DEV_SHOW_OTP="true"`, the OTP is shown on the login screen and printed in the API console.

### Coupons

- `VANAKKAM10`: 10% off your first order, up to ₹500.
- `FESTIVE15`: 15% off orders of ₹2,499 or more, up to ₹1,000.

### Payments

If the `RAZORPAY_*` keys are empty, checkout uses **mock payments**: a dev-only dialog where you choose success or failure. Add test keys from the Razorpay dashboard to use real Checkout. Point the webhook at `/api/payments/razorpay/webhook` with the `payment.captured` and `payment.failed` events.

## Database (Supabase)

### 1. Connect

1. Create a project at [supabase.com](https://supabase.com). Note the database password you choose.
2. In the dashboard, open **Connect → ORMs → Prisma** and copy the two strings into `backend/.env`:
   - `DATABASE_URL`: the **transaction pooler**, port **6543**, ending `?pgbouncer=true&connection_limit=1`. The running API uses it.
   - `DIRECT_URL`: the **session pooler**, port **5432**. Migrations, the seed and the copy script use it.

   If the password has special characters, URL-encode them (`@` → `%40`, `#` → `%23`). Use the pooler hosts rather than `db.<ref>.supabase.co`, which is IPv6-only.
3. Run `npm run db:migrate`. It applies the migrations in `backend/prisma/migrations/`:
   - `…_init` creates the 22 tables.
   - `…_lock_down_supabase_api` turns on row-level security and revokes access for the `anon` and `authenticated` roles. Supabase's auto-generated REST API, and anyone holding the public anon key, then can't read users, OTPs, addresses or orders. The backend connects as `postgres`, which isn't affected.

### 2. Fill it

Use one of these:

- **Demo data:** `npm run db:seed`. It wipes the tables and loads the demo catalogue.
- **Your existing local data:** `npm run db:copy-sqlite` copies everything from `backend/prisma/dev.db`, or a path you pass after `--`.
  - It copies all tables in one transaction, parents before children, and checks the row counts at the end. If anything fails, nothing is written.
  - It refuses to write into tables that already contain data, so it can't duplicate rows. To run it again, empty the tables first. Supabase's SQL editor or `npm run db:studio` work for this.

### Changing the schema later

Edit `prisma/schema.prisma`, then run `npm run db:migrate:new -- --name what_changed`. That writes a new SQL migration for you to review and commit. Apply it with `npm run db:migrate`, both locally and on deploy. `migrate:new` needs a shadow database; Prisma can create one in Supabase, or set `SHADOW_DATABASE_URL`.

## Store rules (in `backend/src/lib/config.ts`)

| Rule | Value |
|---|---|
| Free shipping | ₹999 or more, before discounts |
| Shipping fee | ₹79 |
| COD fee | ₹49. COD is allowed up to ₹10,000 and not in J&K, the North-East or Andaman. |
| GST | Included in prices: 5% if the unit price is ₹2,500 or less, otherwise 18% |
| Returns | Requested within 7 days of delivery |
| "New" badge | Products added in the last 30 days |
| Low stock | 3 or fewer pieces left |

## Environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Supabase transaction pooler (port 6543, `pgbouncer=true`), used by the API |
| `DIRECT_URL` | Supabase session pooler (port 5432), used by migrations, the seed, the copy script and tests |
| `TEST_DATABASE_URL` | Optional. Where tests run; defaults to `DIRECT_URL` with `schema=kayal_test` |
| `JWT_SECRET` | Signs login tokens. Required; use a long random string. |
| `FRONTEND_ORIGIN` | Allowed CORS origin for the storefront |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Real payments; leave empty for mock payments |
| `RESEND_API_KEY`, `EMAIL_FROM` | Order emails; empty prints them to the console |
| `SMS_PROVIDER_API_KEY` | OTP and order SMS; the provider call is a stub to fill in |
| `DEV_SHOW_OTP` | Returns the OTP in the API response. **Never `true` in production.** |
| `WHATSAPP_NUMBER` | Chat button and "Ask on WhatsApp" links |

The frontend's analytics IDs (`ga4Id`, `metaPixelId`) and `siteUrl` are in `frontend/src/environments/`. Analytics does nothing until the IDs are set.

## Tests

```bash
cd backend  && npm test         # pricing, coupons, GST, search, pincode, checkout integration (34 tests)
cd frontend && npx ng test --watch=false   # cart maths, filter chips, INR formatting
```

Backend tests need a Postgres database. Each run drops, recreates and seeds a separate `kayal_test` schema in your Supabase database, so the store's own `public` tables are never touched. The setup refuses to reset `public`. To run tests somewhere else, set `TEST_DATABASE_URL`.

## Admin

Go to `/admin` after logging in as the admin. It has:

- **Dashboard**: revenue, orders, average order value, top products and low stock.
- **Products**: variants and stock, plus CSV import.
- **Orders**: status changes (an AWB is required for Shipped), returns, invoice and shipping-label printing.
- **Customers**, **Coupons**, and **Reviews** (moderation).
- **Content**: banners, testimonials, reels, collections and site settings.

## Going to production

1. **Database**: set `DATABASE_URL` and `DIRECT_URL` on the host, and run `npm run db:migrate` as part of each deploy. On a paid Supabase plan, also turn on point-in-time recovery or daily backups.
2. **Uploads**: admin image uploads are saved to `backend/uploads/`. That folder isn't persistent on serverless hosts such as Vercel, so move uploads to Supabase Storage, Cloudinary or S3 before deploying there.
3. **Hosting**:
   - Deploy `backend/` as a Next.js app.
   - Build `frontend/` with `npm run build` and host `dist/frontend/browser` as a static site.
   - Rewrite `/api/*` and `/sitemap.xml` to the backend, and send other unknown paths to `index.html`.
4. **Secrets**: set `DEV_SHOW_OTP="false"`, connect a real SMS provider in `backend/src/lib/notify.ts`, and add Razorpay live keys and the webhook secret.
5. **SEO**: the storefront renders in the browser. Titles, meta tags and JSON-LD are set per page, but add Angular SSR or prerendering for product and collection pages so crawlers and link previews get full HTML.

## Known gaps

- No SSR or prerendering yet (see above). Lighthouse has not been measured.
- Product images and banners are generated SVG placeholders from `/api/img/...`. Replace them with real photos through the admin.
- Reels have no videos in the seed data.
- The SMS provider is a stub. The Tamil translation isn't set up yet; the copy is ready to be extracted for i18n.
- Rate limiting is in memory, so it applies per server instance. Use Redis or Upstash for several instances.
