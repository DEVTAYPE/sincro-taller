import { errorResponseSchema, type ErrorResponse, type Schema } from "@sincro/schemas";

const UNEXPECTED = "Ocurrió un error inesperado. Inténtalo de nuevo";
const NO_CONNECTION = "No pudimos conectar con el servicio. Inténtalo de nuevo más tarde";

interface ApiErrorOptions extends ErrorOptions {
  body?: ErrorResponse;
}

// Su mensaje siempre está en español y sin detalles técnicos: la interfaz puede mostrarlo tal
// cual. Sin conexión no hay respuesta, y "status" es 0.
export class ApiError extends Error {
  readonly status: number;
  // El error tal como lo envió la API. Falta si no llegó una respuesta suya que se pueda leer: se
  // cortó la conexión o contestó un proxy. En ese caso no se sabe si la API hizo lo pedido.
  readonly body: ErrorResponse | undefined;

  constructor(status: number, message: string, { body, ...options }: ApiErrorOptions = {}) {
    super(message, options);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function readJson(response: Response, signal: RequestInit["signal"]): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    // No es JSON: undefined no cumple ningún esquema, y quien llama lo trata como error.
    return undefined;
  }
}

// Para respuestas sin cuerpo, como un 204. Las demás usan request.
export async function send(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (error) {
    // Cancelar una petición no es un fallo que el usuario deba ver.
    if (init?.signal?.aborted) throw error;
    throw new ApiError(0, NO_CONNECTION, { cause: error });
  }

  // fetch solo falla por problemas de red: un 500 hay que convertirlo en error.
  if (!response.ok) {
    const { data: body } = errorResponseSchema.safeParse(await readJson(response, init?.signal));
    throw new ApiError(response.status, body?.message ?? UNEXPECTED, { body });
  }
  return response;
}

export async function request<T>(schema: Schema<T>, path: string, init?: RequestInit): Promise<T> {
  const response = await send(path, init);
  const body = schema.safeParse(await readJson(response, init?.signal));
  if (!body.success) throw new ApiError(response.status, UNEXPECTED, { cause: body.error });
  return body.data;
}
