/* ==========================================================================
   Furniture Haven — Authentication
   ========================================================================== */

function fhValidateField(input, condition, message) {
  const field = input.closest(".field");
  const errEl = field.querySelector(".field-error");
  if (!condition) {
    field.classList.add("error");
    if (errEl) errEl.textContent = message;
    return false;
  }
  field.classList.remove("error");
  return true;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------- Login ------------------------------------- */
function initLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  // redirect if already logged in
  if (DB.getSession()) { window.location.href = "dashboard.html"; return; }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = form.querySelector("#loginEmail");
    const password = form.querySelector("#loginPassword");
    let valid = true;
    valid = fhValidateField(email, EMAIL_RE.test(email.value.trim()), "Enter a valid email address.") && valid;
    valid = fhValidateField(password, password.value.length >= 4, "Password must be at least 4 characters.") && valid;
    if (!valid) return;

    const user = DB.findUserByEmail(email.value.trim());
    if (!user || user.password !== password.value) {
      showToast("Invalid email or password.", "error");
      return;
    }
    DB.setSession({ id: user.id, name: user.name, email: user.email });
    showToast(`Welcome back, ${user.name.split(" ")[0]}!`, "success");
    setTimeout(() => { window.location.href = "dashboard.html"; }, 700);
  });
}

/* ------------------------------- Register ----------------------------------- */
function initRegisterForm() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  if (DB.getSession()) { window.location.href = "dashboard.html"; return; }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.querySelector("#regName");
    const email = form.querySelector("#regEmail");
    const phone = form.querySelector("#regPhone");
    const password = form.querySelector("#regPassword");
    const confirm = form.querySelector("#regConfirm");

    let valid = true;
    valid = fhValidateField(name, name.value.trim().length >= 2, "Please enter your full name.") && valid;
    valid = fhValidateField(email, EMAIL_RE.test(email.value.trim()), "Enter a valid email address.") && valid;
    valid = fhValidateField(phone, phone.value.trim().length >= 7, "Enter a valid phone number.") && valid;
    valid = fhValidateField(password, password.value.length >= 6, "Password must be at least 6 characters.") && valid;
    valid = fhValidateField(confirm, confirm.value === password.value && confirm.value.length > 0, "Passwords do not match.") && valid;
    if (!valid) return;

    if (DB.findUserByEmail(email.value.trim())) {
      showToast("An account with this email already exists.", "error");
      fhValidateField(email, false, "This email is already registered.");
      return;
    }

    const user = DB.registerUser({
      name: name.value.trim(),
      email: email.value.trim(),
      phone: phone.value.trim(),
      password: password.value
    });
    DB.setSession({ id: user.id, name: user.name, email: user.email });
    showToast("Account created successfully!", "success");
    setTimeout(() => { window.location.href = "dashboard.html"; }, 700);
  });
}

/* -------------------------------- Logout ------------------------------------- */
function fhLogout() {
  DB.clearSession();
  showToast("You have been logged out.", "default", "👋");
  setTimeout(() => { window.location.href = "index.html"; }, 500);
}

/* -------------------------------- Guard --------------------------------------- */
function requireAuth() {
  if (!DB.getSession()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

document.addEventListener("DOMContentLoaded", () => {
  initLoginForm();
  initRegisterForm();
});
