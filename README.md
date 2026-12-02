# LuxuryStore

A complete online store: a storefront in black, gold and white, an admin console that controls everything, and an installable phone app (the same site, installed from the browser).
Next.js 16 · TypeScript · Tailwind v4 · Prisma 6 + PostgreSQL · Zod. All free and open source.

## What shoppers get
Home with hero banners, categories, best sellers and offers · shop with search, filters and sorting · product pages with galleries, specifications and reviews (verified-buyer badge) · wishlist · cart with coupons · guest or signed-in checkout (Cash on Delivery, and online payment with Razorpay when keys are set) · order tracking · account, addresses and order history · order e-mails.

## What the admin controls (Admin console, `/admin`)
Products (prices, compare-at price, stock, multiple photos, specifications, CSV import, inline price and stock edits) · categories · orders (status flow, tracking note, invoice, e-mails to the shopper) · customers · other admins · coupons · home banners · **Appearance: pick one of three looks or set every colour, change the store name, logo and announcement, and the live store follows at once** · shipping and Cash on Delivery · reviews · subscribers · audit log.

## Phone app
Open the store on a phone and choose "Install" (Android) or Share, then "Add to Home Screen" (iPhone). It opens full screen with a bottom tab bar (Home, Shop, Wishlist, Cart), works with a poor connection and shows an offline page. The cart stays on the phone.

## Run it
```bash
npm install
docker run -d --name shop-db -e POSTGRES_USER=shop -e POSTGRES_PASSWORD=shop -e POSTGRES_DB=shop -p 5443:5432 postgres:16-alpine
cp .env.example .env     # set DATABASE_URL and a long random AUTH_SECRET
npm run db:push
ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='a long password 1' npm run db:seed
npm run dev              # http://localhost:3000
```
The store starts **empty**: no sample products or pictures. Sign in at `/login` with the admin account, then add categories, products (real photos), banners and your colours.

| Variable | What it is |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Secret that signs sessions (32+ random characters) |
| `APP_URL` | Public address (used in e-mails) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Create the first admin when there are no users |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Turn on online payments (free test keys work) |
| `MAIL_FROM` with `AZURE_*`, or `SMTP_*` | Send e-mails (otherwise they are only logged) |

Deploy: the `Dockerfile` works on Render's free plan; on start it applies the schema, adds default settings and creates the first admin.
