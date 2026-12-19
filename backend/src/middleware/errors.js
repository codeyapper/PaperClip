// Throw HttpError(status, message) anywhere in a route; the handler below turns it into JSON.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (_req, res) => res.status(404).json({ error: "Not found." });

export function errorHandler(err, _req, res, _next) {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body." });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err); // unexpected bug: log it, but never leak details to the client
  res.status(500).json({ error: "Something went wrong on the server." });
}
