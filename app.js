/* ========================================================
   TRENDNEST - SHOPPING WEBSITE BRAIN (app.js)
   Simple, Well-Commented, and Beginner-Friendly
======================================================== */

// --- STATE MANAGEMENT ---
// This holds our active filters and shopping cart data
let currentCategory = "All";
let searchKeyword = "";

// Load cart from browser's localStorage or start with an empty array
let cart = JSON.parse(localStorage.getItem("trendnest_cart")) || [];

// --- DOM ELEMENTS (Connecting to HTML elements) ---
const productsGrid = document.getElementById("productsGrid");
const filterTabs = document.getElementById("filterTabs");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const resultsCount = document.getElementById("resultsCount");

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

// Demo Modal Elements
const checkoutModalOverlay = document.getElementById("checkoutModalOverlay");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const toastContainer = document.getElementById("toastContainer");

// ========================================================
// 1. FORMAT CURRENCY HELPER FUNCTION
// Formats any number into Indian Rupees format (e.g., ₹1,499)
// ========================================================
function formatINR(amount) {
  return "₹" + amount.toLocaleString("en-IN");
}

// ========================================================
// 2. RENDER PRODUCTS TO THE PAGE
// Filters the products list and creates HTML cards for each
// ========================================================
function renderProducts() {
  const query = searchKeyword.toLowerCase().trim();

  // Filter products based on search query and category
  const filtered = products.filter((item) => {
    // Check if item matches search query by name, category, or description
    const matchesSearch =
      query === "" ||
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);

    // If search is active, match across all items in catalog
    if (query !== "") {
      return matchesSearch;
    }

    return currentCategory === "All" || item.category.toLowerCase() === currentCategory.toLowerCase();
  });

  // Update results counter
  if (resultsCount) {
    if (query !== "") {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"} matching "${escapeHTML(searchKeyword)}"`;
    } else {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"}`;
    }
  }

  // If no products match, show friendly empty message
  if (filtered.length === 0) {
    productsGrid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>We couldn't find any items matching "<strong>${escapeHTML(searchKeyword)}</strong>". Try checking for spelling or browse our popular categories!</p>
      </div>
    `;
    return;
  }

  // Render product cards
  productsGrid.innerHTML = filtered
    .map((item) => {
      // Calculate discount percentage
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

// Escape helper to prevent HTML injection in search queries
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// ========================================================
// 3. SHOPPING CART LOGIC
// ========================================================

// Save cart to browser memory
function saveCart() {
  localStorage.setItem("trendnest_cart", JSON.stringify(cart));
  updateCartUI();
}

// Add an item to the cart
function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  // Check if item already exists in cart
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
  openCart(); // Automatically open slide-out cart drawer on add to cart
}

// Attach cart functions to window so inline onclick handlers always work reliably
window.addToCart = addToCart;
window.increaseQuantity = increaseQuantity;
window.decreaseQuantity = decreaseQuantity;
window.removeFromCart = removeFromCart;
window.openCart = openCart;
window.closeCart = closeCart;

// Increase item quantity
function increaseQuantity(productId) {
  const item = cart.find((p) => p.id === productId);
  if (item) {
    item.quantity += 1;
    saveCart();
  }
}

// Decrease item quantity (removes if reaches 0)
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

// Remove an item entirely from cart
function removeFromCart(productId) {
  const item = cart.find((p) => p.id === productId);
  cart = cart.filter((p) => p.id !== productId);
  saveCart();
  if (item) {
    showToast(`Removed "${item.name}" from cart`);
  }
}

// Update the Cart Drawer & Badges
function updateCartUI() {
  // Total quantity of all items
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Update header badges
  cartCountBadge.textContent = totalItemCount;
  cartHeaderCount.textContent = totalItemCount;

  // If cart is empty
  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <h4>Your cart is empty</h4>
        <p>Looks like you haven't added anything to your cart yet.</p>
        <button class="start-shopping-btn" onclick="closeCart()">Start Shopping</button>
      </div>
    `;

    cartSubtotal.textContent = "₹0";
    cartShipping.textContent = "₹0";
    cartTotal.textContent = "₹0";
    checkoutBtn.disabled = true;
    return;
  }

  // If cart has items, enable checkout button
  checkoutBtn.disabled = false;

  // Render items in cart drawer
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

  // Calculate pricing
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const grandTotal = subtotal + shippingFee;

  cartSubtotal.textContent = formatINR(subtotal);
  cartShipping.innerHTML = shippingFee === 0 
    ? `<span style="color: var(--accent); font-weight: 700;">FREE</span>` 
    : formatINR(shippingFee);
  cartTotal.textContent = formatINR(grandTotal);
}

// Bouncing badge animation when an item is added
function bumpCartBadge() {
  cartCountBadge.classList.add("bump");
  setTimeout(() => {
    cartCountBadge.classList.remove("bump");
  }, 250);
}

// ========================================================
// 4. DRAWER & MODAL CONTROLS
// ========================================================
function openCart() {
  cartOverlay.classList.add("active");
  cartDrawer.classList.add("active");
  document.body.style.overflow = "hidden"; // Prevent background scrolling
}

function closeCart() {
  cartOverlay.classList.remove("active");
  cartDrawer.classList.remove("active");
  document.body.style.overflow = "";
}

// Open / Close events
openCartBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// Close on Escape Key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCart();
    closeCheckoutModal();
  }
});

// Navigate to Checkout Page
checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) return;
  window.location.href = "checkout.html";
});

function closeCheckoutModal() {
  checkoutModalOverlay.classList.remove("active");
}
modalCloseBtn.addEventListener("click", closeCheckoutModal);

// ========================================================
// 5. TOAST NOTIFICATIONS
// ========================================================
function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<span>⚡</span><span>${escapeHTML(message)}</span>`;
  toastContainer.appendChild(toast);

  // Automatically fade out and remove after 3 seconds
  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    setTimeout(() => toast.remove(), 400);
  }, 2600);
}

// ========================================================
// 6. FILTERING & SEARCH EVENT LISTENERS
// ========================================================

// Category Filter Buttons (All, Clothing, Shoes, etc.)
filterTabs.addEventListener("click", (e) => {
  const target = e.target.closest(".filter-btn");
  if (!target) return;

  // Set active class
  document.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
  target.classList.add("active");

  currentCategory = target.dataset.filter;
  renderProducts();
});

// Clicking on a Category Card from the hero section
window.filterByCategory = function (categoryName) {
  currentCategory = categoryName;

  // Sync the filter buttons
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter.toLowerCase() === categoryName.toLowerCase());
  });

  renderProducts();

  // Smooth scroll to catalog
  const catalog = document.getElementById("productsSection");
  if (catalog) {
    catalog.scrollIntoView({ behavior: "smooth" });
  }
};

// Live Search Input (Real-time filtering as you type)
searchInput.addEventListener("input", (e) => {
  searchKeyword = e.target.value;
  clearSearchBtn.style.display = searchKeyword.length > 0 ? "block" : "none";
  renderProducts();
});

// Filter and smooth scroll on Enter key press
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchKeyword = searchInput.value.trim();
    renderProducts();

    // Smooth scroll down to the featured products section so user sees the results
    const targetSection = document.getElementById("productsSection") || productsGrid;
    if (targetSection) {
      targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Dismiss keyboard on mobile
    searchInput.blur();
  }
});

// Clear Search Button
clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchKeyword = "";
  clearSearchBtn.style.display = "none";
  renderProducts();
  searchInput.focus();
});

// Clicking Brand Logo resets filters to All
document.getElementById("brandLogo").addEventListener("click", (e) => {
  e.preventDefault();
  currentCategory = "All";
  searchKeyword = "";
  searchInput.value = "";
  clearSearchBtn.style.display = "none";
  
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "All");
  });

  renderProducts();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ========================================================
// 7. INITIALIZE ON LOAD
// ========================================================
renderProducts();
updateCartUI();
