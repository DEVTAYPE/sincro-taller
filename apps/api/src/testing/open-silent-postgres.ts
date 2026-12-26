import { createServer, type AddressInfo, type Socket } from "node:net";

// Lo mínimo del protocolo para que el cliente dé la conexión por abierta:
// AuthenticationOk ("R") y ReadyForQuery ("Z").
const CONNECTION_ACCEPTED = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);

export interface SilentPostgres {
  url: string;
  close: () => void;
}

// Imita a un PostgreSQL bloqueado: el puerto acepta conexiones, pero no llega respuesta.
// Con completesConnection, calla recién cuando recibe la primera consulta.
export async function openSilentPostgres({ completesConnection }: { completesConnection: boolean }): Promise<SilentPostgres> {
  const openSockets = new Set<Socket>();
  const server = createServer((socket) => {
    openSockets.add(socket);
    // El cliente corta al vencer su límite: ese error es el esperado.
    socket.on("error", () => {});
    socket.once("data", () => {
      if (completesConnection) socket.write(CONNECTION_ACCEPTED);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `postgresql://nadie@127.0.0.1:${port}/ninguna`,
    close: () => {
      for (const socket of openSockets) socket.destroy();
      server.close();
    },
  };
}
