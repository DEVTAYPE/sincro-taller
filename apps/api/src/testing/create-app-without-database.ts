import type { Express } from "express";
import session from "express-session";
import { crearApp } from "../app.ts";
import { crearConexion } from "../infrastructure/database/connection.ts";

// En el puerto 1 no hay ningún servidor: la conexión se rechaza al instante.
const URL_APAGADA = "postgresql://nadie@localhost:1/ninguna";
// Más corto que el real, para no esperar segundos en cada prueba.
const LIMITE_MS = 300;

// La conexión es perezosa: solo falla si la ruta llega a consultar la base. Así estas
// pruebas también demuestran que la respuesta no depende de ella.
export function crearAppSinBase(url = URL_APAGADA): Express {
  return crearApp({
    prisma: crearConexion(url, LIMITE_MS).prisma,
    almacenSesiones: new session.MemoryStore(),
    cookie: { secreto: "solo-para-pruebas", segura: false },
  });
}
