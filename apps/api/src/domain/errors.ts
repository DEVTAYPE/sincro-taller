// No dice cuál de los dos datos falló: revelaría qué correos existen.
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Correo o contraseña incorrectos");
  }
}
