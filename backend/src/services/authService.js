import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { userRepository } from "../repositories/userRepository.js";
import { createSupabaseAuthUser } from "./supabaseAuth.js";
import { ApiError } from "../utils/ApiError.js";
import { publicUser } from "../utils/formatters.js";

function splitName(input) {
  const parts = input.trim().split(/\s+/);
  return { firstName: parts.shift(), lastName: parts.join(" ") || "Customer" };
}

export async function register(input) {
  const existing = await userRepository.findByEmail(input.email);
  if (existing) throw new ApiError(409, "An account with this email already exists.");
  const names = input.name ? splitName(input.name) : { firstName: input.firstName, lastName: input.lastName };
  const user = await userRepository.create({ ...names, email: input.email, phone: input.phone || null, passwordHash: await bcrypt.hash(input.password, 12) });
  await prisma.cart.create({ data: { userId: user.id } });

  // Sync to Supabase Authentication (auth.users)
  await createSupabaseAuthUser({
    email: input.email,
    password: input.password,
    firstName: names.firstName,
    lastName: names.lastName,
    phone: input.phone,
    role: user.role
  });

  return publicUser(user);
}

export async function login(input) {
  const user = await userRepository.findByEmail(input.email);
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password.");
  }
  return publicUser(user);
}

export async function updateProfile(userId, input) {
  const names = input.name ? splitName(input.name) : { firstName: input.firstName, lastName: input.lastName };
  const data = { ...(names.firstName ? { firstName: names.firstName } : {}), ...(names.lastName ? { lastName: names.lastName } : {}), ...(input.phone !== undefined ? { phone: input.phone || null } : {}) };
  return publicUser(await userRepository.update(userId, data));
}
