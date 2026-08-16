import { prisma } from "../config/prisma.js";

export const userRepository = {
  findByEmail(email) { return prisma.user.findUnique({ where: { email } }); },
  findById(id) { return prisma.user.findUnique({ where: { id } }); },
  create(data) { return prisma.user.create({ data }); },
  update(id, data) { return prisma.user.update({ where: { id }, data }); },
  listCustomers() {
    return prisma.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { orders: true } } }
    });
  }
};
