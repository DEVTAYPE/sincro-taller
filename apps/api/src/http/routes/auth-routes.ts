import { promisify } from "node:util";
import { loginSchema, type UsuarioSesion } from "@sincro/schemas";
import { compare } from "bcryptjs";
import { Router, type Response } from "express";
import type { PrismaClient } from "../../infrastructure/database/generated/client.ts";
import { ErrorHttp } from "../middlewares/error-handler.ts";
import { atributosCookie, NOMBRE_COOKIE, obtenerUsuarioId, requiereAuth, type ConfiguracionCookie } from "../middlewares/session.ts";
import { validar } from "../middlewares/validate.ts";

// Hash de un valor aleatorio descartado, con el mismo costo (10) que los reales. Si el
// correo no existe se compara con él: así el tiempo de respuesta no revela cuáles existen.
const HASH_SIN_USUARIO = "$2b$10$alF3AoRB/wLgBHApvK5dg..5IrEgmUukrlOLG9RvV3k9L6..ENFrO";

// Copia campo por campo: el hash de la contraseña no puede llegar a la respuesta.
function aUsuarioSesion({ id, email, nombreTaller }: UsuarioSesion): UsuarioSesion {
  return { id, email, nombreTaller };
}

export function crearRutasAuth(prisma: PrismaClient, cookie: ConfiguracionCookie): Router {
  const rutas = Router();

  rutas.post("/login", validar(loginSchema), async (req, res: Response<UsuarioSesion>) => {
    const { email, password } = req.body;
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    const coincide = await compare(password, usuario?.passwordHash ?? HASH_SIN_USUARIO);
    if (!usuario || !coincide) throw new ErrorHttp(401, "Correo o contraseña incorrectos");

    // Un identificador nuevo impide aprovechar una cookie fijada antes del login.
    await promisify(req.session.regenerate.bind(req.session))();
    req.session.usuarioId = usuario.id;
    // Se espera al guardado: la petición siguiente podría llegar antes que la fila.
    await promisify(req.session.save.bind(req.session))();

    res.json(aUsuarioSesion(usuario));
  });

  rutas.post("/logout", async (req, res) => {
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie(NOMBRE_COOKIE, atributosCookie(cookie)).status(204).end();
  });

  // Consulta la base en vez de guardar los datos en la sesión: refleja los cambios del
  // taller y detecta si fue eliminado.
  rutas.get("/me", requiereAuth, async (req, res: Response<UsuarioSesion>) => {
    const usuario = await prisma.usuario.findUnique({ where: { id: obtenerUsuarioId(req) } });
    if (!usuario) throw new ErrorHttp(401, "Debes iniciar sesión");
    res.json(aUsuarioSesion(usuario));
  });

  return rutas;
}
