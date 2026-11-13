/* ========================================================
   TRENDNEST - FIREBASE MODULAR SDK v13.3.0 (firebase-config.js)
   Authentication (Email/Password) & Firestore Orders Database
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

// --- 1. YOUR FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyDOG2jb_MX8DWuVxRYh43gA7hkLt5PhroA",
  authDomain: "trend-nest-12345.firebaseapp.com",
  projectId: "trend-nest-12345",
  storageBucket: "trend-nest-12345.firebasestorage.app",
  messagingSenderId: "781535397649",
  appId: "1:781535397649:web:b05470e908797743616eb0",
  measurementId: "G-6P7CMWRZ9Q"
};

// --- 2. INITIALIZE FIREBASE APIS ---
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Current User State
let currentUser = null;
let currentAuthMode = "login"; // 'login' or 'signup'

// ========================================================
// 3. AUTHENTICATION FUNCTIONS
// ========================================================

/**
 * Sign Up with Email and Password
 */
async function signupUser(email, password) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    showToastNotification(`Welcome to TrendNest, ${userCredential.user.email}! 🎉`);
    closeAuthModal();
    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error("Signup error:", error);
    return { success: false, error: getReadableAuthError(error.code) };
  }
}

/**
 * Log In with Email and Password
 */
async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    showToastNotification(`Logged in as ${userCredential.user.email} 👋`);
    closeAuthModal();
    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, error: getReadableAuthError(error.code) };
  }
}

/**
 * Log Out
 */
async function logoutUser() {
  try {
    await signOut(auth);
    showToastNotification("You have been logged out.");
    return { success: true };
  } catch (error) {
    console.error("Logout error:", error);
    showToastNotification("Error signing out.");
    return { success: false, error: error.message };
  }
}

/**
 * Map Firebase Auth Error Codes to friendly beginner English
 */
function getReadableAuthError(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Please log in instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password. Please try again.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network issue. Please check your internet connection.";
    default:
      return "Authentication error: " + (code ? code.replace("auth/", "") : "Please check your details.");
  }
}

// ========================================================
// 4. SAVE ORDER TO FIRESTORE ("orders" collection)
// Attaches user's uid and email
// ========================================================
async function saveOrderToFirestore(orderData) {
  const user = auth.currentUser || currentUser;

  // Enhance order document with authenticated user details
  const completeOrderDocument = {
    ...orderData,
    userId: user ? user.uid : "guest",
    userEmail: user ? user.email : (orderData.customer?.email || "guest"),
    isGuestCheckout: !user,
    createdAt: serverTimestamp(),
    timestampISO: new Date().toISOString()
  };

  // 1. Always keep local backup
  const existingOrders = JSON.parse(localStorage.getItem("trendnest_orders")) || [];
  existingOrders.unshift(completeOrderDocument);
  localStorage.setItem("trendnest_orders", JSON.stringify(existingOrders));

  // 2. Save directly to Cloud Firestore "orders" collection
  try {
    const orderDocRef = doc(db, "orders", orderData.orderId);
    await setDoc(orderDocRef, completeOrderDocument);
    console.log(`✅ Order ${orderData.orderId} saved to Firestore "orders" collection for user ${completeOrderDocument.userEmail}!`);
    return { success: true, orderId: orderData.orderId, isCloud: true };
  } catch (firestoreError) {
    console.error("❌ Error saving order to Firestore:", firestoreError);
    // Still returns success with backup so checkout flow never breaks
    return { success: true, orderId: orderData.orderId, isCloud: false, error: firestoreError.message };
  }
}

// ========================================================
// 5. AUTH STATE LISTENER & NAV BAR UI SYNC
// ========================================================
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  window.currentUser = user;
  updateAuthNavUI(user);

  // If on checkout page, prefill user email or show welcome badge
  updateCheckoutUserInfo(user);
});

/**
 * Update the Top Navigation Bar with Login/Signup or User Profile & Logout
 */
function updateAuthNavUI(user) {
  const navAuthContainers = document.querySelectorAll(".nav-auth-container");
  
  navAuthContainers.forEach(container => {
    if (user) {
      // Logged In: Show user email and Logout button
      container.innerHTML = `
        <div class="user-profile-badge" title="${escapeHTML(user.email)}">
          <span class="user-avatar">👤</span>
          <span class="user-email-text">${escapeHTML(user.email)}</span>
        </div>
        <button class="logout-nav-btn" onclick="window.logoutUser()">
          Logout
        </button>
      `;
    } else {
      // Logged Out: Show Login/Signup button
      container.innerHTML = `
        <button class="auth-nav-btn" onclick="window.openAuthModal('login')">
          <span>👤</span> Login / Sign Up
        </button>
      `;
    }
  });
}

/**
 * On Checkout page, indicate logged in status
 */
function updateCheckoutUserInfo(user) {
  const checkoutUserBanner = document.getElementById("checkoutUserBanner");
  if (checkoutUserBanner) {
    if (user) {
      checkoutUserBanner.style.display = "flex";
      checkoutUserBanner.innerHTML = `
        <span>👤</span>
        <div>
          <strong>Logged in as:</strong> ${escapeHTML(user.email)}
          <span style="font-size: 0.8rem; color: var(--accent); margin-left: 6px;">(Order will be linked to your account)</span>
        </div>
      `;
    } else {
      checkoutUserBanner.style.display = "flex";
      checkoutUserBanner.innerHTML = `
        <span>ℹ️</span>
        <div>
          Checking out as <strong>Guest</strong>. <a href="#" onclick="window.openAuthModal('login'); return false;" style="color: var(--primary); text-decoration: underline; font-weight: 600;">Log in or Sign up</a> to save orders to your account.
        </div>
      `;
    }
  }
}

// ========================================================
// 6. LOGIN / SIGNUP MODAL UI CONTROLLER
// ========================================================

function openAuthModal(mode = "login") {
  ensureAuthModalInDOM();
  currentAuthMode = mode;

  const overlay = document.getElementById("authModalOverlay");
  const tabLogin = document.getElementById("authTabLogin");
  const tabSignup = document.getElementById("authTabSignup");
  const submitBtn = document.getElementById("authSubmitBtn");
  const modalSubtitle = document.getElementById("authModalSubtitle");
  const confirmPasswordGroup = document.getElementById("confirmPasswordGroup");
  const alertError = document.getElementById("authAlertError");
  const alertSuccess = document.getElementById("authAlertSuccess");

  if (alertError) alertError.style.display = "none";
  if (alertSuccess) alertSuccess.style.display = "none";

  if (mode === "signup") {
    tabLogin.classList.remove("active");
    tabSignup.classList.add("active");
    submitBtn.textContent = "Create Account";
    modalSubtitle.textContent = "Join TrendNest for faster checkout and order tracking";
    confirmPasswordGroup.style.display = "block";
  } else {
    tabSignup.classList.remove("active");
    tabLogin.classList.add("active");
    submitBtn.textContent = "Log In to Account";
    modalSubtitle.textContent = "Sign in to access your orders and saved wishlist";
    confirmPasswordGroup.style.display = "none";
  }

  overlay.classList.add("active");
  document.body.style.overflow = "hidden";

  // Focus email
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
  // Clear forms
  const form = document.getElementById("authModalForm");
  if (form) form.reset();
}

/**
 * Handle Auth Form Submit (Login or Sign Up)
 */
async function handleAuthFormSubmit(e) {
  e.preventDefault();

  const email = document.getElementById("authEmailInput").value.trim();
  const password = document.getElementById("authPasswordInput").value;
  const confirmPassword = document.getElementById("authConfirmPasswordInput")?.value;
  const alertError = document.getElementById("authAlertError");
  const alertSuccess = document.getElementById("authAlertSuccess");
  const submitBtn = document.getElementById("authSubmitBtn");

  alertError.style.display = "none";
  alertSuccess.style.display = "none";

  // Basic validation
  if (!email || !password) {
    alertError.textContent = "Please fill in all required fields.";
    alertError.style.display = "block";
    return;
  }

  if (currentAuthMode === "signup") {
    if (password.length < 6) {
      alertError.textContent = "Password must be at least 6 characters long.";
      alertError.style.display = "block";
      return;
    }
    if (password !== confirmPassword) {
      alertError.textContent = "Passwords do not match. Please re-enter.";
      alertError.style.display = "block";
      return;
    }
  }

  // Loading state
  submitBtn.disabled = true;
  submitBtn.textContent = currentAuthMode === "signup" ? "Creating Account..." : "Signing In...";

  let result;
  if (currentAuthMode === "signup") {
    result = await signupUser(email, password);
  } else {
    result = await loginUser(email, password);
  }

  submitBtn.disabled = false;
  submitBtn.textContent = currentAuthMode === "signup" ? "Create Account" : "Log In to Account";

  if (!result.success) {
    alertError.textContent = result.error;
    alertError.style.display = "block";
  }
}

/**
 * Ensure the Auth Modal HTML is present in the DOM across any page
 */
function ensureAuthModalInDOM() {
  if (document.getElementById("authModalOverlay")) return;

  const modalHTML = `
    <div class="auth-modal-overlay" id="authModalOverlay" onclick="if(event.target===this) window.closeAuthModal()">
      <div class="auth-modal-card">
        <button class="auth-modal-close" onclick="window.closeAuthModal()" title="Close">✕</button>
        
        <div class="auth-modal-header">
          <div class="brand-icon">🛍️</div>
          <h3 id="authModalTitle">Welcome to TrendNest</h3>
          <p id="authModalSubtitle">Sign in or create an account</p>
        </div>

        <!-- Auth Tabs: Login vs Sign Up -->
        <div class="auth-tabs">
          <button type="button" class="auth-tab-btn active" id="authTabLogin" onclick="window.openAuthModal('login')">
            Log In
          </button>
          <button type="button" class="auth-tab-btn" id="authTabSignup" onclick="window.openAuthModal('signup')">
            Sign Up
          </button>
        </div>

        <!-- Alerts -->
        <div class="auth-alert-error" id="authAlertError"></div>
        <div class="auth-alert-success" id="authAlertSuccess"></div>

        <!-- Auth Form -->
        <form id="authModalForm" onsubmit="window.handleAuthFormSubmit(event)">
          <div class="form-group">
            <label for="authEmailInput" class="form-label">Email Address <span class="required">*</span></label>
            <input 
              type="email" 
              id="authEmailInput" 
              class="form-control" 
              placeholder="name@example.com" 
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
              placeholder="At least 6 characters" 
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
              autocomplete="new-password"
            >
          </div>

          <button type="submit" class="auth-submit-btn" id="authSubmitBtn">
            Log In
          </button>
        </form>

        <div class="auth-footer-text" id="authFooterSwitch">
          <span>Protected with Firebase Authentication</span>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHTML);
}

// Helpers
function escapeHTML(str) {
  if (!str) return "";
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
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
  toast.innerHTML = `<span>⚡</span><span>${escapeHTML(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = "opacity 0.4s ease, transform 0.4s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    setTimeout(() => toast.remove(), 400);
  }, 2600);
}

// Attach globally for window & inline onclick triggers
window.auth = auth;
window.db = db;
window.signupUser = signupUser;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.saveOrderToFirestore = saveOrderToFirestore;
window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.handleAuthFormSubmit = handleAuthFormSubmit;

// Inject modal on initial load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", ensureAuthModalInDOM);
} else {
  ensureAuthModalInDOM();
}

console.log("🔥 Firebase Modular v13.3.0 Auth & Firestore Ready!");
