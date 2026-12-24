/* ========================================================
   TRENDNEST - FIREBASE MODULAR SDK v13.3.0 (firebase-config.js)
   Hardened Authentication & Firestore Orders Database
======================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

// --- 1. FIREBASE CLIENT CONFIGURATION ---
// Note: Firebase Web API keys are public client identifiers, NOT server secrets.
// Data protection MUST be enforced via Firestore Security Rules (see firestore.rules).
// To point to your own project, replace these values with your project's web config.
const firebaseConfig = {
  apiKey: "AIzaSyDOG2jb_MX8DWuVxRYh43gA7hkLt5PhroA",
  authDomain: "trend-nest-12345.firebaseapp.com",
  projectId: "trend-nest-12345",
  storageBucket: "trend-nest-12345.firebasestorage.app",
  messagingSenderId: "781535397649",
  appId: "1:781535397649:web:b05470e908797743616eb0",
  measurementId: "G-6P7CMWRZ9Q"
};

// --- 2. INITIALIZE FIREBASE APIS (Kept private to module scope) ---
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// State
let currentUser = null;
let currentAuthMode = "login"; // 'login' or 'signup'

// Lightweight client-side throttle for auth form submissions
let lastAuthAttemptMs = 0;
const AUTH_COOLDOWN_MS = 1200;

const ALLOWED_PAYMENT_METHODS = new Set([
  "UPI (Google Pay / PhonePe / Paytm)",
  "Cash on Delivery (COD)",
  "Credit / Debit Card"
]);

// ========================================================
// 3. AUTHENTICATION FUNCTIONS
// ========================================================

async function signupUser(email, password) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    showToastNotification("Account created! Welcome to TrendNest.");
    closeAuthModal();
    return { success: true, user: userCredential.user };
  } catch (error) {
    return { success: false, error: getReadableAuthError(error && error.code, "signup") };
  }
}

async function loginUser(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    showToastNotification("You are now logged in.");
    closeAuthModal();
    return { success: true };
  } catch (error) {
    return { success: false, error: getReadableAuthError(error && error.code, "login") };
  }
}

async function logoutUser() {
  try {
    await signOut(auth);
    // Clear any local receipt history on logout to prevent shared-device exposure
    try {
      localStorage.removeItem("trendnest_order_receipts");
      localStorage.removeItem("trendnest_orders");
    } catch {
      // Ignore storage access errors
    }
    showToastNotification("You have been logged out.");
    return { success: true };
  } catch {
    showToastNotification("Error signing out. Please try again.");
    return { success: false, error: "Error signing out. Please try again." };
  }
}

/**
 * Uniform, generic error messages to prevent account enumeration
 * and avoid leaking internal Firebase error codes.
 */
function getReadableAuthError(code, mode) {
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password must be at least 8 characters and include a letter and a number.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network issue. Please check your internet connection.";
    case "auth/email-already-in-use":
      if (mode === "signup") {
        return "Unable to create an account with those details. If you already have an account, please log in.";
      }
      return "Invalid email or password. Please try again.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please try again.";
    default:
      return mode === "signup"
        ? "Unable to create an account right now. Please verify your details and try again."
        : "Invalid email or password. Please try again.";
  }
}

// ========================================================
// 4. VALIDATE & SAVE ORDER TO FIRESTORE ("orders" collection)
// Strict field whitelisting (prevents mass assignment) and NO PII in localStorage
// ========================================================

function sanitizeText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

function validateAndWhitelistOrder(orderData) {
  if (!orderData || typeof orderData !== "object") {
    throw new Error("Invalid order payload.");
  }

  const orderId = sanitizeText(orderData.orderId, 64);
  if (!/^TN-[A-Za-z0-9-]+$/.test(orderId)) {
    throw new Error("Invalid order identifier.");
  }

  const customerRaw = orderData.customer;
  if (!customerRaw || typeof customerRaw !== "object") {
    throw new Error("Missing customer details.");
  }

  const fullName = sanitizeText(customerRaw.fullName, 100);
  const phoneNumber = sanitizeText(customerRaw.phoneNumber, 10);
  const streetAddress = sanitizeText(customerRaw.streetAddress, 250);
  const cityName = sanitizeText(customerRaw.cityName, 80);
  const pincode = sanitizeText(customerRaw.pincode, 6);

  if (fullName.length < 2) throw new Error("Please enter a valid full name.");
  if (!/^[0-9]{10}$/.test(phoneNumber)) throw new Error("Please enter a valid 10-digit mobile number.");
  if (streetAddress.length < 5) throw new Error("Please enter a complete street address.");
  if (cityName.length < 2) throw new Error("Please enter a valid city name.");
  if (!/^[0-9]{6}$/.test(pincode)) throw new Error("Please enter a valid 6-digit pincode.");

  const paymentMethod = sanitizeText(orderData.paymentMethod, 64);
  if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
    throw new Error("Invalid payment method.");
  }

  if (!Array.isArray(orderData.items) || orderData.items.length === 0 || orderData.items.length > 50) {
    throw new Error("Invalid order items.");
  }

  const cleanItems = orderData.items.map((item) => {
    const id = Number(item && item.id);
    const qty = Number(item && item.quantity);
    const price = Number(item && item.price);
    const name = sanitizeText(item && item.name, 120);
    if (!Number.isInteger(id) || id <= 0) throw new Error("Invalid product id.");
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new Error("Invalid item quantity.");
    if (!Number.isFinite(price) || price <= 0) throw new Error("Invalid item price.");
    if (!name) throw new Error("Invalid item name.");
    return { id, name, price, quantity: qty };
  });

  const subtotal = cleanItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal >= 999 ? 0 : 99;
  const totalAmount = subtotal + shippingFee;

  return {
    orderId,
    customer: {
      fullName,
      phoneNumber,
      streetAddress,
      cityName,
      pincode
    },
    items: cleanItems,
    pricing: {
      subtotal,
      shippingFee,
      totalAmount
    },
    paymentMethod,
    orderStatus: "Confirmed",
    orderDate: new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    })
  };
}

function storeMinimalReceipt(orderDoc) {
  // Store ONLY non-PII receipt metadata locally (no name, phone, address, or email)
  try {
    const raw = localStorage.getItem("trendnest_order_receipts");
    const parsed = raw ? JSON.parse(raw) : [];
    const receipts = Array.isArray(parsed) ? parsed : [];
    receipts.unshift({
      orderId: orderDoc.orderId,
      orderDate: orderDoc.orderDate,
      orderStatus: orderDoc.orderStatus,
      itemCount: orderDoc.items.reduce((sum, i) => sum + i.quantity, 0),
      totalAmount: orderDoc.pricing.totalAmount
    });
    localStorage.setItem("trendnest_order_receipts", JSON.stringify(receipts.slice(0, 20)));
  } catch {
    // Ignore storage errors
  }
}

async function saveOrderToFirestore(orderData) {
  let cleanOrder;
  try {
    cleanOrder = validateAndWhitelistOrder(orderData);
  } catch (validationErr) {
    return { success: false, isCloud: false, error: validationErr.message };
  }

  const user = auth.currentUser || currentUser;

  // Store minimal non-PII receipt locally
  storeMinimalReceipt(cleanOrder);

  // Only attempt Firestore write when authenticated (matches firestore.rules)
  if (!user) {
    return { success: true, orderId: cleanOrder.orderId, isCloud: false, guest: true };
  }

  const completeOrderDocument = {
    ...cleanOrder,
    userId: user.uid,
    userEmail: user.email || "",
    isGuestCheckout: false,
    createdAt: serverTimestamp(),
    timestampISO: new Date().toISOString()
  };

  try {
    const orderDocRef = doc(db, "orders", cleanOrder.orderId);
    await setDoc(orderDocRef, completeOrderDocument);
    return { success: true, orderId: cleanOrder.orderId, isCloud: true };
  } catch {
    return { success: true, orderId: cleanOrder.orderId, isCloud: false };
  }
}

// ========================================================
// 5. AUTH STATE LISTENER & SAFE NAV BAR UI SYNC
// ========================================================
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  window.currentUserEmail = user ? user.email || "" : "";
  window.isUserAuthenticated = Boolean(user);
  updateAuthNavUI(user);
  updateCheckoutUserInfo(user);
});

function updateAuthNavUI(user) {
  const navAuthContainers = document.querySelectorAll(".nav-auth-container");

  navAuthContainers.forEach((container) => {
    container.textContent = "";

    if (user) {
      const badge = document.createElement("div");
      badge.className = "user-profile-badge";
      badge.title = user.email || "Signed in";

      const avatar = document.createElement("span");
      avatar.className = "user-avatar";
      avatar.textContent = "👤";

      const emailSpan = document.createElement("span");
      emailSpan.className = "user-email-text";
      emailSpan.textContent = user.email || "Account";

      badge.appendChild(avatar);
      badge.appendChild(emailSpan);

      const logoutBtn = document.createElement("button");
      logoutBtn.type = "button";
      logoutBtn.className = "logout-nav-btn";
      logoutBtn.textContent = "Logout";
      logoutBtn.addEventListener("click", () => {
        logoutUser();
      });

      container.appendChild(badge);
      container.appendChild(logoutBtn);
    } else {
      const loginBtn = document.createElement("button");
      loginBtn.type = "button";
      loginBtn.className = "auth-nav-btn";

      const icon = document.createElement("span");
      icon.textContent = "👤";
      loginBtn.appendChild(icon);
      loginBtn.appendChild(document.createTextNode(" Login / Sign Up"));

      loginBtn.addEventListener("click", () => {
        openAuthModal("login");
      });

      container.appendChild(loginBtn);
    }
  });
}

function updateCheckoutUserInfo(user) {
  const checkoutUserBanner = document.getElementById("checkoutUserBanner");
  if (!checkoutUserBanner) return;

  checkoutUserBanner.style.display = "flex";
  checkoutUserBanner.textContent = "";

  const icon = document.createElement("span");
  const infoWrap = document.createElement("div");

  if (user) {
    icon.textContent = "👤";
    const strong = document.createElement("strong");
    strong.textContent = "Logged in as: ";
    infoWrap.appendChild(strong);
    infoWrap.appendChild(document.createTextNode(user.email || "Account"));

    const note = document.createElement("span");
    note.style.cssText = "font-size: 0.8rem; color: var(--accent); margin-left: 6px;";
    note.textContent = "(Order will be linked to your account)";
    infoWrap.appendChild(note);
  } else {
    icon.textContent = "ℹ️";
    infoWrap.appendChild(document.createTextNode("Checking out as "));
    const strong = document.createElement("strong");
    strong.textContent = "Guest";
    infoWrap.appendChild(strong);
    infoWrap.appendChild(document.createTextNode(". "));

    const link = document.createElement("a");
    link.href = "#";
    link.textContent = "Log in or Sign up";
    link.style.cssText = "color: var(--primary); text-decoration: underline; font-weight: 600;";
    link.addEventListener("click", (e) => {
      e.preventDefault();
      openAuthModal("login");
    });
    infoWrap.appendChild(link);
    infoWrap.appendChild(document.createTextNode(" to save orders to your account."));
  }

  checkoutUserBanner.appendChild(icon);
  checkoutUserBanner.appendChild(infoWrap);
}

// ========================================================
// 6. LOGIN / SIGNUP MODAL UI CONTROLLER (No inline handlers)
// ========================================================

function openAuthModal(mode = "login") {
  ensureAuthModalInDOM();
  currentAuthMode = mode === "signup" ? "signup" : "login";

  const overlay = document.getElementById("authModalOverlay");
  const tabLogin = document.getElementById("authTabLogin");
  const tabSignup = document.getElementById("authTabSignup");
  const submitBtn = document.getElementById("authSubmitBtn");
  const modalSubtitle = document.getElementById("authModalSubtitle");
  const confirmPasswordGroup = document.getElementById("confirmPasswordGroup");
  const passwordInput = document.getElementById("authPasswordInput");
  const alertError = document.getElementById("authAlertError");
  const alertSuccess = document.getElementById("authAlertSuccess");

  if (alertError) alertError.style.display = "none";
  if (alertSuccess) alertSuccess.style.display = "none";

  if (currentAuthMode === "signup") {
    tabLogin.classList.remove("active");
    tabSignup.classList.add("active");
    submitBtn.textContent = "Create Account";
    modalSubtitle.textContent = "Join TrendNest for faster checkout and order tracking";
    confirmPasswordGroup.style.display = "block";
    if (passwordInput) {
      passwordInput.setAttribute("autocomplete", "new-password");
      passwordInput.placeholder = "8+ chars, with letter & number";
    }
  } else {
    tabSignup.classList.remove("active");
    tabLogin.classList.add("active");
    submitBtn.textContent = "Log In to Account";
    modalSubtitle.textContent = "Sign in to access your orders and saved wishlist";
    confirmPasswordGroup.style.display = "none";
    if (passwordInput) {
      passwordInput.setAttribute("autocomplete", "current-password");
      passwordInput.placeholder = "Enter your password";
    }
  }

  overlay.classList.add("active");
  document.body.style.overflow = "hidden";

  setTimeout(() => {
    const emailInput = document.getElementById("authEmailInput");
    if (emailInput) emailInput.focus();
  }, 100);
}

function closeAuthModal() {
  const overlay = document.getElementById("authModalOverlay");
  if (overlay) {
    overlay.classList.remove("active");
    document.body.style.overflow = "";
  }
  const form = document.getElementById("authModalForm");
  if (form) form.reset();
}

async function handleAuthFormSubmit(e) {
  e.preventDefault();

  const now = Date.now();
  const alertError = document.getElementById("authAlertError");
  const alertSuccess = document.getElementById("authAlertSuccess");
  const submitBtn = document.getElementById("authSubmitBtn");

  alertError.style.display = "none";
  alertSuccess.style.display = "none";

  if (now - lastAuthAttemptMs < AUTH_COOLDOWN_MS) {
    alertError.textContent = "Please wait a moment before trying again.";
    alertError.style.display = "block";
    return;
  }
  lastAuthAttemptMs = now;

  const email = document.getElementById("authEmailInput").value.trim();
  const password = document.getElementById("authPasswordInput").value;
  const confirmPassword = document.getElementById("authConfirmPasswordInput")?.value || "";

  if (!email || !password) {
    alertError.textContent = "Please fill in all required fields.";
    alertError.style.display = "block";
    return;
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alertError.textContent = "Please enter a valid email address.";
    alertError.style.display = "block";
    return;
  }

  if (password.length > 128) {
    alertError.textContent = "Password is too long.";
    alertError.style.display = "block";
    return;
  }

  if (currentAuthMode === "signup") {
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      alertError.textContent = "Password must be at least 8 characters and include a letter and a number.";
      alertError.style.display = "block";
      return;
    }
    if (password !== confirmPassword) {
      alertError.textContent = "Passwords do not match. Please re-enter.";
      alertError.style.display = "block";
      return;
    }
  }

  submitBtn.disabled = true;
  submitBtn.textContent = currentAuthMode === "signup" ? "Creating Account..." : "Signing In...";

  const result = currentAuthMode === "signup"
    ? await signupUser(email, password)
    : await loginUser(email, password);

  submitBtn.disabled = false;
  submitBtn.textContent = currentAuthMode === "signup" ? "Create Account" : "Log In to Account";

  if (!result.success) {
    alertError.textContent = result.error;
    alertError.style.display = "block";
  }
}

function ensureAuthModalInDOM() {
  if (document.getElementById("authModalOverlay")) return;

  const modalHTML = `
    <div class="auth-modal-overlay" id="authModalOverlay">
      <div class="auth-modal-card" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
        <button type="button" class="auth-modal-close" id="authModalCloseBtn" aria-label="Close login modal">✕</button>

        <div class="auth-modal-header">
          <div class="brand-icon" aria-hidden="true">🛍️</div>
          <h3 id="authModalTitle">Welcome to TrendNest</h3>
          <p id="authModalSubtitle">Sign in or create an account</p>
        </div>

        <div class="auth-tabs">
          <button type="button" class="auth-tab-btn active" id="authTabLogin">Log In</button>
          <button type="button" class="auth-tab-btn" id="authTabSignup">Sign Up</button>
        </div>

        <div class="auth-alert-error" id="authAlertError" role="alert"></div>
        <div class="auth-alert-success" id="authAlertSuccess" role="status"></div>

        <form id="authModalForm" novalidate>
          <div class="form-group">
            <label for="authEmailInput" class="form-label">Email Address <span class="required">*</span></label>
            <input
              type="email"
              id="authEmailInput"
              class="form-control"
              placeholder="name@example.com"
              maxlength="254"
              required
              autocomplete="email"
            >
          </div>

          <div class="form-group">
            <label for="authPasswordInput" class="form-label">Password <span class="required">*</span></label>
            <input
              type="password"
              id="authPasswordInput"
              class="form-control"
              placeholder="Enter your password"
              maxlength="128"
              required
              autocomplete="current-password"
            >
          </div>

          <div class="form-group" id="confirmPasswordGroup" style="display: none;">
            <label for="authConfirmPasswordInput" class="form-label">Confirm Password <span class="required">*</span></label>
            <input
              type="password"
              id="authConfirmPasswordInput"
              class="form-control"
              placeholder="Re-enter your password"
              maxlength="128"
              autocomplete="new-password"
            >
          </div>

          <button type="submit" class="auth-submit-btn" id="authSubmitBtn">Log In</button>
        </form>

        <div class="auth-footer-text" id="authFooterSwitch">
          <span>Protected with Firebase Authentication</span>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHTML);

  const overlay = document.getElementById("authModalOverlay");
  const closeBtn = document.getElementById("authModalCloseBtn");
  const tabLogin = document.getElementById("authTabLogin");
  const tabSignup = document.getElementById("authTabSignup");
  const form = document.getElementById("authModalForm");

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeAuthModal();
  });
  closeBtn.addEventListener("click", closeAuthModal);
  tabLogin.addEventListener("click", () => openAuthModal("login"));
  tabSignup.addEventListener("click", () => openAuthModal("signup"));
  form.addEventListener("submit", handleAuthFormSubmit);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("active")) {
      closeAuthModal();
    }
  });
}

function showToastNotification(message) {
  if (typeof window.showToast === "function") {
    window.showToast(message);
    return;
  }
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    container.id = "toastContainer";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = "toast";

  const icon = document.createElement("span");
  icon.textContent = "⚡";
  const text = document.createElement("span");
  text.textContent = String(message ?? "");
  toast.appendChild(icon);
  toast.appendChild(text);

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    setTimeout(() => toast.remove(), 400);
  }, 2600);
}

// Bind existing static auth trigger buttons (no inline onclick needed)
function bindStaticAuthButtons() {
  document.querySelectorAll(".auth-nav-btn").forEach((btn) => {
    if (!btn.dataset.authBound) {
      btn.dataset.authBound = "true";
      btn.addEventListener("click", () => openAuthModal("login"));
    }
  });
  const guestLink = document.getElementById("checkoutGuestLoginLink");
  if (guestLink && !guestLink.dataset.authBound) {
    guestLink.dataset.authBound = "true";
    guestLink.addEventListener("click", (e) => {
      e.preventDefault();
      openAuthModal("login");
    });
  }
}

// Expose only minimal required API (do NOT expose raw auth/db instances)
window.saveOrderToFirestore = saveOrderToFirestore;
window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.logoutUser = logoutUser;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    ensureAuthModalInDOM();
    bindStaticAuthButtons();
  });
} else {
  ensureAuthModalInDOM();
  bindStaticAuthButtons();
}
