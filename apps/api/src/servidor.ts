import { crearApp } from "./app.ts";

const puerto = Number(process.env.PORT ?? 3000);

crearApp().listen(puerto, (error) => {
  // Express 5 entrega aquí los fallos de arranque, como un puerto ocupado.
  if (error) throw error;
  console.log(`API escuchando en http://localhost:${puerto}`);
});
