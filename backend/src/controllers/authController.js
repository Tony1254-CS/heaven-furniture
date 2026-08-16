import { clearAuthCookie, setAuthCookie } from "../middleware/cookieHelpers.js";
import { signAccessToken } from "../middleware/auth.js";
import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/ApiError.js";

function authenticated(response, user) { setAuthCookie(response, signAccessToken({ id: user.id, email: user.email, role: user.role.toUpperCase() })); return response.status(200).json({ user }); }
export const register = asyncHandler(async (request, response) => authenticated(response, await authService.register(request.body)));
export const login = asyncHandler(async (request, response) => authenticated(response, await authService.login(request.body)));
export const me = asyncHandler(async (request, response) => response.json({ user: { id: request.user.id, name: `${request.user.firstName} ${request.user.lastName}`.trim(), firstName: request.user.firstName, lastName: request.user.lastName, email: request.user.email, phone: request.user.phone, role: request.user.role.toLowerCase() } }));
export const updateMe = asyncHandler(async (request, response) => response.json({ user: await authService.updateProfile(request.user.id, request.body) }));
export function logout(_request, response) { clearAuthCookie(response); return response.status(204).end(); }
