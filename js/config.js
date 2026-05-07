/**
 * config.js – Бүх сервисийн URL-уудыг нэг газарт тодорхойлно.
 * Lab 8 дээр GATEWAY_URL ашиглаж, бусдыг хаана.
 */

const CONFIG = {
  // Lab 7: Cloud URLs (DigitalOcean Droplet)
  SOAP_URL:    "http://143.198.195.126:8081/ws",
  JSON_URL:    "http://143.198.195.126:8080",
  FILE_URL:    "http://143.198.195.126:8082",

  // Lab 8: API Gateway (Lab 8 дээр энийг ашиглана)
  // GATEWAY_URL: "http://GATEWAY_IP",
};

// ── Toast helper ──────────────────────────────────────────────
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.className = "toast"; }, 3000);
}

// ── Loading button helper ─────────────────────────────────────
function setLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.dataset.original = btn.innerHTML;
    btn.innerHTML = '<span class="spinner"></span>Түр хүлээнэ үү...';
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.original || btn.innerHTML;
    btn.disabled = false;
  }
}

// ── Auth helpers ──────────────────────────────────────────────
function getToken() {
  return localStorage.getItem("token");
}

function getUserId() {
  return localStorage.getItem("userId");
}

function getUsername() {
  return localStorage.getItem("username");
}

function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("username");
}

function requireAuth() {
  if (!getToken()) {
    showToast("Та эхлээд нэвтэрнэ үү", "error");
    setTimeout(() => { window.location.href = "login.html"; }, 1000);
    return false;
  }
  return true;
}

function logout() {
  clearAuth();
  window.location.href = "login.html";
}
