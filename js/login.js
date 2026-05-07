/**
 * login.js
 * SOAP LoginUser operation руу хандана.
 * Flow: Frontend -> SOAP Service -> LoginUser -> token авах -> localStorage хадгалах
 */

const loginForm = document.getElementById("loginForm");
const submitBtn = document.getElementById("submitBtn");

loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  if (!username || !password) {
    showToast("Username болон нууц үгийг оруулна уу", "error");
    return;
  }

  // Build SOAP envelope – LoginUser operation
  const soapBody = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                      xmlns:auth="http://example.com/auth">
      <soapenv:Header/>
      <soapenv:Body>
        <auth:LoginUserRequest>
          <auth:username>${escapeXml(username)}</auth:username>
          <auth:password>${escapeXml(password)}</auth:password>
        </auth:LoginUserRequest>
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

    // SOAP namespace-тэй болон namespace-гүй хоёуланг нь дэмжих
    const getNode = (tag) =>
      xmlDoc.querySelector(tag) ||
      xmlDoc.querySelector(`*|${tag}`) ||
      xmlDoc.getElementsByTagNameNS("*", tag)[0];

    const tokenNode   = getNode("token");
    const messageNode = getNode("message");
    const userIdNode  = getNode("userId");

    const token   = tokenNode   ? tokenNode.textContent.trim()   : "";
    const message = messageNode ? messageNode.textContent.trim() : "";
    const userId  = userIdNode  ? userIdNode.textContent.trim()  : "";

    if (token && (message.toLowerCase().includes("success") || message.toLowerCase().includes("амжилт"))) {
      // Token болон userId-г localStorage-д хадгалах
      localStorage.setItem("token",    token);
      localStorage.setItem("userId",   userId);
      localStorage.setItem("username", username);

      showToast("Амжилттай нэвтэрлээ!", "success");
      setTimeout(() => { window.location.href = "profile.html"; }, 1000);
    } else {
      showToast(message || "Нэвтрэх нэр эсвэл нууц үг буруу", "error");
      console.error("SOAP Response:", resultText);
    }
  } catch (error) {
    console.error("Login error:", error);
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
