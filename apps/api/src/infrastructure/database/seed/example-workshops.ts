import type { EstadoPedido } from "../generated/enums.ts";

export interface ExampleOrder {
  customerName: string;
  customerPhone: string;
  garment: string;
  measurements: Record<string, number>; // En centímetros.
  status: EstadoPedido;
  totalCents: number;
  depositCents: number;
  dueInDays: number; // Respecto al día de la carga; negativo si ya pasó.
  notes?: string;
}

export interface ExampleWorkshop {
  id: string;
  email: string;
  password: string;
  nombreTaller: string;
  orders: ExampleOrder[];
}

// Son credenciales de demostración, documentadas en .env.example.
export const exampleWorkshops: ExampleWorkshop[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    email: "rosa@taller.test",
    password: "costura-rosa-2026",
    nombreTaller: "Taller Rosa",
    orders: [
      { customerName: "Salud Paredes", customerPhone: "900000001", garment: "Vestido de fiesta", measurements: { busto: 92, cintura: 74, cadera: 100, largo: 110 }, status: "PENDIENTE", totalCents: 35000, depositCents: 10000, dueInDays: 21, notes: "Tela azul noche. Confirmar el escote en la prueba." },
      { customerName: "Marta Quispe", customerPhone: "900000002", garment: "Falda recta", measurements: { cintura: 70, cadera: 96, largo: 60 }, status: "PENDIENTE", totalCents: 9000, depositCents: 0, dueInDays: 14 },
      { customerName: "Salvador Ríos", customerPhone: "900000003", garment: "Camisa de vestir", measurements: { cuello: 40, pecho: 102, hombro: 46, manga: 64, largo: 76 }, status: "PENDIENTE", totalCents: 12000, depositCents: 6000, dueInDays: 18 },
      { customerName: "Lucía Fernández", customerPhone: "900000004", garment: "Vestido de novia", measurements: { busto: 88, cintura: 68, cadera: 94, largo: 150 }, status: "EN_CORTE", totalCents: 180000, depositCents: 90000, dueInDays: 45, notes: "Traerá los zapatos a la primera prueba." },
      { customerName: "Carmen Salas", customerPhone: "900000005", garment: "Blusa de seda", measurements: { busto: 96, cintura: 80, hombro: 39, manga: 58 }, status: "EN_CORTE", totalCents: 11000, depositCents: 5000, dueInDays: 10 },
      { customerName: "Jorge Huamán", customerPhone: "900000006", garment: "Pantalón de vestir", measurements: { cintura: 88, cadera: 102, tiro: 27, largo: 104 }, status: "EN_CORTE", totalCents: 13000, depositCents: 4000, dueInDays: 9 },
      { customerName: "Elena Torres", customerPhone: "900000007", garment: "Abrigo de lana", measurements: { busto: 98, hombro: 41, manga: 60, largo: 105 }, status: "EN_PRUEBA", totalCents: 42000, depositCents: 20000, dueInDays: 6 },
      { customerName: "Pilar Mendoza", customerPhone: "900000008", garment: "Vestido de fiesta", measurements: { busto: 90, cintura: 72, cadera: 98, largo: 95 }, status: "EN_PRUEBA", totalCents: 28000, depositCents: 14000, dueInDays: 5, notes: "Ajustar 2 cm en la cintura." },
      { customerName: "Andrés Castillo", customerPhone: "900000009", garment: "Saco a medida", measurements: { pecho: 104, cintura: 92, hombro: 47, manga: 65, largo: 74 }, status: "EN_PRUEBA", totalCents: 52000, depositCents: 26000, dueInDays: 7 },
      { customerName: "Rocío Vargas", customerPhone: "900000010", garment: "Falda plisada", measurements: { cintura: 66, cadera: 92, largo: 55 }, status: "LISTO", totalCents: 10500, depositCents: 5000, dueInDays: 1 },
      { customerName: "Beatriz Luna", customerPhone: "900000011", garment: "Conjunto de lino", measurements: { busto: 94, cintura: 78, cadera: 101, largo: 98 }, status: "LISTO", totalCents: 24000, depositCents: 24000, dueInDays: 2 },
      { customerName: "Miguel Ángel Soto", customerPhone: "900000012", garment: "Chaleco", measurements: { pecho: 100, cintura: 90, largo: 62 }, status: "LISTO", totalCents: 15000, depositCents: 7500, dueInDays: 0 },
      { customerName: "Salomé Rojas", customerPhone: "900000013", garment: "Vestido de primera comunión", measurements: { busto: 68, cintura: 60, largo: 85 }, status: "ENTREGADO", totalCents: 26000, depositCents: 26000, dueInDays: -12 },
      { customerName: "Teresa Campos", customerPhone: "900000014", garment: "Blusa bordada", measurements: { busto: 102, cintura: 88, hombro: 40, manga: 56 }, status: "ENTREGADO", totalCents: 14000, depositCents: 14000, dueInDays: -7 },
      { customerName: "Raúl Espinoza", customerPhone: "900000015", garment: "Pantalón de vestir", measurements: { cintura: 94, cadera: 106, tiro: 28, largo: 102 }, status: "ENTREGADO", totalCents: 12500, depositCents: 12500, dueInDays: -3 },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    email: "manuel@taller.test",
    password: "costura-manuel-2026",
    nombreTaller: "Sastrería Manuel",
    orders: [
      { customerName: "Diego Navarro", customerPhone: "900000016", garment: "Terno de tres piezas", measurements: { pecho: 98, cintura: 84, hombro: 45, manga: 63, largo: 72 }, status: "PENDIENTE", totalCents: 95000, depositCents: 40000, dueInDays: 30 },
      { customerName: "Fernando Aguilar", customerPhone: "900000017", garment: "Camisa de vestir", measurements: { cuello: 42, pecho: 108, hombro: 48, manga: 66, largo: 78 }, status: "PENDIENTE", totalCents: 11500, depositCents: 0, dueInDays: 12 },
      { customerName: "Gabriela Ponce", customerPhone: "900000018", garment: "Saco entallado", measurements: { busto: 92, cintura: 74, hombro: 38, manga: 59, largo: 64 }, status: "EN_CORTE", totalCents: 38000, depositCents: 19000, dueInDays: 16 },
      { customerName: "Hugo Medina", customerPhone: "900000019", garment: "Pantalón de vestir", measurements: { cintura: 82, cadera: 98, tiro: 26, largo: 100 }, status: "EN_CORTE", totalCents: 13500, depositCents: 5000, dueInDays: 11 },
      { customerName: "Saúl Benítez", customerPhone: "900000020", garment: "Esmoquin", measurements: { pecho: 106, cintura: 94, hombro: 48, manga: 65, largo: 76 }, status: "EN_PRUEBA", totalCents: 110000, depositCents: 55000, dueInDays: 8, notes: "Solapa de raso." },
      { customerName: "Iván Cárdenas", customerPhone: "900000021", garment: "Abrigo largo", measurements: { pecho: 110, hombro: 49, manga: 67, largo: 115 }, status: "EN_PRUEBA", totalCents: 60000, depositCents: 20000, dueInDays: 4 },
      { customerName: "Natalia Flores", customerPhone: "900000022", garment: "Pantalón de vestir", measurements: { cintura: 72, cadera: 97, tiro: 25, largo: 101 }, status: "LISTO", totalCents: 14000, depositCents: 7000, dueInDays: 1 },
      { customerName: "Óscar Delgado", customerPhone: "900000023", garment: "Chaleco", measurements: { pecho: 96, cintura: 86, largo: 60 }, status: "LISTO", totalCents: 16000, depositCents: 16000, dueInDays: 3 },
      { customerName: "Pablo Reyes", customerPhone: "900000024", garment: "Terno de dos piezas", measurements: { pecho: 100, cintura: 88, hombro: 46, manga: 64, largo: 73 }, status: "ENTREGADO", totalCents: 78000, depositCents: 78000, dueInDays: -15 },
      { customerName: "Verónica Cruz", customerPhone: "900000025", garment: "Saco a medida", measurements: { busto: 95, cintura: 79, hombro: 40, manga: 60, largo: 66 }, status: "ENTREGADO", totalCents: 41000, depositCents: 41000, dueInDays: -5 },
    ],
  },
];
