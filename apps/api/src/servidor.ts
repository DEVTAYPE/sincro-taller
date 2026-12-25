import { crearApp } from "./app.ts";
import { crearConexion } from "./conexion.ts";
import { leerConfiguracion } from "./configuracion.ts";
import { crearAlmacenSesiones } from "./sesion.ts";

const { databaseUrl, cookie, puerto } = leerConfiguracion(process.env);
const conexion = crearConexion(databaseUrl);
const almacenSesiones = crearAlmacenSesiones(conexion.pool);

const servidor = crearApp({ prisma: conexion.prisma, almacenSesiones, cookie }).listen(puerto, (error) => {
  // Express 5 entrega aquí los fallos de arranque, como un puerto ocupado.
  if (error) throw error;
  console.log(`API escuchando en http://localhost:${puerto}`);
});

// Al detenerla, termina las peticiones en curso antes de soltar la base de datos.
for (const senal of ["SIGINT", "SIGTERM"] as const) {
  process.once(senal, () => {
    servidor.close(() => {
      almacenSesiones.close();
      void conexion.cerrar();
    });
  });
}
