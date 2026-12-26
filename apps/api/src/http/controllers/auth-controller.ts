import { promisify } from "node:util";
import type { LoginInput, SessionUser } from "@sincro/schemas";
import type { Request, Response } from "express";
import type { AuthService } from "../../application/auth-service.ts";
import { HttpError } from "../http-error.ts";
import { getUserId } from "../middlewares/require-auth.ts";
import { cookieAttributes, COOKIE_NAME, type CookieConfig } from "../middlewares/session.ts";

interface Dependencies {
  authService: AuthService;
  cookie: CookieConfig;
}

export type AuthController = ReturnType<typeof createAuthController>;

export function createAuthController({ authService, cookie }: Dependencies) {
  return {
    login: async (req: Request<Request["params"], SessionUser, LoginInput>, res: Response<SessionUser>): Promise<void> => {
      const user = await authService.login(req.body);

      // Un identificador nuevo impide aprovechar una cookie fijada antes del login.
      await promisify(req.session.regenerate.bind(req.session))();
      req.session.userId = user.id;
      // Se espera al guardado: la petición siguiente podría llegar antes que la fila.
      await promisify(req.session.save.bind(req.session))();

      res.json(user);
    },

    logout: async (req: Request, res: Response): Promise<void> => {
      await promisify(req.session.destroy.bind(req.session))();
      res.clearCookie(COOKIE_NAME, cookieAttributes(cookie)).status(204).end();
    },

    // Consulta la base en vez de guardar los datos en la sesión: refleja los cambios del
    // taller y detecta si fue eliminado.
    me: async (req: Request, res: Response<SessionUser>): Promise<void> => {
      const user = await authService.getSessionUser(getUserId(req));
      if (!user) throw new HttpError(401, "Debes iniciar sesión");
      res.json(user);
    },
  };
}
