export function titleCase(value) {
  return String(value).toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function slugify(value) {
  return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 190);
}

export function asNumber(value) {
  return Number(value ?? 0);
}

export function publicUser(user) {
  return {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`.trim(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role.toLowerCase(),
    createdAt: user.createdAt
  };
}
