import type { OrderStatus } from "../generated/enums.ts";

export interface ExampleOrder {
  customerName: string;
  customerPhone: string;
  garment: string;
  measurements: Record<string, number>; // En centímetros.
  status: OrderStatus;
  totalCents: number;
  depositCents: number;
  dueInDays: number; // Respecto al día de la carga; negativo si ya pasó.
  notes?: string;
}

export interface ExampleWorkshop {
  id: string;
  email: string;
  password: string;
  workshopName: string;
  orders: ExampleOrder[];
}

// Son credenciales de demostración, documentadas en .env.example.
export const exampleWorkshops: ExampleWorkshop[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    email: "rosa@taller.test",
    password: "costura-rosa-2026",
    workshopName: "Taller Rosa",
    orders: [
      { customerName: "Salud Paredes", customerPhone: "900000001", garment: "Vestido de fiesta", measurements: { bust: 92, waist: 74, hips: 100, length: 110 }, status: "PENDING", totalCents: 35000, depositCents: 10000, dueInDays: 21, notes: "Tela azul noche. Confirmar el escote en la prueba." },
      { customerName: "Marta Quispe", customerPhone: "900000002", garment: "Falda recta", measurements: { waist: 70, hips: 96, length: 60 }, status: "PENDING", totalCents: 9000, depositCents: 0, dueInDays: 14 },
      { customerName: "Salvador Ríos", customerPhone: "900000003", garment: "Camisa de vestir", measurements: { neck: 40, chest: 102, shoulder: 46, sleeve: 64, length: 76 }, status: "PENDING", totalCents: 12000, depositCents: 6000, dueInDays: 18 },
      { customerName: "Lucía Fernández", customerPhone: "900000004", garment: "Vestido de novia", measurements: { bust: 88, waist: 68, hips: 94, length: 150 }, status: "CUTTING", totalCents: 180000, depositCents: 90000, dueInDays: 45, notes: "Traerá los zapatos a la primera prueba." },
      { customerName: "Carmen Salas", customerPhone: "900000005", garment: "Blusa de seda", measurements: { bust: 96, waist: 80, shoulder: 39, sleeve: 58 }, status: "CUTTING", totalCents: 11000, depositCents: 5000, dueInDays: 10 },
      { customerName: "Jorge Huamán", customerPhone: "900000006", garment: "Pantalón de vestir", measurements: { waist: 88, hips: 102, rise: 27, length: 104 }, status: "CUTTING", totalCents: 13000, depositCents: 4000, dueInDays: 9 },
      { customerName: "Elena Torres", customerPhone: "900000007", garment: "Abrigo de lana", measurements: { bust: 98, shoulder: 41, sleeve: 60, length: 105 }, status: "FITTING", totalCents: 42000, depositCents: 20000, dueInDays: 6 },
      { customerName: "Pilar Mendoza", customerPhone: "900000008", garment: "Vestido de fiesta", measurements: { bust: 90, waist: 72, hips: 98, length: 95 }, status: "FITTING", totalCents: 28000, depositCents: 14000, dueInDays: 5, notes: "Ajustar 2 cm en la cintura." },
      { customerName: "Andrés Castillo", customerPhone: "900000009", garment: "Saco a medida", measurements: { chest: 104, waist: 92, shoulder: 47, sleeve: 65, length: 74 }, status: "FITTING", totalCents: 52000, depositCents: 26000, dueInDays: 7 },
      { customerName: "Rocío Vargas", customerPhone: "900000010", garment: "Falda plisada", measurements: { waist: 66, hips: 92, length: 55 }, status: "READY", totalCents: 10500, depositCents: 5000, dueInDays: 1 },
      { customerName: "Beatriz Luna", customerPhone: "900000011", garment: "Conjunto de lino", measurements: { bust: 94, waist: 78, hips: 101, length: 98 }, status: "READY", totalCents: 24000, depositCents: 24000, dueInDays: 2 },
      { customerName: "Miguel Ángel Soto", customerPhone: "900000012", garment: "Chaleco", measurements: { chest: 100, waist: 90, length: 62 }, status: "READY", totalCents: 15000, depositCents: 7500, dueInDays: 0 },
      { customerName: "Salomé Rojas", customerPhone: "900000013", garment: "Vestido de primera comunión", measurements: { bust: 68, waist: 60, length: 85 }, status: "DELIVERED", totalCents: 26000, depositCents: 26000, dueInDays: -12 },
      { customerName: "Teresa Campos", customerPhone: "900000014", garment: "Blusa bordada", measurements: { bust: 102, waist: 88, shoulder: 40, sleeve: 56 }, status: "DELIVERED", totalCents: 14000, depositCents: 14000, dueInDays: -7 },
      { customerName: "Raúl Espinoza", customerPhone: "900000015", garment: "Pantalón de vestir", measurements: { waist: 94, hips: 106, rise: 28, length: 102 }, status: "DELIVERED", totalCents: 12500, depositCents: 12500, dueInDays: -3 },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    email: "manuel@taller.test",
    password: "costura-manuel-2026",
    workshopName: "Sastrería Manuel",
    orders: [
      { customerName: "Diego Navarro", customerPhone: "900000016", garment: "Terno de tres piezas", measurements: { chest: 98, waist: 84, shoulder: 45, sleeve: 63, length: 72 }, status: "PENDING", totalCents: 95000, depositCents: 40000, dueInDays: 30 },
      { customerName: "Fernando Aguilar", customerPhone: "900000017", garment: "Camisa de vestir", measurements: { neck: 42, chest: 108, shoulder: 48, sleeve: 66, length: 78 }, status: "PENDING", totalCents: 11500, depositCents: 0, dueInDays: 12 },
      { customerName: "Gabriela Ponce", customerPhone: "900000018", garment: "Saco entallado", measurements: { bust: 92, waist: 74, shoulder: 38, sleeve: 59, length: 64 }, status: "CUTTING", totalCents: 38000, depositCents: 19000, dueInDays: 16 },
      { customerName: "Hugo Medina", customerPhone: "900000019", garment: "Pantalón de vestir", measurements: { waist: 82, hips: 98, rise: 26, length: 100 }, status: "CUTTING", totalCents: 13500, depositCents: 5000, dueInDays: 11 },
      { customerName: "Saúl Benítez", customerPhone: "900000020", garment: "Esmoquin", measurements: { chest: 106, waist: 94, shoulder: 48, sleeve: 65, length: 76 }, status: "FITTING", totalCents: 110000, depositCents: 55000, dueInDays: 8, notes: "Solapa de raso." },
      { customerName: "Iván Cárdenas", customerPhone: "900000021", garment: "Abrigo largo", measurements: { chest: 110, shoulder: 49, sleeve: 67, length: 115 }, status: "FITTING", totalCents: 60000, depositCents: 20000, dueInDays: 4 },
      { customerName: "Natalia Flores", customerPhone: "900000022", garment: "Pantalón de vestir", measurements: { waist: 72, hips: 97, rise: 25, length: 101 }, status: "READY", totalCents: 14000, depositCents: 7000, dueInDays: 1 },
      { customerName: "Óscar Delgado", customerPhone: "900000023", garment: "Chaleco", measurements: { chest: 96, waist: 86, length: 60 }, status: "READY", totalCents: 16000, depositCents: 16000, dueInDays: 3 },
      { customerName: "Pablo Reyes", customerPhone: "900000024", garment: "Terno de dos piezas", measurements: { chest: 100, waist: 88, shoulder: 46, sleeve: 64, length: 73 }, status: "DELIVERED", totalCents: 78000, depositCents: 78000, dueInDays: -15 },
      { customerName: "Verónica Cruz", customerPhone: "900000025", garment: "Saco a medida", measurements: { bust: 95, waist: 79, shoulder: 40, sleeve: 60, length: 66 }, status: "DELIVERED", totalCents: 41000, depositCents: 41000, dueInDays: -5 },
    ],
  },
];
