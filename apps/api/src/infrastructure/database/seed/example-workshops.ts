import type { EstadoPedido } from "../generated/enums.ts";

export interface PedidoEjemplo {
  cliente: string;
  telefono: string;
  prenda: string;
  medidas: Record<string, number>; // En centímetros.
  estado: EstadoPedido;
  total: number; // En céntimos.
  adelanto: number; // En céntimos.
  entregaEnDias: number; // Respecto al día de la carga; negativo si ya pasó.
  notas?: string;
}

export interface TallerEjemplo {
  id: string;
  email: string;
  password: string;
  nombreTaller: string;
  pedidos: PedidoEjemplo[];
}

// Son credenciales de demostración, documentadas en .env.example.
export const talleresEjemplo: TallerEjemplo[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    email: "rosa@taller.test",
    password: "costura-rosa-2026",
    nombreTaller: "Taller Rosa",
    pedidos: [
      { cliente: "Salud Paredes", telefono: "900000001", prenda: "Vestido de fiesta", medidas: { busto: 92, cintura: 74, cadera: 100, largo: 110 }, estado: "PENDIENTE", total: 35000, adelanto: 10000, entregaEnDias: 21, notas: "Tela azul noche. Confirmar el escote en la prueba." },
      { cliente: "Marta Quispe", telefono: "900000002", prenda: "Falda recta", medidas: { cintura: 70, cadera: 96, largo: 60 }, estado: "PENDIENTE", total: 9000, adelanto: 0, entregaEnDias: 14 },
      { cliente: "Salvador Ríos", telefono: "900000003", prenda: "Camisa de vestir", medidas: { cuello: 40, pecho: 102, hombro: 46, manga: 64, largo: 76 }, estado: "PENDIENTE", total: 12000, adelanto: 6000, entregaEnDias: 18 },
      { cliente: "Lucía Fernández", telefono: "900000004", prenda: "Vestido de novia", medidas: { busto: 88, cintura: 68, cadera: 94, largo: 150 }, estado: "EN_CORTE", total: 180000, adelanto: 90000, entregaEnDias: 45, notas: "Traerá los zapatos a la primera prueba." },
      { cliente: "Carmen Salas", telefono: "900000005", prenda: "Blusa de seda", medidas: { busto: 96, cintura: 80, hombro: 39, manga: 58 }, estado: "EN_CORTE", total: 11000, adelanto: 5000, entregaEnDias: 10 },
      { cliente: "Jorge Huamán", telefono: "900000006", prenda: "Pantalón de vestir", medidas: { cintura: 88, cadera: 102, tiro: 27, largo: 104 }, estado: "EN_CORTE", total: 13000, adelanto: 4000, entregaEnDias: 9 },
      { cliente: "Elena Torres", telefono: "900000007", prenda: "Abrigo de lana", medidas: { busto: 98, hombro: 41, manga: 60, largo: 105 }, estado: "EN_PRUEBA", total: 42000, adelanto: 20000, entregaEnDias: 6 },
      { cliente: "Pilar Mendoza", telefono: "900000008", prenda: "Vestido de fiesta", medidas: { busto: 90, cintura: 72, cadera: 98, largo: 95 }, estado: "EN_PRUEBA", total: 28000, adelanto: 14000, entregaEnDias: 5, notas: "Ajustar 2 cm en la cintura." },
      { cliente: "Andrés Castillo", telefono: "900000009", prenda: "Saco a medida", medidas: { pecho: 104, cintura: 92, hombro: 47, manga: 65, largo: 74 }, estado: "EN_PRUEBA", total: 52000, adelanto: 26000, entregaEnDias: 7 },
      { cliente: "Rocío Vargas", telefono: "900000010", prenda: "Falda plisada", medidas: { cintura: 66, cadera: 92, largo: 55 }, estado: "LISTO", total: 10500, adelanto: 5000, entregaEnDias: 1 },
      { cliente: "Beatriz Luna", telefono: "900000011", prenda: "Conjunto de lino", medidas: { busto: 94, cintura: 78, cadera: 101, largo: 98 }, estado: "LISTO", total: 24000, adelanto: 24000, entregaEnDias: 2 },
      { cliente: "Miguel Ángel Soto", telefono: "900000012", prenda: "Chaleco", medidas: { pecho: 100, cintura: 90, largo: 62 }, estado: "LISTO", total: 15000, adelanto: 7500, entregaEnDias: 0 },
      { cliente: "Salomé Rojas", telefono: "900000013", prenda: "Vestido de primera comunión", medidas: { busto: 68, cintura: 60, largo: 85 }, estado: "ENTREGADO", total: 26000, adelanto: 26000, entregaEnDias: -12 },
      { cliente: "Teresa Campos", telefono: "900000014", prenda: "Blusa bordada", medidas: { busto: 102, cintura: 88, hombro: 40, manga: 56 }, estado: "ENTREGADO", total: 14000, adelanto: 14000, entregaEnDias: -7 },
      { cliente: "Raúl Espinoza", telefono: "900000015", prenda: "Pantalón de vestir", medidas: { cintura: 94, cadera: 106, tiro: 28, largo: 102 }, estado: "ENTREGADO", total: 12500, adelanto: 12500, entregaEnDias: -3 },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    email: "manuel@taller.test",
    password: "costura-manuel-2026",
    nombreTaller: "Sastrería Manuel",
    pedidos: [
      { cliente: "Diego Navarro", telefono: "900000016", prenda: "Terno de tres piezas", medidas: { pecho: 98, cintura: 84, hombro: 45, manga: 63, largo: 72 }, estado: "PENDIENTE", total: 95000, adelanto: 40000, entregaEnDias: 30 },
      { cliente: "Fernando Aguilar", telefono: "900000017", prenda: "Camisa de vestir", medidas: { cuello: 42, pecho: 108, hombro: 48, manga: 66, largo: 78 }, estado: "PENDIENTE", total: 11500, adelanto: 0, entregaEnDias: 12 },
      { cliente: "Gabriela Ponce", telefono: "900000018", prenda: "Saco entallado", medidas: { busto: 92, cintura: 74, hombro: 38, manga: 59, largo: 64 }, estado: "EN_CORTE", total: 38000, adelanto: 19000, entregaEnDias: 16 },
      { cliente: "Hugo Medina", telefono: "900000019", prenda: "Pantalón de vestir", medidas: { cintura: 82, cadera: 98, tiro: 26, largo: 100 }, estado: "EN_CORTE", total: 13500, adelanto: 5000, entregaEnDias: 11 },
      { cliente: "Saúl Benítez", telefono: "900000020", prenda: "Esmoquin", medidas: { pecho: 106, cintura: 94, hombro: 48, manga: 65, largo: 76 }, estado: "EN_PRUEBA", total: 110000, adelanto: 55000, entregaEnDias: 8, notas: "Solapa de raso." },
      { cliente: "Iván Cárdenas", telefono: "900000021", prenda: "Abrigo largo", medidas: { pecho: 110, hombro: 49, manga: 67, largo: 115 }, estado: "EN_PRUEBA", total: 60000, adelanto: 20000, entregaEnDias: 4 },
      { cliente: "Natalia Flores", telefono: "900000022", prenda: "Pantalón de vestir", medidas: { cintura: 72, cadera: 97, tiro: 25, largo: 101 }, estado: "LISTO", total: 14000, adelanto: 7000, entregaEnDias: 1 },
      { cliente: "Óscar Delgado", telefono: "900000023", prenda: "Chaleco", medidas: { pecho: 96, cintura: 86, largo: 60 }, estado: "LISTO", total: 16000, adelanto: 16000, entregaEnDias: 3 },
      { cliente: "Pablo Reyes", telefono: "900000024", prenda: "Terno de dos piezas", medidas: { pecho: 100, cintura: 88, hombro: 46, manga: 64, largo: 73 }, estado: "ENTREGADO", total: 78000, adelanto: 78000, entregaEnDias: -15 },
      { cliente: "Verónica Cruz", telefono: "900000025", prenda: "Saco a medida", medidas: { busto: 95, cintura: 79, hombro: 40, manga: 60, largo: 66 }, estado: "ENTREGADO", total: 41000, adelanto: 41000, entregaEnDias: -5 },
    ],
  },
];
