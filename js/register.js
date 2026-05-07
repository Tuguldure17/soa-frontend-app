/**
 * register.js
 * SOAP RegisterUser operation руу хандана.
 * Flow: Frontend -> SOAP Service -> RegisterUser -> Response
 */

const registerForm = document.getElementById("registerForm");
const submitBtn    = document.getElementById("submitBtn");

registerForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const username        = document.getElementById("username").value.trim();
  const password        = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // Client-side validation
  if (!username || !password) {
    showToast("Username болон нууц үгийг оруулна уу", "error");
    return;
  }

  if (password !== confirmPassword) {
    showToast("Нууц үг таарахгүй байна", "error");
    return;
  }

  if (password.length < 4) {
    showToast("Нууц үг хамгийн багадаа 4 тэмдэгт байх ёстой", "error");
    return;
  }

  // Build SOAP envelope
  const soapBody = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                      xmlns:auth="http://example.com/auth">
      <soapenv:Header/>
      <soapenv:Body>
        <auth:RegisterUserRequest>
          <auth:username>${escapeXml(username)}</auth:username>
          <auth:password>${escapeXml(password)}</auth:password>
        </auth:RegisterUserRequest>
      </soapenv:Body>
    </soapenv:Envelope>
  `;

  setLoading(submitBtn, true);

  try {
    const response = await fetch(CONFIG.SOAP_URL, {
      method: "POST",
      headers: { "Content-Type": "text/xml;charset=UTF-8" },
      body: soapBody
    });

    const resultText = await response.text();
    const xmlDoc     = new DOMParser().parseFromString(resultText, "text/xml");

    const messageNode = xmlDoc.querySelector("message") || xmlDoc.querySelector("*|message");
    const successNode = xmlDoc.querySelector("success") || xmlDoc.querySelector("*|success");

    const message = messageNode ? messageNode.textContent : "";
    const success = successNode ? successNode.textContent : "";

    if (
      success === "true" ||
      resultText.includes("registered successfully") ||
      resultText.includes("success")
    ) {
      showToast("Амжилттай бүртгэгдлээ! Нэвтэрнэ үү.", "success");
      setTimeout(() => { window.location.href = "login.html"; }, 1500);
    } else if (resultText.includes("already exists") || resultText.includes("exists")) {
      showToast("Энэ username аль хэдийн бүртгэлтэй байна", "error");
    } else {
      showToast(message || "Бүртгэл амжилтгүй болсон", "error");
      console.error("SOAP Response:", resultText);
    }
  } catch (error) {
    console.error("Register error:", error);
    showToast("SOAP сервистэй холбогдож чадсангүй", "error");
  } finally {
    setLoading(submitBtn, false);
  }
});

// XML injection-оос хамгаалах
function escapeXml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
