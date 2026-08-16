import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { ApiError, asyncHandler } from "../utils/ApiError.js";

export const TOKEN_COOKIE = "fh_access_token";

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, { expiresIn: "8h" });
}

export function setAuthCookie(response, token) {
  response.cookie(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000,
    path: "/"
  });
}

export const requireAuth = asyncHandler(async (request, _response, next) => {
  const header = request.get("authorization");
  const token = request.cookies[TOKEN_COOKIE] || (header?.startsWith("Bearer ") ? header.slice(7) : null);
  if (!token) throw new ApiError(401, "Authentication is required.");

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      select: { id: true, firstName: true, lastName: true, email: true, role: true, phone: true }
    });
    if (!user) throw new ApiError(401, "Your session is no longer valid.");
    request.user = user;
    return next();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "Your session is invalid or has expired.");
  }
});

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return next(new ApiError(403, "You are not permitted to perform this action."));
    }
    return next();
  };
}
