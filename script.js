/* ========================================================
   TRENDNEST - PRODUCTS CATALOG LOGIC (script.js)
   Uses canonical products.js, hardened DOM rendering & validation
======================================================== */

const ALLOWED_CATEGORIES = ["Electronics", "Clothing", "Shoes", "Accessories"];
const MAX_ITEM_QUANTITY = 99;
const MAX_SEARCH_LENGTH = 100;

// Cached O(1) product lookup index & category filter cache (avoids repeated linear scans)
const PRODUCT_BY_ID = new Map(products.map((p) => [p.id, p]));
const CATEGORY_CACHE = new Map();

function getProductsByCategory(category) {
  const key = String(category || "All").toLowerCase();
  if (CATEGORY_CACHE.has(key)) return CATEGORY_CACHE.get(key);
  const result = key === "all"
    ? products
    : products.filter((item) => item.category.toLowerCase() === key);
  CATEGORY_CACHE.set(key, result);
  return result;
}

let currentCategory = "All";
let searchKeyword = "";

// Check URL query parameters safely
const urlParams = new URLSearchParams(window.location.search);
const categoryParam = urlParams.get("category");
const searchParam = urlParams.get("search");

if (categoryParam) {
  const matchedCat = ALLOWED_CATEGORIES.find(
    (c) => c.toLowerCase() === categoryParam.toLowerCase()
  );
  if (matchedCat) currentCategory = matchedCat;
}

if (searchParam) {
  searchKeyword = searchParam.trim().slice(0, MAX_SEARCH_LENGTH);
}

function safeImageUrl(url) {
  try {
    const parsed = new URL(String(url || ""));
    if (parsed.protocol === "https:" && parsed.hostname === "images.unsplash.com") {
      return parsed.href;
    }
  } catch {
    // Fall through
  }
  return "";
}

function loadCart() {
  try {
    const raw = localStorage.getItem("trendnest_cart");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validMap = new Map();
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const productId = Number(entry.id);
      if (!Number.isInteger(productId)) continue;
      const canonical = PRODUCT_BY_ID.get(productId);
      if (!canonical) continue;

      const qty = Math.min(
        MAX_ITEM_QUANTITY,
        Math.max(1, Math.floor(Number(entry.quantity) || 1))
      );

      if (validMap.has(productId)) {
        const existing = validMap.get(productId);
        existing.quantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + qty);
      } else {
        validMap.set(productId, {
          id: canonical.id,
          name: canonical.name,
          price: canonical.price,
          image: canonical.image,
          quantity: qty
        });
      }
    }
    return Array.from(validMap.values());
  } catch {
    return [];
  }
}

let cart = loadCart();

// Optimistic wishlist state (safe localStorage persistence with rollback)
function loadWishlist() {
  try {
    const raw = localStorage.getItem("trendnest_wishlist");
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map(Number).filter((id) => PRODUCT_BY_ID.has(id)));
  } catch {
    return new Set();
  }
}

let wishlist = loadWishlist();

function toggleWishlist(productId, btnEl) {
  const numericId = Number(productId);
  const product = PRODUCT_BY_ID.get(numericId);
  if (!product) return;

  const wasLiked = wishlist.has(numericId);
  if (wasLiked) wishlist.delete(numericId);
  else wishlist.add(numericId);

  const applyVisual = (isLiked) => {
    if (!btnEl) return;
    btnEl.classList.toggle("is-liked", isLiked);
    btnEl.setAttribute("aria-pressed", String(isLiked));
    btnEl.setAttribute("aria-label", `${isLiked ? "Remove" : "Save"} ${product.name} ${isLiked ? "from" : "to"} wishlist`);
    btnEl.textContent = isLiked ? "♥" : "♡";
  };

  applyVisual(!wasLiked);
  try {
    localStorage.setItem("trendnest_wishlist", JSON.stringify(Array.from(wishlist)));
    showToast(!wasLiked ? `Saved "${product.name}" to wishlist` : `Removed "${product.name}" from wishlist`);
  } catch {
    // Rollback on failure
    if (wasLiked) wishlist.add(numericId);
    else wishlist.delete(numericId);
    applyVisual(wasLiked);
    showToast("Could not update wishlist. Reverted.");
  }
}

// --- DOM ELEMENTS ---
const productsGrid = document.getElementById("productsGrid");
const filterTabs = document.getElementById("filterTabs");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const resultsCount = document.getElementById("resultsCount");
const categoryHeaderTitle = document.getElementById("categoryHeaderTitle");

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

const checkoutModalOverlay = document.getElementById("checkoutModalOverlay");
const modalCloseBtn = document.getElementById("modalCloseBtn");
const toastContainer = document.getElementById("toastContainer");

function formatINR(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function renderProducts() {
  if (!productsGrid) return;

  const query = searchKeyword.slice(0, MAX_SEARCH_LENGTH).toLowerCase().trim();

  const filtered = query === ""
    ? getProductsByCategory(currentCategory)
    : products.filter((item) => (
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query)
    ));

  if (resultsCount) {
    if (query !== "") {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"} matching "${searchKeyword.slice(0, MAX_SEARCH_LENGTH)}"`;
    } else {
      resultsCount.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? "" : "s"}`;
    }
  }

  if (categoryHeaderTitle) {
    if (query !== "") {
      categoryHeaderTitle.textContent = `Search Results: "${searchKeyword.slice(0, MAX_SEARCH_LENGTH)}"`;
    } else {
      categoryHeaderTitle.textContent = currentCategory === "All" ? "All Products" : `${currentCategory} Collection`;
    }
  }

  if (filterTabs) {
    filterTabs.querySelectorAll(".filter-btn").forEach((btn) => {
      if (query !== "") {
        btn.classList.toggle("active", btn.dataset.filter === "All");
      } else {
        btn.classList.toggle("active", (btn.dataset.filter || "").toLowerCase() === currentCategory.toLowerCase());
      }
    });
  }

  productsGrid.textContent = "";

  if (filtered.length === 0) {
    const noResults = document.createElement("div");
    noResults.className = "no-results";

    const icon = document.createElement("div");
    icon.className = "no-results-icon";
    icon.textContent = "🔍";

    const heading = document.createElement("h3");
    heading.textContent = "No products found";

    const para = document.createElement("p");
    para.appendChild(document.createTextNode('We couldn\'t find any items matching "'));
    const strong = document.createElement("strong");
    strong.textContent = searchKeyword.slice(0, MAX_SEARCH_LENGTH);
    para.appendChild(strong);
    para.appendChild(document.createTextNode('". Try searching for "shoes", "jacket", "watch", or browse our categories.'));

    noResults.append(icon, heading, para);
    productsGrid.appendChild(noResults);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((item) => {
    const discount = Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);

    const card = document.createElement("article");
    card.className = "product-card card-enter";

    const imageWrap = document.createElement("div");
    imageWrap.className = "product-image-wrap";

    const img = document.createElement("img");
    img.src = safeImageUrl(item.image);
    img.alt = item.name;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";

    const badge = document.createElement("span");
    badge.className = "product-badge";
    badge.textContent = `${discount}% OFF`;

    const categoryTag = document.createElement("span");
    categoryTag.className = "product-category-tag";
    categoryTag.textContent = item.category;

    imageWrap.append(img, badge, categoryTag);

    const heartBtn = document.createElement("button");
    heartBtn.type = "button";
    heartBtn.className = "wishlist-heart-btn";
    heartBtn.dataset.action = "toggle-wishlist";
    heartBtn.dataset.productId = String(item.id);
    const liked = wishlist.has(item.id);
    if (liked) heartBtn.classList.add("is-liked");
    heartBtn.setAttribute("aria-pressed", String(liked));
    heartBtn.setAttribute("aria-label", `${liked ? "Remove" : "Save"} ${item.name} ${liked ? "from" : "to"} wishlist`);
    heartBtn.textContent = liked ? "♥" : "♡";
    imageWrap.appendChild(heartBtn);

    const body = document.createElement("div");
    body.className = "product-body";

    const rating = document.createElement("div");
    rating.className = "product-rating";
    const stars = document.createElement("span");
    stars.className = "stars";
    stars.textContent = "★";
    const ratingNum = document.createElement("strong");
    ratingNum.textContent = String(item.rating);
    const reviewsSpan = document.createElement("span");
    reviewsSpan.textContent = `(${item.reviews})`;
    rating.append(stars, ratingNum, reviewsSpan);

    const title = document.createElement("h3");
    title.className = "product-title";
    title.textContent = item.name;

    const desc = document.createElement("p");
    desc.className = "product-desc";
    desc.textContent = item.description;

    const footer = document.createElement("div");
    footer.className = "product-footer";

    const pricing = document.createElement("div");
    pricing.className = "product-pricing";
    const priceCurrent = document.createElement("span");
    priceCurrent.className = "price-current";
    priceCurrent.textContent = formatINR(item.price);
    const priceOriginal = document.createElement("span");
    priceOriginal.className = "price-original";
    priceOriginal.textContent = formatINR(item.originalPrice);
    pricing.append(priceCurrent, priceOriginal);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "add-to-cart-btn";
    addBtn.dataset.action = "add-to-cart";
    addBtn.dataset.productId = String(item.id);
    addBtn.setAttribute("aria-label", `Add ${item.name} to cart`);
    const plusSpan = document.createElement("span");
    plusSpan.textContent = "+";
    addBtn.append(plusSpan, document.createTextNode(" Add to Cart"));

    footer.append(pricing, addBtn);
    body.append(rating, title, desc, footer);
    card.append(imageWrap, body);
    fragment.appendChild(card);
  });

  productsGrid.appendChild(fragment);
}

// Optimistic UI update with automatic rollback if persistence fails
function saveCart(previousCart) {
  updateCartUI();
  try {
    localStorage.setItem("trendnest_cart", JSON.stringify(cart));
    return true;
  } catch {
    if (Array.isArray(previousCart)) {
      cart = previousCart;
      updateCartUI();
    }
    showToast("Could not save cart changes. Reverted to previous state.");
    return false;
  }
}

function addToCart(productId) {
  const numericId = Number(productId);
  const product = PRODUCT_BY_ID.get(numericId);
  if (!product) return;

  const previousCart = cart.map((item) => ({ ...item }));
  const existingItem = cart.find((item) => item.id === numericId);
  if (existingItem) {
    if (existingItem.quantity >= MAX_ITEM_QUANTITY) {
      showToast(`Maximum quantity (${MAX_ITEM_QUANTITY}) reached for this item.`);
      return;
    }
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

  if (saveCart(previousCart)) {
    showToast(`Added "${product.name}" to cart! 🛍️`);
    bumpCartBadge();
    openCart();
  }
}

function increaseQuantity(productId) {
  const numericId = Number(productId);
  const item = cart.find((p) => p.id === numericId);
  if (item && item.quantity < MAX_ITEM_QUANTITY) {
    const previousCart = cart.map((entry) => ({ ...entry }));
    item.quantity += 1;
    saveCart(previousCart);
  }
}

function decreaseQuantity(productId) {
  const numericId = Number(productId);
  const itemIndex = cart.findIndex((p) => p.id === numericId);
  if (itemIndex > -1) {
    if (cart[itemIndex].quantity > 1) {
      const previousCart = cart.map((entry) => ({ ...entry }));
      cart[itemIndex].quantity -= 1;
      saveCart(previousCart);
    } else {
      removeFromCart(numericId);
    }
  }
}

function removeFromCart(productId) {
  const numericId = Number(productId);
  const item = cart.find((p) => p.id === numericId);
  const previousCart = cart.map((entry) => ({ ...entry }));
  cart = cart.filter((p) => p.id !== numericId);
  if (saveCart(previousCart) && item) {
    showToast(`Removed "${item.name}" from cart`);
  }
}

function updateCartUI() {
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCountBadge) cartCountBadge.textContent = String(totalItemCount);
  if (cartHeaderCount) cartHeaderCount.textContent = String(totalItemCount);
  if (!cartItemsContainer) return;

  cartItemsContainer.textContent = "";

  if (cart.length === 0) {
    const emptyDiv = document.createElement("div");
    emptyDiv.className = "cart-empty";

    const icon = document.createElement("div");
    icon.className = "cart-empty-icon";
    icon.textContent = "🛒";

    const h4 = document.createElement("h4");
    h4.textContent = "Your cart is empty";

    const p = document.createElement("p");
    p.textContent = "Looks like you haven't added anything to your cart yet.";

    const startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "start-shopping-btn";
    startBtn.textContent = "Start Shopping";
    startBtn.addEventListener("click", closeCart);

    emptyDiv.append(icon, h4, p, startBtn);
    cartItemsContainer.appendChild(emptyDiv);

    if (cartSubtotal) cartSubtotal.textContent = "₹0";
    if (cartShipping) cartShipping.textContent = "₹0";
    if (cartTotal) cartTotal.textContent = "₹0";
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  if (checkoutBtn) checkoutBtn.disabled = false;

  const fragment = document.createDocumentFragment();
  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "cart-item";

    const img = document.createElement("img");
    img.src = safeImageUrl(item.image);
    img.alt = item.name;
    img.className = "cart-item-image";
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";

    const details = document.createElement("div");
    details.className = "cart-item-details";

    const title = document.createElement("h4");
    title.className = "cart-item-title";
    title.textContent = item.name;

    const price = document.createElement("div");
    price.className = "cart-item-price";
    price.textContent = formatINR(item.price);

    const qtyControls = document.createElement("div");
    qtyControls.className = "cart-quantity-controls";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "qty-btn";
    decBtn.dataset.action = "decrease-qty";
    decBtn.dataset.productId = String(item.id);
    decBtn.title = "Decrease quantity";
    decBtn.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
    decBtn.textContent = "−";

    const qtyCount = document.createElement("span");
    qtyCount.className = "qty-count";
    qtyCount.textContent = String(item.quantity);

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "qty-btn";
    incBtn.dataset.action = "increase-qty";
    incBtn.dataset.productId = String(item.id);
    incBtn.title = "Increase quantity";
    incBtn.setAttribute("aria-label", `Increase quantity of ${item.name}`);
    incBtn.textContent = "+";

    qtyControls.append(decBtn, qtyCount, incBtn);
    details.append(title, price, qtyControls);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "cart-item-delete";
    deleteBtn.dataset.action = "remove-item";
    deleteBtn.dataset.productId = String(item.id);
    deleteBtn.title = "Remove item";
    deleteBtn.setAttribute("aria-label", `Remove ${item.name} from cart`);
    deleteBtn.textContent = "🗑️";

    row.append(img, details, deleteBtn);
    fragment.appendChild(row);
  });

  cartItemsContainer.appendChild(fragment);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const grandTotal = subtotal + shippingFee;

  if (cartSubtotal) cartSubtotal.textContent = formatINR(subtotal);
  if (cartShipping) {
    cartShipping.textContent = "";
    if (shippingFee === 0) {
      const freeSpan = document.createElement("span");
      freeSpan.style.cssText = "color: var(--accent); font-weight: 700;";
      freeSpan.textContent = "FREE";
      cartShipping.appendChild(freeSpan);
    } else {
      cartShipping.textContent = formatINR(shippingFee);
    }
  }
  if (cartTotal) cartTotal.textContent = formatINR(grandTotal);
}

function bumpCartBadge() {
  if (!cartCountBadge) return;
  cartCountBadge.classList.add("bump");
  setTimeout(() => cartCountBadge.classList.remove("bump"), 250);
}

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

function closeCheckoutModal() {
  if (checkoutModalOverlay) checkoutModalOverlay.classList.remove("active");
}

if (productsGrid) {
  productsGrid.addEventListener("click", (e) => {
    const heartBtn = e.target.closest("[data-action='toggle-wishlist']");
    if (heartBtn) {
      toggleWishlist(heartBtn.dataset.productId, heartBtn);
      return;
    }
    const btn = e.target.closest("[data-action='add-to-cart']");
    if (btn) {
      addToCart(btn.dataset.productId);
      const originalText = btn.textContent;
      btn.classList.add("is-added");
      btn.textContent = "✓ Added";
      setTimeout(() => {
        btn.classList.remove("is-added");
        btn.textContent = originalText;
      }, 1100);
    }
  });
}

if (cartItemsContainer) {
  cartItemsContainer.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.dataset.productId;
    if (btn.dataset.action === "increase-qty") increaseQuantity(id);
    else if (btn.dataset.action === "decrease-qty") decreaseQuantity(id);
    else if (btn.dataset.action === "remove-item") removeFromCart(id);
  });
}

if (openCartBtn) openCartBtn.addEventListener("click", openCart);
if (closeCartBtn) closeCartBtn.addEventListener("click", closeCart);
if (cartOverlay) cartOverlay.addEventListener("click", closeCart);
if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeCheckoutModal);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCart();
    closeCheckoutModal();
  }
});

if (checkoutBtn) {
  checkoutBtn.addEventListener("click", () => {
    if (cart.length === 0) return;
    window.location.href = "checkout.html";
  });
}

function showToast(message) {
  if (!toastContainer) return;
  const toast = document.createElement("div");
  toast.className = "toast";

  const icon = document.createElement("span");
  icon.textContent = "⚡";
  const text = document.createElement("span");
  text.textContent = String(message ?? "");

  toast.append(icon, text);
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    setTimeout(() => toast.remove(), 400);
  }, 2600);
}

window.showToast = showToast;

if (filterTabs) {
  filterTabs.addEventListener("click", (e) => {
    const target = e.target.closest(".filter-btn");
    if (!target) return;

    filterTabs.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
    target.classList.add("active");

    const requested = target.dataset.filter || "All";
    currentCategory = ALLOWED_CATEGORIES.includes(requested) ? requested : "All";

    const newUrl = new URL(window.location.href);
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
  if (searchKeyword) {
    searchInput.value = searchKeyword;
    if (clearSearchBtn) clearSearchBtn.style.display = "block";
  }

  searchInput.addEventListener("input", (e) => {
    searchKeyword = e.target.value.slice(0, MAX_SEARCH_LENGTH);
    if (clearSearchBtn) {
      clearSearchBtn.style.display = searchKeyword.length > 0 ? "block" : "none";
    }
    renderProducts();
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      searchKeyword = searchInput.value.slice(0, MAX_SEARCH_LENGTH).trim();
      renderProducts();

      const targetSection = document.getElementById("productsGrid") || document.querySelector(".products-section");
      if (targetSection) targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
      searchInput.blur();
    }
  });
}

if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    searchKeyword = "";
    clearSearchBtn.style.display = "none";

    const newUrl = new URL(window.location.href);
    newUrl.searchParams.delete("search");
    window.history.replaceState({}, "", newUrl);

    renderProducts();
    if (searchInput) searchInput.focus();
  });
}

// Subtle shrinking header shadow on scroll (passive listener)
const siteHeader = document.querySelector(".site-header");
if (siteHeader) {
  window.addEventListener("scroll", () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
  }, { passive: true });
}

// Initialize
renderProducts();
updateCartUI();
