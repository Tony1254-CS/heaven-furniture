import { prisma } from "../config/prisma.js";

export const productInclude = {
  category: true,
  images: { orderBy: { position: "asc" } },
  reviews: { select: { rating: true } }
};

export const productRepository = {
  findMany(args) { return prisma.product.findMany(args); },
  findById(id) { return prisma.product.findUnique({ where: { id }, include: productInclude }); },
  create(data) { return prisma.product.create({ data, include: productInclude }); },
  update(id, data) { return prisma.product.update({ where: { id }, data, include: productInclude }); },
  remove(id) { return prisma.product.delete({ where: { id } }); },
  count(where) { return prisma.product.count({ where }); },
  slugExists(slug, excludedId) {
    return prisma.product.findFirst({ where: { slug, ...(excludedId ? { id: { not: excludedId } } : {}) }, select: { id: true } });
  }
};
