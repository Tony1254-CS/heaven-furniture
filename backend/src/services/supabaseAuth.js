import { env } from "../config/env.js";

const SUPABASE_URL = env.SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON_KEY = env.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

/**
 * Creates or syncs a user in Supabase Authentication (auth.users)
 */
export async function createSupabaseAuthUser({ email, password, firstName, lastName, phone, role = "CUSTOMER" }) {
  try {
    const fullName = `${firstName || ""} ${lastName || ""}`.trim();
    const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          first_name: firstName,
          last_name: lastName,
          full_name: fullName,
          name: fullName,
          phone: phone || null,
          role
        }
      })
    });

    const data = await res.json();
    if (!res.ok) {
      // If user already exists in auth.users, try updating user
      if (data.msg?.includes("already been registered") || data.message?.includes("already exists")) {
        console.log(`User ${email} already exists in Supabase Auth.`);
        return { success: true, existing: true };
      }
      console.warn("Supabase Auth admin create warning:", data);
      return { success: false, error: data };
    }

    console.log(`✅ User ${email} created in Supabase Authentication (${data.id})`);
    return { success: true, user: data };
  } catch (error) {
    console.warn("Failed to create user in Supabase Auth:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Authenticates user credentials directly against Supabase Auth (GoTrue)
 */
export async function authenticateSupabaseUser(email, password) {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: ANON_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data };
    }

    return { success: true, session: data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
