# Kapada: Clothing Store (React Native + Node API)

A mobile clothing store app.

- `mobile/`: Expo React Native app 
- `server/`: Node.js, Express 5, MongoDB (Mongoose), JWT auth with rotating refresh tokens

## Features

**Shopper app**
- Home with featured, new and sale sections, categories, search, filters, sorting and infinite scroll
- Product page with image gallery, colour and size picker, live stock, reviews and related items
- Wishlist, shopping bag, promo codes and free-delivery progress
- Checkout with saved addresses, Cash on Delivery or Khalti
- Order list, status timeline
- Register, sign in, profile and address management
- Dark mode, pull-to-refresh, loading, empty and error states

**API**
- 15-minute access tokens and rotating 30-day refresh tokens
- Helmet, CORS allow-list, rate limiting and compression
- Server-side pricing, stock reservation and restock on cancel
- Admin API for products, orders, coupons and stats
- Seed script with 16 products and 2 coupons

## Run it locally

### API
```bash
cd server
cp .env.example .env        # set MONGODB_URI and both JWT secrets
npm install
npm run seed                # demo products + coupons WELCOME10, SAVE500
npm run dev                 # http://localhost:4000 (GET /health)
```
To become an admin, register in the app, then run `npm run make-admin -- you@example.com`.

### App
```bash
cd mobile
cp .env.example .env        # EXPO_PUBLIC_API_URL (10.0.2.2 = Android emulator to your PC)
npm install
npx expo start
```
Payments and deep links need a real build (APK), not Expo Go.

## Build an Android APK on GitHub
Add a repository secret `API_URL` (your deployed API), then run **Actions → Build Android APK**. The APK appears as a workflow artifact and is signed with the debug key.

## Known limitations
- No admin screens in the app; admin tasks use `/api/admin/*`
- No push notifications, email password reset or social login
- Single currency (NPR by default) and flat delivery fee with a free-over threshold
- No automated tests yet