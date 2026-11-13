// Sample product catalog with high quality images and prices in Indian Rupees (₹)
const products = [
  // --- CLOTHING ---
  {
    id: 1,
    name: "Classic Denim Jacket",
    category: "Clothing",
    price: 1999,
    originalPrice: 3499,
    rating: 4.6,
    reviews: 128,
    description: "Premium washed cotton denim jacket with a relaxed fit and durable metal buttons.",
    image: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 2,
    name: "Pure Cotton Casual Shirt",
    category: "Clothing",
    price: 899,
    originalPrice: 1499,
    rating: 4.4,
    reviews: 95,
    description: "Breathable slim-fit cotton shirt perfect for daily work, college, or casual outings.",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 3,
    name: "Oversized Minimalist Hoodie",
    category: "Clothing",
    price: 1499,
    originalPrice: 2299,
    rating: 4.8,
    reviews: 210,
    description: "Cozy fleece pullover hoodie with a spacious kangaroo pocket and ribbed cuffs.",
    image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=700&q=80"
  },

  // --- SHOES ---
  {
    id: 4,
    name: "Air-Lite Running Sneakers",
    category: "Shoes",
    price: 2499,
    originalPrice: 4299,
    rating: 4.7,
    reviews: 340,
    description: "Ultra-lightweight shock-absorbing sole with breathable athletic mesh upper.",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 5,
    name: "Classic White Low-Tops",
    category: "Shoes",
    price: 1799,
    originalPrice: 2999,
    rating: 4.5,
    reviews: 184,
    description: "Timeless streetwear sneakers that pair effortlessly with jeans, chinos, or shorts.",
    image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 6,
    name: "Leather Oxford Formal Shoes",
    category: "Shoes",
    price: 3199,
    originalPrice: 5499,
    rating: 4.9,
    reviews: 88,
    description: "Handcrafted genuine leather formal shoes with cushioned insole for all-day comfort.",
    image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=700&q=80"
  },

  // --- ELECTRONICS ---
  {
    id: 7,
    name: "Wireless ANC Headphones",
    category: "Electronics",
    price: 3499,
    originalPrice: 6999,
    rating: 4.8,
    reviews: 512,
    description: "Active noise cancellation, 40-hour battery life, and high-fidelity bass sound.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 8,
    name: "Smart Fitness Watch Ultra",
    category: "Electronics",
    price: 2999,
    originalPrice: 5999,
    rating: 4.6,
    reviews: 420,
    description: "1.85-inch AMOLED display, heart-rate tracking, SpO2 sensor, and IP68 waterproof rating.",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 9,
    name: "Portable Bluetooth Speaker",
    category: "Electronics",
    price: 1599,
    originalPrice: 2999,
    rating: 4.5,
    reviews: 230,
    description: "360-degree surround sound with 12-hour playtime and rugged splashproof casing.",
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=80"
  },

  // --- ACCESSORIES ---
  {
    id: 10,
    name: "Polarized Aviator Sunglasses",
    category: "Accessories",
    price: 1199,
    originalPrice: 2199,
    rating: 4.4,
    reviews: 140,
    description: "100% UV400 protection with lightweight metal frame and glare-reduction lenses.",
    image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 11,
    name: "Genuine Leather Bifold Wallet",
    category: "Accessories",
    price: 799,
    originalPrice: 1599,
    rating: 4.7,
    reviews: 165,
    description: "Slim RFID-blocking leather wallet with multiple card slots and currency compartments.",
    image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: 12,
    name: "Canvas Urban Daypack",
    category: "Accessories",
    price: 1899,
    originalPrice: 3299,
    rating: 4.6,
    reviews: 198,
    description: "Water-resistant commuter backpack with a dedicated padded 15.6-inch laptop sleeve.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80"
  }
];
