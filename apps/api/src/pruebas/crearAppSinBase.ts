import type { Express } from "express";
import session from "express-session";
import { crearApp } from "../app.ts";
import { crearConexion } from "../conexion.ts";

// La conexión es perezosa: solo falla si la ruta llega a consultar la base. Así estas
// pruebas también demuestran que la respuesta no depende de ella.
export function crearAppSinBase(): Express {
  return crearApp({
    prisma: crearConexion("postgresql://nadie@localhost:1/ninguna").prisma,
    almacenSesiones: new session.MemoryStore(),
    cookie: { secreto: "solo-para-pruebas", segura: false },
  });
}
