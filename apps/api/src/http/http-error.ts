// Error previsto: su mensaje se muestra a quien usa la aplicación.
export class HttpError extends Error {
  readonly statusCode: number;
  readonly errors: Record<string, string>;

  constructor(statusCode: number, message: string, errors: Record<string, string> = {}) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
