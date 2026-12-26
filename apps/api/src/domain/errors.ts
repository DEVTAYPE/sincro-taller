// No dice cuál de los dos datos falló: revelaría qué correos existen.
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Correo o contraseña incorrectos");
  }
}

// Es el mismo si el pedido es de otro taller: distinguirlo revelaría que existe.
export class OrderNotFoundError extends Error {
  constructor() {
    super("No encontramos el pedido");
  }
}

export class InvalidTrackingLinkError extends Error {
  constructor() {
    super("Este enlace no es válido");
  }
}

export class StatusChangeNotAllowedError extends Error {
  constructor() {
    super("El pedido no puede pasar a ese estado");
  }
}
