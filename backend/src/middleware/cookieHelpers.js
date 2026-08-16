import { env } from "../config/env.js";
import { TOKEN_COOKIE } from "./auth.js";
export function setAuthCookie(response, token) { response.cookie(TOKEN_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000, path: "/" }); }
export function clearAuthCookie(response) { response.clearCookie(TOKEN_COOKIE, { httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production", path: "/" }); }
