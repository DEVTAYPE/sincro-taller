import { promisify } from "node:util";
import { loginSchema, type SessionUser } from "@sincro/schemas";
import { compare } from "bcryptjs";
import { Router, type Response } from "express";
import type { PrismaClient, Usuario } from "../../infrastructure/database/generated/client.ts";
import { HttpError } from "../middlewares/error-handler.ts";
import { cookieAttributes, COOKIE_NAME, getUserId, requireAuth, type CookieConfig } from "../middlewares/session.ts";
import { validate } from "../middlewares/validate.ts";

// Hash de un valor aleatorio descartado, con el mismo costo (10) que los reales. Si el
// correo no existe se compara con él: así el tiempo de respuesta no revela cuáles existen.
const UNKNOWN_USER_HASH = "$2b$10$alF3AoRB/wLgBHApvK5dg..5IrEgmUukrlOLG9RvV3k9L6..ENFrO";

// Copia campo por campo: el hash de la contraseña no puede llegar a la respuesta.
function toSessionUser({ id, email, nombreTaller: workshopName }: Usuario): SessionUser {
  return { id, email, workshopName };
}

export function createAuthRouter(prisma: PrismaClient, cookie: CookieConfig): Router {
  const router = Router();

  router.post("/login", validate(loginSchema), async (req, res: Response<SessionUser>) => {
    const { email, password } = req.body;
    const user = await prisma.usuario.findUnique({ where: { email } });
    const passwordMatches = await compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!user || !passwordMatches) throw new HttpError(401, "Correo o contraseña incorrectos");

    // Un identificador nuevo impide aprovechar una cookie fijada antes del login.
    await promisify(req.session.regenerate.bind(req.session))();
    req.session.userId = user.id;
    // Se espera al guardado: la petición siguiente podría llegar antes que la fila.
    await promisify(req.session.save.bind(req.session))();

    res.json(toSessionUser(user));
  });

  router.post("/logout", async (req, res) => {
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie(COOKIE_NAME, cookieAttributes(cookie)).status(204).end();
  });

  // Consulta la base en vez de guardar los datos en la sesión: refleja los cambios del
  // taller y detecta si fue eliminado.
  router.get("/me", requireAuth, async (req, res: Response<SessionUser>) => {
    const user = await prisma.usuario.findUnique({ where: { id: getUserId(req) } });
    if (!user) throw new HttpError(401, "Debes iniciar sesión");
    res.json(toSessionUser(user));
  });

  return router;
}
