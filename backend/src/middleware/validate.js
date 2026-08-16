import { ApiError } from "../utils/ApiError.js";

export function validate(schema, target = "body") {
  return (request, _response, next) => {
    const parsed = schema.safeParse(request[target]);
    if (!parsed.success) {
      return next(new ApiError(422, "Validation failed.", parsed.error.flatten()));
    }
    request[target] = parsed.data;
    return next();
  };
}
