# 🛍️ Trend Nest – Modern E-Commerce Web Application

**Trend Nest** is a responsive, end-to-end e-commerce web application offering a seamless online shopping experience across clothing, footwear, electronics, and accessories. Built with a modular frontend architecture, Firebase authentication, and a complete checkout flow in Indian Rupees (`₹`).

🌐 **Live Demo:** [trendnest-store.vercel.app](https://vercel.app)

---

## ✨ Key Features

- **Modern Storefront & Catalog (`index.html`, `products.html`):**
  - Promotional hero banners, seasonal discount callouts, and trust highlights (Free Delivery, Easy Returns, 24/7 Support).
  - Real-time product search and category filtering (*All Items, Clothing, Shoes, Electronics, Accessories*).
  - Dynamic product cards displaying discount tags, ratings, and pricing in `₹`.
- **User Authentication (`firebase-config.js`):**
  - Secure email/password **Sign Up** and **Log In** modal powered by **Firebase Authentication**.
  - Persistent user session states alongside a **Guest Checkout** option.
- **Interactive Slide-Out Cart:**
  - Add/remove products, adjust item quantities (`+`/`-`), and view real-time subtotal and free-delivery calculations.
- **Multi-Step Checkout & Payment Simulation (`checkout.html`):**
  - Shipping address form with input validation (10-digit mobile number, 6-digit pincode).
  - Live order summary and simulated payment options (**UPI Instant Payment**, **Cash on Delivery**, and **Credit/Debit Card**).

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3 (Flexbox & CSS Grid), Vanilla JavaScript (ES6+)
- **Authentication:** Firebase Authentication
- **Backend / Server Setup:** Node.js (`server.js`)
- **Deployment & Hosting:** Vercel

---

## 📂 Project Structure

```text
trendnest-store/
├── index.html          # Main landing page & featured storefront
├── products.html       # Full product catalog & filtering view
├── checkout.html       # Shipping details & payment simulation page
├── style.css           # Global styling, responsive layouts & modals
├── app.js              # Core application logic & UI interactions
├── script.js           # Cart management & DOM manipulation
├── products.js         # Product dataset & rendering logic
├── firebase-config.js  # Firebase initialization & auth handlers
├── server.js           # Server configuration
└── README.md           # Project documentation
```

---

## 🚀 Getting Started Locally

To run this project locally on your machine:

1. **Clone the repository:**
   ```bash
   https://github.com/amulyaks1505-spec/trendnest-store
   ```
2. **Navigate to the project directory:**
   ```bash
   cd trendnest-store
   ```
3. **Run the application:**
   - Open `index.html` directly in your browser (or use the **Live Server** extension in VS Code), or run `node server.js` if using the Node server.

---

## 🔒 Security & Production Checklist

- Deploy `firestore.rules` and `firestore.indexes.json` (`firebase deploy --only firestore:rules,firestore:indexes`).
- Enable **Firebase App Check** and restrict the Firebase Web API key to authorized production domains in Google Cloud Console.
- Before accepting real payments, compute totals and verify signed payment webhooks (HMAC) server-side.
- Micro-interactions in `style.css` automatically respect `prefers-reduced-motion`.

---

## 👤 Author

**Amulya K S**
- GitHub: [@amulyaks1505-spec](https://github.com)
- Live Project: [Trend Nest Store](https://vercel.app)
-
