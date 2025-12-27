function pad(n, size = 4) {
  return String(n).padStart(size, "0");
}

/**
 * Exemple: BC-20251223-0007
 */
function buildBonCommandeNumero(seq, date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `BC-${y}${m}${d}-${pad(seq)}`;
}

module.exports = { buildBonCommandeNumero };
