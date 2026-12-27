import type { Measurements } from "@sincro/schemas";

// Record y no un objeto suelto: si se agrega una medida y falta su texto, no compila.
export const MEASUREMENT_LABELS: Record<keyof Measurements, string> = {
  bust: "Busto",
  waist: "Cintura",
  hips: "Cadera",
  length: "Largo",
  neck: "Cuello",
  chest: "Pecho",
  shoulder: "Hombro",
  sleeve: "Manga",
  rise: "Tiro",
};
