export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}
export const badRequest = (m: string) => new ApiError(400, m, "BAD_REQUEST");
export const unauthorized = (m = "Please sign in again.") => new ApiError(401, m, "UNAUTHORIZED");
export const forbidden = (m = "You don't have access to this.") => new ApiError(403, m, "FORBIDDEN");
export const notFound = (m = "Not found.") => new ApiError(404, m, "NOT_FOUND");
export const conflict = (m: string) => new ApiError(409, m, "CONFLICT");
