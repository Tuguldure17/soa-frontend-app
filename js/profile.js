/**
 * profile.js
 * REST User Service руу хандана (JSON Service).
 * Auth flow: Frontend -> JSON Service -> Middleware -> SOAP ValidateToken -> allow/deny
 *
 * Lab 7: Avatar upload -> File Manager Service -> DigitalOcean Spaces
 */

// ── Auth шалгах ───────────────────────────────────────────────
if (!requireAuth()) {
  // requireAuth() нь login.html руу redirect хийнэ
}

const profileForm = document.getElementById("profileForm");

// ── Page ачаалах ──────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  loadMyProfile();
  loadAllUsers();
  setupAvatarUpload();
});

// ── Өөрийн профайл ачаалах ───────────────────────────────────
async function loadMyProfile() {
  const userId = getUserId();
  if (!userId) return;

  try {
    const response = await fetch(`${CONFIG.JSON_URL}/users/${userId}`, {
      headers: { "Authorization": getToken() }
    });

    if (response.status === 401 || response.status === 403) {
      showToast("Сессий дууссан. Дахин нэвтэрнэ үү.", "error");
      setTimeout(logout, 1500);
      return;
    }

    if (response.ok) {
      const user = await response.json();
      fillForm(user);
      // Avatar шинэчлэх
      if (user.avatarUrl) {
        document.getElementById("avatarImg").src = user.avatarUrl;
      } else {
        document.getElementById("avatarImg").src =
          `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || "User")}&background=6658e3&color=fff&size=100`;
      }
    } else {
      showToast("Профайл ачаалахад алдаа гарлаа", "error");
    }
  } catch (err) {
    console.error("loadMyProfile:", err);
    showToast("Серверт холбогдож чадсангүй", "error");
  }
}

// ── Бүх хэрэглэгчид ──────────────────────────────────────────
async function loadAllUsers() {
  const tbody = document.getElementById("usersBody");

  try {
    const response = await fetch(`${CONFIG.JSON_URL}/users`, {
      headers: { "Authorization": getToken() }
    });

    if (!response.ok) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#e74c3c;">Ачаалж чадсангүй</td></tr>`;
      return;
    }

    const users = await response.json();

    if (!users || users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#aaa;">Хэрэглэгч байхгүй</td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => `
      <tr onclick="selectUser(${u.id}, '${escapeHtml(u.name)}', '${escapeHtml(u.email)}', '${escapeHtml(u.phone || "")}', '${escapeHtml(u.bio || "")}')">
        <td>${u.id}</td>
        <td>${escapeHtml(u.name)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${escapeHtml(u.phone || "–")}</td>
        <td>${escapeHtml(u.bio || "–")}</td>
      </tr>
    `).join("");
  } catch (err) {
    console.error("loadAllUsers:", err);
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#e74c3c;">Серверт холбогдож чадсангүй</td></tr>`;
  }
}

// ── Хүснэгтийн мөр дарахад form-д дүүргэх ───────────────────
function selectUser(id, name, email, phone, bio) {
  document.getElementById("userId").value = id;
  document.getElementById("name").value   = name;
  document.getElementById("email").value  = email;
  document.getElementById("phone").value  = phone;
  document.getElementById("bio").value    = bio;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Form дүүргэх ──────────────────────────────────────────────
function fillForm(user) {
  document.getElementById("userId").value   = user.id    ?? "";
  document.getElementById("name").value     = user.name  ?? "";
  document.getElementById("email").value    = user.email ?? "";
  document.getElementById("phone").value    = user.phone ?? "";
  document.getElementById("bio").value      = user.bio   ?? "";
  document.getElementById("username").value = user.username ?? getUsername() ?? "";
}

// ── Профайл хадгалах (Create эсвэл Update) ───────────────────
profileForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const userId = document.getElementById("userId").value;
  const body   = getFormData();
  const btn    = profileForm.querySelector("button[type='submit']");

  setLoading(btn, true);

  try {
    let response;

    if (userId) {
      // Update
      response = await fetch(`${CONFIG.JSON_URL}/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": getToken()
        },
        body: JSON.stringify(body)
      });
    } else {
      // Create
      response = await fetch(`${CONFIG.JSON_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": getToken()
        },
        body: JSON.stringify(body)
      });
    }

    if (response.status === 401 || response.status === 403) {
      showToast("Эрх байхгүй. Дахин нэвтэрнэ үү.", "error");
      setTimeout(logout, 1500);
      return;
    }

    if (response.ok) {
      const result = await response.json();
      fillForm(result);
      showToast(userId ? "Профайл шинэчлэгдлээ ✓" : "Профайл үүслээ ✓", "success");
      await loadAllUsers();
    } else {
      const err = await response.text();
      showToast("Хадгалахад алдаа гарлаа", "error");
      console.error(err);
    }
  } catch (err) {
    console.error("save profile:", err);
    showToast("Серверт холбогдож чадсангүй", "error");
  } finally {
    setLoading(btn, false);
  }
});

// ── Устгах баталгаажуулалт ────────────────────────────────────
function confirmDelete() {
  const userId = document.getElementById("userId").value;
  if (!userId) {
    showToast("Устгах хэрэглэгчийн ID байхгүй байна", "error");
    return;
  }
  if (confirm("Та энэ профайлыг устгахдаа итгэлтэй байна уу?")) {
    deleteUser(userId);
  }
}

async function deleteUser(userId) {
  try {
    const response = await fetch(`${CONFIG.JSON_URL}/users/${userId}`, {
      method: "DELETE",
      headers: { "Authorization": getToken() }
    });

    if (response.ok) {
      showToast("Профайл устгагдлаа", "info");
      clearForm();
      await loadAllUsers();
    } else {
      showToast("Устгахад алдаа гарлаа", "error");
    }
  } catch (err) {
    console.error("deleteUser:", err);
    showToast("Серверт холбогдож чадсангүй", "error");
  }
}

// ── Avatar upload (Lab 7 – File Manager Service) ─────────────
function setupAvatarUpload() {
  const fileInput    = document.getElementById("avatarFile");
  const avatarImg    = document.getElementById("avatarImg");
  const avatarStatus = document.getElementById("avatarStatus");

  fileInput.addEventListener("change", async function () {
    const file = fileInput.files[0];
    if (!file) return;

    // Зөвхөн зураг
    if (!file.type.startsWith("image/")) {
      showToast("Зөвхөн зураг файл оруулна уу", "error");
      return;
    }

    // 5MB хязгаар
    if (file.size > 5 * 1024 * 1024) {
      showToast("Зургийн хэмжээ 5MB-аас хэтрэхгүй байх ёстой", "error");
      return;
    }

    avatarStatus.textContent = "Байршуулж байна...";

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${CONFIG.FILE_URL}/files/upload`, {
        method: "POST",
        headers: { "Authorization": getToken() },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        const imageUrl = result.url || result.fileUrl;

        // Avatar шинэчлэх
        avatarImg.src = imageUrl;
        avatarStatus.textContent = "Зураг амжилттай байршлаа ✓";

        // Profile DB-д URL хадгалах
        const userId = document.getElementById("userId").value;
        if (userId) {
          await fetch(`${CONFIG.JSON_URL}/users/${userId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": getToken()
            },
            body: JSON.stringify({ avatarUrl: imageUrl })
          });
        }

        showToast("Зураг амжилттай байршлаа", "success");
      } else {
        avatarStatus.textContent = "";
        showToast("Зураг байршуулахад алдаа гарлаа", "error");
      }
    } catch (err) {
      console.error("avatar upload:", err);
      avatarStatus.textContent = "";
      // File Manager Service Lab 7 дээр нэмэгдэнэ
      showToast("File Manager Service Lab 7 дээр нэмэгдэнэ", "info");
    }
  });
}

// ── Helpers ───────────────────────────────────────────────────
function getFormData() {
  return {
    name:  document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    bio:   document.getElementById("bio").value.trim()
  };
}

function clearForm() {
  ["userId", "name", "email", "phone", "bio", "username"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
