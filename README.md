# Single-Restaurant Food Delivery App

A lightweight full-stack web app tailored for a **single restaurant**: browse menu, add to cart, place orders, and track order status (mock).

## Features
- Single-restaurant menu with categories
- Cart with quantity controls and price calc (localStorage)
- Checkout form (name, phone, address) and order placement
- Order status page with live polling (mock prep → out for delivery → delivered)
- Admin-lite endpoint to mark order status (via REST)
- Simple JSON-file storage (no external DB); swap later to Mongo/Postgres if needed
- Mobile-friendly, clean UI

## Tech
- **Frontend:** Vanilla HTML/CSS/JS (no build step)
- **Backend:** Node.js + Express (CORS enabled)
- **Storage:** JSON files in `backend/data/`

## Quick Start
1. Install Node.js 18+.
2. In one terminal:
   ```bash
   cd backend
   npm install
   npm start
   ```
   Backend runs on `http://localhost:4000` by default.
3. In another terminal, serve the frontend (either way):
   ```bash
   # Option A: simple Python server
   cd ../frontend
   python3 -m http.server 5173

   # Option B: Node http-server (if installed)
   npx http-server -p 5173
   ```
   Then open `http://localhost:5173` in your browser.

> The frontend origin and backend origin are different in dev; CORS is already enabled in the backend.

## Configuration
- Copy `.env.example` to `.env` in `backend/` and adjust as needed.
- Default ports: BACKEND 4000, FRONTEND 5173.
- To change the restaurant name/logo/colors, edit `frontend/assets/theme.css` and `frontend/index.html`.

## Admin: Update Order Status
Use a REST client (curl/Postman) to change an order status:
```bash
# Set status to "out-for-delivery"
curl -X PATCH http://localhost:4000/api/orders/<ORDER_ID>/status   -H "Content-Type: application/json"   -d '{"status":"out-for-delivery"}'
```

Valid statuses: `preparing`, `out-for-delivery`, `delivered`, `cancelled`.

## Notes
- This is a starter kit inspired by common single-restaurant flows. Replace images and menu as you like.
- No payments are implemented (add Stripe/Razorpay later).
