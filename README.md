# BasketIQ Full-Stack Scraping Comparison App

BasketIQ is a full-stack grocery price comparison system built for Indian quick-commerce discovery and checkout automation.

It includes:

- React + Vite frontend with live search, product cards, cart state, platform comparison, and checkout launch
- Node.js + TypeScript backend with Express, Axios-based network replication, and Playwright fallback scraping
- Separate collectors for Blinkit, Zepto, Swiggy Instamart, BigBasket, and JioMart
- Product normalization, brand extraction, quantity parsing, fuzzy matching, and per-platform cart totals
- Redis-backed caching with in-memory fallback
- Checkout automation flow that attempts to add cart items on the selected platform in a real browser session

## Architecture

```text
Client
  -> /api/search
  -> /api/compare
  -> /api/checkout

API Gateway (Express)
  -> Platform Collectors
      -> HTTP/network replication first
      -> Playwright fallback
  -> Normalization Layer
  -> Product Matching Engine
  -> Cache Layer (Redis or in-memory fallback)
  -> Response
```

## Project Structure

```text
/frontend              React app
/backend               Express + TypeScript scraper backend
/backend/src
  /cache
  /collectors
  /controllers
  /matching
  /routes
  /services
  /types
  /utils
```

## Stack

- Frontend: React, Vite, TypeScript
- Backend: Node.js, Express, TypeScript
- Scraping: Axios, Cheerio, Playwright, playwright-extra stealth
- Cache: Redis with in-memory fallback
- Matching: cosine similarity
- Logging: Winston
- Queue-ready dependency included: BullMQ

## What is implemented

### Frontend

- Debounced live search (`300ms`)
- Product cards with:
  - image
  - brand
  - full product title
  - quantity
  - price
  - add button
- Skeleton loading state
- Cart management using React context
- Platform comparison panel
- Cheapest platform highlight
- Checkout launch via backend automation

### Backend

- `GET /api/search?q=milk&lat=17.3850&lng=78.4867`
- `GET /api/compare?query=milk&lat=17.3850&lng=78.4867`
- `POST /api/compare`
- `POST /api/checkout`
- Parallel collector execution with partial-failure tolerance
- Cache key based on query + latitude + longitude
- Product normalization:
  - brand extraction
  - quantity extraction
  - punctuation cleanup
- Matching engine:
  - cleaned text
  - cosine similarity
  - best-per-platform candidate selection for cart comparisons
- Checkout automation:
  - launch browser
  - open selected platform
  - search each item
  - click best matching product's add button where possible
  - open cart page

## Important realism note

This project is intentionally built to be realistically implementable without official APIs, but these platforms change frequently:

- selectors will require ongoing maintenance
- some platforms may gate results behind location, cookies, anti-bot checks, or dynamic APIs
- checkout automation can break whenever product cards or cart flows change

That is normal for scraper-driven systems. The architecture is designed so each collector can be updated independently.

## Setup

### 1. Install dependencies

```powershell
cd C:\Users\nadel\OneDrive\Desktop\basket
npm install
```

### 2. Install Playwright Chromium

```powershell
npx playwright install chromium
```

### 3. Create environment file

```powershell
copy .env.example .env
```

### 4. Start development mode

```powershell
npm run dev
```

This starts:

- frontend: [http://localhost:3000](http://localhost:3000)
- backend: [http://localhost:4000](http://localhost:4000)

The Vite frontend proxies `/api/*` calls to the backend automatically.

### 5. Production-style run

Build everything:

```powershell
npm run build
```

Start the backend server, which also serves `frontend/dist` if it exists:

```powershell
npm run start
```

Then open:

- [http://localhost:4000](http://localhost:4000)

## Environment Variables

Use this root `.env` file:

```env
PORT=4000
REDIS_URL=
CACHE_TTL_SECONDS=120
REQUEST_TIMEOUT_MS=8000
MAX_RESULTS_PER_PLATFORM=12
PLAYWRIGHT_HEADLESS=true
PROXY_URL=
```

### Notes

- `REDIS_URL` is optional. If missing, the backend falls back to in-memory caching.
- `PROXY_URL` is optional and reserved for anti-bot hardening.
- `PLAYWRIGHT_HEADLESS=false` is useful when debugging checkout flows.

## API

### Health

```http
GET /api/health
```

Response:

```json
{
  "success": true,
  "status": "ok",
  "time": "2026-04-05T08:30:00.000Z"
}
```

### Search

```http
GET /api/search?q=milk&lat=17.3850&lng=78.4867
```

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "Blinkit-abc123",
      "brand": "Amul",
      "name": "Amul Toned Milk 500 ml",
      "quantity": "500 ML",
      "price": 27,
      "platform": "Blinkit",
      "deliveryTime": "8 mins",
      "image": "https://..."
    }
  ]
}
```

### Compare a single query

```http
GET /api/compare?query=milk&lat=17.3850&lng=78.4867
```

### Compare a cart

```http
POST /api/compare
Content-Type: application/json
```

Body:

```json
{
  "lat": 17.385,
  "lng": 78.4867,
  "cart": [
    {
      "name": "Amul Milk 500 ml",
      "brand": "Amul",
      "quantity": "500 ml"
    },
    {
      "name": "Freedom Refined Sunflower Oil 1L",
      "brand": "Freedom",
      "quantity": "1L"
    }
  ]
}
```

Response:

```json
{
  "success": true,
  "data": [
    {
      "product": "Amul Amul Milk 500 ml",
      "prices": [
        { "platform": "Blinkit", "price": 27, "image": "https://..." },
        { "platform": "Zepto", "price": 26, "image": "https://..." }
      ],
      "cheapest": "Zepto"
    }
  ],
  "platforms": [
    {
      "platform": "Zepto",
      "total": 161,
      "available": true,
      "unavailableItems": [],
      "deliveryTime": "12 mins"
    }
  ],
  "cheapestPlatform": "Zepto"
}
```

### Checkout automation

```http
POST /api/checkout
Content-Type: application/json
```

Body:

```json
{
  "lat": 17.385,
  "lng": 78.4867,
  "platform": "Blinkit",
  "cart": [
    {
      "name": "Amul Milk 500 ml",
      "brand": "Amul",
      "quantity": "500 ml"
    }
  ]
}
```

Response:

```json
{
  "success": true,
  "checkoutUrl": "https://blinkit.com/cart",
  "platform": "Blinkit"
}
```

## Platform Collector Strategy

Each platform collector implements:

```ts
async function searchProducts(query: string, lat: number, lng: number): Promise<Product[]>
```

Flow:

1. Build the platform search URL
2. Attempt HTTP-based extraction via Axios/Cheerio
3. If no usable products are found, fall back to Playwright
4. Extract:
   - image
   - full title
   - price
   - delivery time
5. Normalize the result before returning it

## Current limitations

- Location is accepted by the API and available to collectors, but some platforms still require additional location-setting browser steps for precise inventory
- Checkout automation depends on live selector compatibility
- Anti-bot protections may require proxies and rotating identities in heavier usage
- The current matching engine is cosine-similarity based and does not yet use embeddings

## Recommended next upgrades

1. Add Redis + BullMQ job orchestration for heavy checkout sessions
2. Persist browser cookies per user session for more reliable cart redirects
3. Add proxy pool support and user-agent rotation policies per collector
4. Add screenshot capture and HTML dumps on collector failure for easier maintenance
5. Add Postgres/Mongo persistence for trending products and historical price tracking
