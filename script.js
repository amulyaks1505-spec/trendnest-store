/* ========================================================
   TRENDNEST - PRODUCTS & CART LOGIC (script.js)
   12 Sample Products across Electronics, Clothing, Shoes & Accessories
======================================================== */

// --- 1. JSON ARRAY OF 12 SAMPLE PRODUCTS ---
const products = [
  // --- ELECTRONICS ---
  {
    id: 1,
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
    id: 2,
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
    id: 3,
    name: "Portable Bluetooth Speaker",
    category: "Electronics",
    price: 1599,
    originalPrice: 2999,
    rating: 4.5,
    reviews: 230,
    description: "360-degree surround sound with 12-hour playtime and rugged splashproof casing.",
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=80"
  },

  // --- CLOTHING ---
  {
    id: 4,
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
    id: 5,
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
    id: 6,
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
    id: 7,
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
    id: 8,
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
    id: 9,
    name: "Leather Oxford Formal Shoes",
    category: "Shoes",
    price: 3199,
    originalPrice: 5499,
    rating: 4.9,
    reviews: 88,
    description: "Handcrafted genuine leather formal shoes with cushioned insole for all-day comfort.",
    image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=700&q=80"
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

// --- 2. STATE MANAGEMENT ---
let currentCategory = "All";
let searchKeyword = "";

// Check URL query parameters (e.g. products.html?category=Clothing or ?search=shoes)
const urlParams = new URLSearchParams(window.location.search);
const categoryParam = urlParams.get("category");
const searchParam = urlParams.get("search");

if (categoryParam) {
  // Validate against known categories
  const matchedCat = ["Electronics", "Clothing", "Shoes", "Accessories"].find(
    (c) => c.toLowerCase() === categoryParam.toLowerCase()
  );
  if (matchedCat) {
    currentCategory = matchedCat;
  }
}

if (searchParam) {
  searchKeyword = searchParam.trim();
}

// Load cart from browser's localStorage
let cart = JSON.parse(localStorage.getItem("trendnest_cart")) || [];

// --- 3. DOM ELEMENTS ---
const productsGrid = document.getElementById("productsGrid");
const filterTabs = document.getElementById("filterTabs");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const resultsCount = document.getElementById("resultsCount");
const categoryHeaderTitle = document.getElementById("categoryHeaderTitle");

// Cart Elements
const openCartBtn = document.getElementById("openCartBtn");
const closeCartBtn = document.getElementById("closeCartBtn");
const cartOverlay = document.getElementById("cartOverlay");
const cartDrawer = document.getElementById("cartDrawer");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartCountBadge = document.getElementById("cartCountBadge");
const cartHeaderCount = document.getElementById("cartHeaderCount");
const cartSubtotal = document.getElementById("cartSubtotal");
const cartShipping = document.getElementById("cartShipping");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

// Demo Modal & Toast Elements
const checkoutModalOverlay = document.getElementById("checkoutModalOverlay");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const toastContainer = document.getElementById("toastContainer");

// --- 4. FORMAT CURRENCY HELPER ---
function formatINR(amount) {
  return "₹" + amount.toLocaleString("en-IN");
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// --- 5. RENDER PRODUCTS ---
function renderProducts() {
  if (!productsGrid) return;

  const query = searchKeyword.toLowerCase().trim();

  // Filter products based on search keyword and selected category
  const filtered = products.filter((item) => {
    // Check if item matches by name, category, or description
    const matchesSearch =
      query === "" ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);

    // If a search query is active, search across the entire store
    if (query !== "") {
      return matchesSearch;
    }

    // Otherwise, filter by selected category
    return currentCategory === "All" || item.category.toLowerCase() === currentCategory.toLowerCase();
  });

  // Update header and count text
  if (resultsCount) {
    if (query !== "") {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"} matching "${escapeHTML(searchKeyword)}"`;
    } else {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"}`;
    }
  }

  if (categoryHeaderTitle) {
    if (query !== "") {
      categoryHeaderTitle.textContent = `Search Results: "${escapeHTML(searchKeyword)}"`;
    } else {
      categoryHeaderTitle.textContent = currentCategory === "All" ? "All Products" : `${currentCategory} Collection`;
    }
  }

  // Synchronize active filter tab UI
  if (filterTabs) {
    filterTabs.querySelectorAll(".filter-btn").forEach((btn) => {
      if (query !== "") {
        btn.classList.toggle("active", btn.dataset.filter === "All");
      } else {
        btn.classList.toggle("active", btn.dataset.filter.toLowerCase() === currentCategory.toLowerCase());
      }
    });
  }

  // Handle empty search / filter state
  if (filtered.length === 0) {
    productsGrid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>We couldn't find any items matching "<strong>${escapeHTML(searchKeyword)}</strong>". Try searching for "shoes", "jacket", "watch", or browse our categories.</p>
      </div>
    `;
    return;
  }

  // Render product cards with working Add to Cart button
  productsGrid.innerHTML = filtered
    .map((item) => {
      const discount = Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);

      return `
        <article class="product-card">
          <div class="product-image-wrap">
            <img src="${item.image}" alt="${escapeHTML(item.name)}" loading="lazy">
            <span class="product-badge">${discount}% OFF</span>
            <span class="product-category-tag">${item.category}</span>
          </div>

          <div class="product-body">
            <div class="product-rating">
              <span class="stars">★</span>
              <strong>${item.rating}</strong>
              <span>(${item.reviews})</span>
            </div>

            <h3 class="product-title">${escapeHTML(item.name)}</h3>
            <p class="product-desc">${escapeHTML(item.description)}</p>

            <div class="product-footer">
              <div class="product-pricing">
                <span class="price-current">${formatINR(item.price)}</span>
                <span class="price-original">${formatINR(item.originalPrice)}</span>
              </div>
              <button 
                class="add-to-cart-btn" 
                onclick="addToCart(${item.id})"
                aria-label="Add ${escapeHTML(item.name)} to cart"
              >
                <span>+</span> Add to Cart
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// --- 6. SHOPPING CART LOGIC ---
function saveCart() {
  localStorage.setItem("trendnest_cart", JSON.stringify(cart));
  updateCartUI();
}

function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existingItem = cart.find((item) => item.id === productId);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1
    });
  }

  saveCart();
  showToast(`Added "${product.name}" to cart! 🛍️`);
  bumpCartBadge();
  openCart(); // Automatically open slide-out drawer
}

function increaseQuantity(productId) {
  const item = cart.find((p) => p.id === productId);
  if (item) {
    item.quantity += 1;
    saveCart();
  }
}

function decreaseQuantity(productId) {
  const itemIndex = cart.findIndex((p) => p.id === productId);
  if (itemIndex > -1) {
    if (cart[itemIndex].quantity > 1) {
      cart[itemIndex].quantity -= 1;
    } else {
      removeFromCart(productId);
      return;
    }
    saveCart();
  }
}

function removeFromCart(productId) {
  const item = cart.find((p) => p.id === productId);
  cart = cart.filter((p) => p.id !== productId);
  saveCart();
  if (item) {
    showToast(`Removed "${item.name}" from cart`);
  }
}

function updateCartUI() {
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCountBadge) cartCountBadge.textContent = totalItemCount;
  if (cartHeaderCount) cartHeaderCount.textContent = totalItemCount;

  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <h4>Your cart is empty</h4>
        <p>Looks like you haven't added anything to your cart yet.</p>
        <button class="start-shopping-btn" onclick="closeCart()">Start Shopping</button>
      </div>
    `;

    if (cartSubtotal) cartSubtotal.textContent = "₹0";
    if (cartShipping) cartShipping.textContent = "₹0";
    if (cartTotal) cartTotal.textContent = "₹0";
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  if (checkoutBtn) checkoutBtn.disabled = false;

  cartItemsContainer.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${escapeHTML(item.name)}" class="cart-item-image">
        
        <div class="cart-item-details">
          <h4 class="cart-item-title">${escapeHTML(item.name)}</h4>
          <div class="cart-item-price">${formatINR(item.price)}</div>
          
          <div class="cart-quantity-controls">
            <button class="qty-btn" onclick="decreaseQuantity(${item.id})" title="Decrease quantity">−</button>
            <span class="qty-count">${item.quantity}</span>
            <button class="qty-btn" onclick="increaseQuantity(${item.id})" title="Increase quantity">+</button>
          </div>
        </div>

        <button class="cart-item-delete" onclick="removeFromCart(${item.id})" title="Remove item">
          🗑️
        </button>
      </div>
    `
    )
    .join("");

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const grandTotal = subtotal + shippingFee;

  if (cartSubtotal) cartSubtotal.textContent = formatINR(subtotal);
  if (cartShipping) {
    cartShipping.innerHTML = shippingFee === 0 
      ? `<span style="color: var(--accent); font-weight: 700;">FREE</span>` 
      : formatINR(shippingFee);
  }
  if (cartTotal) cartTotal.textContent = formatINR(grandTotal);
}

function bumpCartBadge() {
  if (!cartCountBadge) return;
  cartCountBadge.classList.add("bump");
  setTimeout(() => {
    cartCountBadge.classList.remove("bump");
  }, 250);
}

// --- 7. DRAWER & MODAL CONTROLS ---
function openCart() {
  if (cartOverlay) cartOverlay.classList.add("active");
  if (cartDrawer) cartDrawer.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  if (cartOverlay) cartOverlay.classList.remove("active");
  if (cartDrawer) cartDrawer.classList.remove("active");
  document.body.style.overflow = "";
}

if (openCartBtn) openCartBtn.addEventListener("click", openCart);
if (closeCartBtn) closeCartBtn.addEventListener("click", closeCart);
if (cartOverlay) cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCart();
    closeCheckoutModal();
  }
});

// Navigate to Checkout Page
if (checkoutBtn) {
  checkoutBtn.addEventListener("click", () => {
    if (cart.length === 0) return;
    window.location.href = "checkout.html";
  });
}

function closeCheckoutModal() {
  if (checkoutModalOverlay) checkoutModalOverlay.classList.remove("active");
}
if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeCheckoutModal);

// --- 8. TOAST NOTIFICATIONS ---
function showToast(message) {
  if (!toastContainer) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<span>⚡</span><span>${escapeHTML(message)}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    setTimeout(() => toast.remove(), 400);
  }, 2600);
}

// --- 9. FILTER TABS & SEARCH ---
if (filterTabs) {
  filterTabs.addEventListener("click", (e) => {
    const target = e.target.closest(".filter-btn");
    if (!target) return;

    filterTabs.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
    target.classList.add("active");

    currentCategory = target.dataset.filter;
    // Update URL query param cleanly without reloading
    const newUrl = new URL(window.location);
    if (currentCategory === "All") {
      newUrl.searchParams.delete("category");
    } else {
      newUrl.searchParams.set("category", currentCategory);
    }
    window.history.replaceState({}, "", newUrl);

    renderProducts();
  });
}

if (searchInput) {
  // Pre-fill if loaded from URL parameter
  if (searchKeyword) {
    searchInput.value = searchKeyword;
    if (clearSearchBtn) clearSearchBtn.style.display = "block";
  }

  // Real-time filtering as user types
  searchInput.addEventListener("input", (e) => {
    searchKeyword = e.target.value;
    if (clearSearchBtn) {
      clearSearchBtn.style.display = searchKeyword.length > 0 ? "block" : "none";
    }
    renderProducts();
  });

  // Filter and smooth scroll on Enter key press
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      searchKeyword = searchInput.value.trim();
      renderProducts();

      // Smoothly scroll down to the product list so user sees results immediately
      const targetSection = document.getElementById("productsGrid") || document.querySelector(".products-section");
      if (targetSection) {
        targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      // Dismiss keyboard on mobile
      searchInput.blur();
    }
  });
}

if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchKeyword = "";
    clearSearchBtn.style.display = "none";
    
    // Clear search param from URL cleanly
    const newUrl = new URL(window.location);
    newUrl.searchParams.delete("search");
    window.history.replaceState({}, "", newUrl);

    renderProducts();
    searchInput.focus();
  });
}

// Window global bindings for inline HTML handlers
window.addToCart = addToCart;
window.increaseQuantity = increaseQuantity;
window.decreaseQuantity = decreaseQuantity;
window.removeFromCart = removeFromCart;
window.openCart = openCart;
window.closeCart = closeCart;

// Initialize
renderProducts();
updateCartUI();
