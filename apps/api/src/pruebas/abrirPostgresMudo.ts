import { createServer, type AddressInfo, type Socket } from "node:net";

// Lo mínimo del protocolo para que el cliente dé la conexión por abierta:
// AuthenticationOk ("R") y ReadyForQuery ("Z").
const CONEXION_ACEPTADA = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);

export interface PostgresMudo {
  url: string;
  cerrar: () => void;
}

// Imita a un PostgreSQL bloqueado: el puerto acepta conexiones, pero no llega respuesta.
// Con completaConexion, calla recién cuando recibe la primera consulta.
export async function abrirPostgresMudo({ completaConexion }: { completaConexion: boolean }): Promise<PostgresMudo> {
  const abiertas = new Set<Socket>();
  const servidor = createServer((conexion) => {
    abiertas.add(conexion);
    // El cliente corta al vencer su límite: ese error es el esperado.
    conexion.on("error", () => {});
    conexion.once("data", () => {
      if (completaConexion) conexion.write(CONEXION_ACEPTADA);
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  const { port } = servidor.address() as AddressInfo;

  return {
    url: `postgresql://nadie@127.0.0.1:${port}/ninguna`,
    cerrar: () => {
      for (const conexion of abiertas) conexion.destroy();
      servidor.close();
    },
  };
}
