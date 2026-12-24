import { respuestaSaludSchema, type RespuestaSalud } from "@sincro/schemas";

export async function consultarSalud(): Promise<RespuestaSalud> {
  const respuesta = await fetch("/api/salud");
  // fetch solo falla por problemas de red: un 500 hay que convertirlo en error.
  if (!respuesta.ok) {
    throw new Error(`La API respondió con código ${respuesta.status}`);
  }
  return respuestaSaludSchema.parse(await respuesta.json());
}
