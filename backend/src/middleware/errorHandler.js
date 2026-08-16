import { Prisma } from "@prisma/client";
import { ApiError } from "../utils/ApiError.js";

export function notFound(request, _response, next) {
  next(new ApiError(404, `Route ${request.method} ${request.originalUrl} was not found.`));
}

export function errorHandler(error, _request, response, _next) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return response.status(409).json({ error: "A record with that value already exists." });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return response.status(404).json({ error: "The requested record was not found." });
  }

  const status = error instanceof ApiError ? error.status : 500;
  const payload = { error: error.message || "Unexpected server error." };
  if (error instanceof ApiError && error.details) payload.details = error.details;
  if (status >= 500) console.error(error);
  return response.status(status).json(payload);
}
