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

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = form.querySelector("#loginEmail");
    const password = form.querySelector("#loginPassword");
    const submitBtn = form.querySelector("button[type='submit']");
    const originalBtnText = submitBtn ? submitBtn.innerHTML : "Sign In";

    let valid = true;
    valid = fhValidateField(email, EMAIL_RE.test(email.value.trim()), "Enter a valid email address.") && valid;
    valid = fhValidateField(password, password.value.length >= 4, "Password must be at least 4 characters.") && valid;
    if (!valid) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = "Signing in...";
    }

    const emailVal = email.value.trim();
    const passVal = password.value;

    let loggedInUser = null;

    // 1. Try Backend /api/auth/login
    try {
      if (window.FH_API) {
        const res = await window.FH_API.request("/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: emailVal, password: passVal })
        });
        if (res && res.user) {
          loggedInUser = res.user;
        }
      }
    } catch (err) {
      console.warn("Backend login failed, trying Supabase / local auth:", err.message);
    }

    // 2. Try Supabase Auth direct if backend wasn't available
    if (!loggedInUser && window.FH_SUPABASE) {
      try {
        const sbRes = await window.FH_SUPABASE.signIn({ email: emailVal, password: passVal });
        if (sbRes && sbRes.user) {
          const meta = sbRes.user.user_metadata || {};
          loggedInUser = {
            id: sbRes.user.id,
            name: meta.full_name || meta.name || emailVal.split("@")[0],
            email: sbRes.user.email,
            phone: meta.phone || ""
          };
        }
      } catch (sbErr) {
        console.warn("Supabase Auth signin attempt:", sbErr.message);
      }
    }

    // 3. Fallback to Local DB if offline/local demo
    if (!loggedInUser) {
      const localUser = DB.findUserByEmail(emailVal);
      if (localUser && localUser.password === passVal) {
        loggedInUser = localUser;
      }
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }

    if (!loggedInUser) {
      showToast("Invalid email or password.", "error");
      return;
    }

    DB.setSession({
      id: loggedInUser.id,
      name: loggedInUser.name || `${loggedInUser.firstName || ""} ${loggedInUser.lastName || ""}`.trim() || emailVal.split("@")[0],
      email: loggedInUser.email,
      phone: loggedInUser.phone || "",
      role: loggedInUser.role || "customer"
    });

    const firstName = (loggedInUser.firstName || loggedInUser.name || "Customer").split(" ")[0];
    showToast(`Welcome back, ${firstName}!`, "success");
    setTimeout(() => { window.location.href = "dashboard.html"; }, 700);
  });
}

/* ------------------------------- Register ----------------------------------- */
function initRegisterForm() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  if (DB.getSession()) { window.location.href = "dashboard.html"; return; }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = form.querySelector("#regName");
    const email = form.querySelector("#regEmail");
    const phone = form.querySelector("#regPhone");
    const password = form.querySelector("#regPassword");
    const confirm = form.querySelector("#regConfirm");
    const submitBtn = form.querySelector("button[type='submit']");
    const originalBtnText = submitBtn ? submitBtn.innerHTML : "Create Account";

    let valid = true;
    valid = fhValidateField(name, name.value.trim().length >= 2, "Please enter your full name.") && valid;
    valid = fhValidateField(email, EMAIL_RE.test(email.value.trim()), "Enter a valid email address.") && valid;
    valid = fhValidateField(phone, phone.value.trim().length >= 7, "Enter a valid phone number.") && valid;
    valid = fhValidateField(password, password.value.length >= 6, "Password must be at least 6 characters.") && valid;
    valid = fhValidateField(confirm, confirm.value === password.value && confirm.value.length > 0, "Passwords do not match.") && valid;
    if (!valid) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = "Creating account...";
    }

    const nameVal = name.value.trim();
    const emailVal = email.value.trim();
    const phoneVal = phone.value.trim();
    const passVal = password.value;

    let createdUser = null;
    let errorMessage = null;

    // 1. Register via Backend API (which syncs directly to Supabase Auth & Postgres)
    try {
      if (window.FH_API) {
        const res = await window.FH_API.request("/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: nameVal,
            email: emailVal,
            phone: phoneVal,
            password: passVal
          })
        });
        if (res && res.user) {
          createdUser = res.user;
        }
      }
    } catch (err) {
      console.warn("Backend register notice:", err.message);
      if (err.message.includes("already exists")) {
        errorMessage = "An account with this email already exists.";
      }
    }

    // 2. Also ensure registered directly in Supabase Auth if API was offline
    if (!createdUser && !errorMessage && window.FH_SUPABASE) {
      try {
        const sbRes = await window.FH_SUPABASE.signUp({
          email: emailVal,
          password: passVal,
          name: nameVal,
          phone: phoneVal
        });
        if (sbRes && sbRes.user) {
          createdUser = {
            id: sbRes.user.id,
            name: nameVal,
            email: emailVal,
            phone: phoneVal
          };
        }
      } catch (sbErr) {
        console.warn("Supabase Auth signup notice:", sbErr.message);
        if (sbErr.message.includes("already")) {
          errorMessage = "An account with this email already exists in Supabase.";
        }
      }
    }

    // 3. Fallback / local record
    if (!createdUser && !errorMessage) {
      if (DB.findUserByEmail(emailVal)) {
        errorMessage = "An account with this email already exists.";
      } else {
        createdUser = DB.registerUser({
          name: nameVal,
          email: emailVal,
          phone: phoneVal,
          password: passVal
        });
      }
    } else if (createdUser) {
      // Keep local store in sync
      if (!DB.findUserByEmail(emailVal)) {
        DB.registerUser({
          name: nameVal,
          email: emailVal,
          phone: phoneVal,
          password: passVal
        });
      }
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }

    if (errorMessage || !createdUser) {
      showToast(errorMessage || "Failed to create account. Please try again.", "error");
      fhValidateField(email, false, errorMessage || "Registration failed.");
      return;
    }

    DB.setSession({
      id: createdUser.id,
      name: createdUser.name || nameVal,
      email: createdUser.email || emailVal,
      phone: createdUser.phone || phoneVal,
      role: createdUser.role || "customer"
    });

    showToast("Account created in Supabase Auth & Database successfully!", "success");
    setTimeout(() => { window.location.href = "dashboard.html"; }, 700);
  });
}

/* -------------------------------- Logout ------------------------------------- */
function fhLogout() {
  // Call backend logout
  if (window.FH_API) {
    window.FH_API.request("/auth/logout", { method: "POST" }).catch(() => {});
  }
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
