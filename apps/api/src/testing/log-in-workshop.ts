import { hash } from "bcryptjs";
import request from "supertest";
import type { AppWithDatabase } from "./create-app-with-database.ts";

const PASSWORD = "clave-de-prueba";

export interface LoggedInWorkshop {
  userId: string;
  agent: ReturnType<typeof request.agent>;
}

// Crea un taller e inicia su sesión. El agente conserva la cookie entre peticiones.
export async function logInWorkshop({ app, prisma }: Pick<AppWithDatabase, "app" | "prisma">, name: string): Promise<LoggedInWorkshop> {
  const email = `${name}@taller.test`;
  const { id: userId } = await prisma.user.create({
    // Costo mínimo de bcrypt: aquí solo importa que la contraseña coincida.
    data: { email, passwordHash: await hash(PASSWORD, 4), workshopName: `Taller ${name}` },
  });

  const agent = request.agent(app);
  // Sin esta comprobación, un login roto se vería como un 401 en cada prueba de pedidos.
  await agent.post("/api/auth/login").send({ email, password: PASSWORD }).expect(200);
  return { userId, agent };
}
