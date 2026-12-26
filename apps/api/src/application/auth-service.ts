import type { LoginInput, SessionUser } from "@sincro/schemas";
import { compare } from "bcryptjs";
import { InvalidCredentialsError } from "../domain/errors.ts";
import type { User } from "../domain/user.ts";
import type { UserRepository } from "./ports/user-repository.ts";

export interface AuthService {
  login: (input: LoginInput) => Promise<SessionUser>;
  getSessionUser: (id: string) => Promise<SessionUser | null>;
}

// Hash de un valor aleatorio descartado, con el mismo costo (10) que los reales. Si el
// correo no existe se compara con él: así el tiempo de respuesta no revela cuáles existen.
const UNKNOWN_USER_HASH = "$2b$10$alF3AoRB/wLgBHApvK5dg..5IrEgmUukrlOLG9RvV3k9L6..ENFrO";

// Copia campo por campo: el hash de la contraseña no sale del servicio.
function toSessionUser({ id, email, workshopName }: User): SessionUser {
  return { id, email, workshopName };
}

export function createAuthService({ users }: { users: UserRepository }): AuthService {
  return {
    login: async ({ email, password }) => {
      const user = await users.findByEmail(email);
      const passwordMatches = await compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
      if (!user || !passwordMatches) throw new InvalidCredentialsError();
      return toSessionUser(user);
    },
    getSessionUser: async (id) => {
      const user = await users.findById(id);
      return user && toSessionUser(user);
    },
  };
}
