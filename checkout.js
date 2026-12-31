/* ========================================================
   TRENDNEST - CHECKOUT LOGIC (checkout.js)
   Hardened cart reconciliation, input validation, CSPRNG IDs
   Note: For real-money production payments, totals and payment
   signatures MUST be verified server-side via gateway webhooks.
======================================================== */

const MAX_ITEM_QUANTITY = 99;
// Cached O(1) product lookup index (avoids repeated linear scans when reconciling cart)
const PRODUCT_BY_ID = new Map(products.map((p) => [p.id, p]));
const ALLOWED_PAYMENT_METHODS = new Set([
  "UPI (Google Pay / PhonePe / Paytm)",
  "Cash on Delivery (COD)",
  "Credit / Debit Card"
]);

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

// Reconcile localStorage cart against canonical products.js catalog
function loadVerifiedCart() {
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

function generateSecureOrderId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return "TN-" + window.crypto.randomUUID().toUpperCase();
  }
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return "TN-" + hex;
}

function formatINR(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function sanitizeText(value, maxLen) {
  return String(value ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

let cart = loadVerifiedCart();

// DOM elements
const checkoutForm = document.getElementById("checkoutForm");
const summaryItemsList = document.getElementById("summaryItemsList");
const summaryItemCount = document.getElementById("summaryItemCount");
const summarySubtotal = document.getElementById("summarySubtotal");
const summaryShipping = document.getElementById("summaryShipping");
const summaryTotal = document.getElementById("summaryTotal");
const placeOrderBtn = document.getElementById("placeOrderBtn");
const hiddenFormSubmitBtn = document.getElementById("hiddenFormSubmitBtn");
const checkoutFormError = document.getElementById("checkoutFormError");

const orderConfirmationOverlay = document.getElementById("orderConfirmationOverlay");
const confirmOrderId = document.getElementById("confirmOrderId");
const confirmCustomerName = document.getElementById("confirmCustomerName");
const confirmAccountUser = document.getElementById("confirmAccountUser");
const confirmAddress = document.getElementById("confirmAddress");
const confirmPaymentMethod = document.getElementById("confirmPaymentMethod");
const confirmTotalPaid = document.getElementById("confirmTotalPaid");
const confirmDatabaseStatus = document.getElementById("confirmDatabaseStatus");

function showFormError(message) {
  if (!checkoutFormError) return;
  checkoutFormError.textContent = message;
  checkoutFormError.style.display = "block";
  checkoutFormError.classList.remove("is-shake");
  void checkoutFormError.offsetWidth;
  checkoutFormError.classList.add("is-shake");
  checkoutFormError.scrollIntoView({ behavior: "smooth", block: "center" });
}

function clearFormError() {
  if (!checkoutFormError) return;
  checkoutFormError.textContent = "";
  checkoutFormError.style.display = "none";
}

function renderCheckoutSummary() {
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (summaryItemCount) summaryItemCount.textContent = String(totalCount);
  if (!summaryItemsList) return;

  summaryItemsList.textContent = "";

  if (cart.length === 0) {
    const emptyDiv = document.createElement("div");
    emptyDiv.style.cssText = "text-align: center; padding: 30px 10px; color: var(--gray-600);";

    const icon = document.createElement("div");
    icon.style.cssText = "font-size: 2.5rem; margin-bottom: 8px;";
    icon.textContent = "🛒";

    const msg = document.createElement("p");
    msg.style.cssText = "font-weight: 600; font-size: 0.95rem; margin-bottom: 12px;";
    msg.textContent = "Your cart is currently empty";

    const browseLink = document.createElement("a");
    browseLink.href = "products.html";
    browseLink.className = "filter-btn active";
    browseLink.style.cssText = "display: inline-block; text-decoration: none;";
    browseLink.textContent = "Browse Products";

    emptyDiv.append(icon, msg, browseLink);
    summaryItemsList.appendChild(emptyDiv);

    if (summarySubtotal) summarySubtotal.textContent = "₹0";
    if (summaryShipping) summaryShipping.textContent = "₹0";
    if (summaryTotal) summaryTotal.textContent = "₹0";
    if (placeOrderBtn) placeOrderBtn.disabled = true;
    return;
  }

  if (placeOrderBtn) placeOrderBtn.disabled = false;

  const fragment = document.createDocumentFragment();
  cart.forEach((item) => {
    const row = document.createElement("div");
    row.className = "summary-item";

    const img = document.createElement("img");
    img.src = safeImageUrl(item.image);
    img.alt = item.name;
    img.className = "summary-item-img";
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";

    const details = document.createElement("div");
    details.className = "summary-item-details";

    const title = document.createElement("h4");
    title.className = "summary-item-title";
    title.textContent = item.name;

    const qty = document.createElement("div");
    qty.className = "summary-item-qty";
    qty.textContent = `Qty: ${item.quantity} × ${formatINR(item.price)}`;

    details.append(title, qty);

    const price = document.createElement("div");
    price.className = "summary-item-price";
    price.textContent = formatINR(item.price * item.quantity);

    row.append(img, details, price);
    fragment.appendChild(row);
  });

  summaryItemsList.appendChild(fragment);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const totalAmount = subtotal + shippingFee;

  if (summarySubtotal) summarySubtotal.textContent = formatINR(subtotal);
  if (summaryShipping) {
    summaryShipping.textContent = "";
    if (shippingFee === 0) {
      const strong = document.createElement("strong");
      strong.style.color = "var(--accent)";
      strong.textContent = "FREE";
      summaryShipping.appendChild(strong);
    } else {
      summaryShipping.textContent = formatINR(shippingFee);
    }
  }
  if (summaryTotal) summaryTotal.textContent = formatINR(totalAmount);
}

function selectPaymentMethod(type) {
  document.querySelectorAll(".payment-method-card").forEach((card) => card.classList.remove("active"));
  const targetCard = document.getElementById(`label-${type}`);
  if (targetCard) targetCard.classList.add("active");
}

async function handlePlaceOrder(event) {
  event.preventDefault();
  clearFormError();

  // Re-verify cart from canonical catalog right before order creation
  cart = loadVerifiedCart();
  if (cart.length === 0) {
    showFormError("Your cart is empty! Please add items before placing an order.");
    return;
  }

  const fullName = sanitizeText(document.getElementById("fullName").value, 100);
  const phoneNumber = sanitizeText(document.getElementById("phoneNumber").value, 10);
  const streetAddress = sanitizeText(document.getElementById("streetAddress").value, 250);
  const cityName = sanitizeText(document.getElementById("cityName").value, 80);
  const pincode = sanitizeText(document.getElementById("pincode").value, 6);
  const paymentRadio = document.querySelector('input[name="paymentMethod"]:checked');
  const selectedPayment = paymentRadio ? sanitizeText(paymentRadio.value, 64) : "";

  if (fullName.length < 2) {
    showFormError("Please enter a valid full name (at least 2 characters).");
    return;
  }
  if (!/^[0-9]{10}$/.test(phoneNumber)) {
    showFormError("Please enter a valid 10-digit mobile number.");
    return;
  }
  if (streetAddress.length < 5) {
    showFormError("Please enter a complete street address (at least 5 characters).");
    return;
  }
  if (cityName.length < 2) {
    showFormError("Please enter a valid city name.");
    return;
  }
  if (!/^[0-9]{6}$/.test(pincode)) {
    showFormError("Please enter a valid 6-digit pincode.");
    return;
  }
  if (!ALLOWED_PAYMENT_METHODS.has(selectedPayment)) {
    showFormError("Please select a valid payment method.");
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const finalTotal = subtotal + shippingFee;
  const orderId = generateSecureOrderId();

  const orderData = {
    orderId,
    customer: {
      fullName,
      phoneNumber,
      streetAddress,
      cityName,
      pincode
    },
    items: cart.map(({ id, name, price, quantity }) => ({ id, name, price, quantity })),
    pricing: {
      subtotal,
      shippingFee,
      totalAmount: finalTotal
    },
    paymentMethod: selectedPayment,
    orderStatus: "Confirmed",
    orderDate: new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    })
  };

  if (placeOrderBtn) {
    placeOrderBtn.disabled = true;
    placeOrderBtn.classList.add("is-loading");
    placeOrderBtn.textContent = "⏳ Saving Order...";
  }

  let result;
  try {
    result = await window.saveOrderToFirestore(orderData);
  } catch {
    result = { success: false, error: "Could not complete order right now. Please try again." };
  }

  if (!result || !result.success) {
    if (placeOrderBtn) {
      placeOrderBtn.disabled = false;
      placeOrderBtn.classList.remove("is-loading");
      placeOrderBtn.textContent = "🔒 Place Order";
    }
    showFormError((result && result.error) || "Could not complete order. Please check your details.");
    return;
  }

  if (confirmOrderId) confirmOrderId.textContent = "Order #" + orderId;
  if (confirmCustomerName) confirmCustomerName.textContent = `${fullName} (${phoneNumber})`;
  if (confirmAccountUser) {
    confirmAccountUser.textContent = window.isUserAuthenticated
      ? `${window.currentUserEmail} (Linked)`
      : "Guest Checkout (Demo)";
  }
  if (confirmAddress) confirmAddress.textContent = `${streetAddress}, ${cityName} - ${pincode}`;
  if (confirmPaymentMethod) confirmPaymentMethod.textContent = selectedPayment;
  if (confirmTotalPaid) confirmTotalPaid.textContent = formatINR(finalTotal);

  if (confirmDatabaseStatus) {
    confirmDatabaseStatus.textContent = "";
    const statusSpan = document.createElement("span");
    if (result.isCloud) {
      statusSpan.style.cssText = "color: var(--accent); font-weight: 700;";
      statusSpan.textContent = "☁️ Saved to Cloud Firestore (account-protected)";
    } else if (result.guest) {
      statusSpan.style.cssText = "color: var(--primary); font-weight: 600;";
      statusSpan.textContent = "📦 Demo receipt saved locally (no PII stored)";
    } else {
      statusSpan.style.cssText = "color: var(--primary); font-weight: 600;";
      statusSpan.textContent = "📦 Demo receipt saved locally (cloud sync pending)";
    }
    confirmDatabaseStatus.appendChild(statusSpan);
  }

  try {
    localStorage.removeItem("trendnest_cart");
  } catch {
    // Ignore storage errors
  }
  cart = [];
  renderCheckoutSummary();

  if (placeOrderBtn) {
    placeOrderBtn.classList.remove("is-loading");
    placeOrderBtn.textContent = "🔒 Place Order";
  }
  if (orderConfirmationOverlay) orderConfirmationOverlay.classList.add("active");
}

// Event bindings (no inline HTML handlers)
document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    selectPaymentMethod(radio.dataset.paymentType || "upi");
  });
});

if (checkoutForm) {
  checkoutForm.addEventListener("submit", handlePlaceOrder);
}

if (placeOrderBtn && hiddenFormSubmitBtn) {
  placeOrderBtn.addEventListener("click", () => hiddenFormSubmitBtn.click());
}

renderCheckoutSummary();
