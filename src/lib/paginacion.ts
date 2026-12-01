// Registros por página de las listas (líderes y colaboradores)
export function getRegistrosPorPagina(): number {
  const n = Number(process.env.REGISTROS_POR_PAGINA);
  return Number.isInteger(n) && n > 0 ? n : 15;
}
