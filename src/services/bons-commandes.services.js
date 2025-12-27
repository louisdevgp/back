const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const { v4: uuidv4 } = require("uuid");
const { buildBonCommandeNumero } = require("../utils/numero.utils");

function uuid36() {
  return uuidv4();
}

async function nextSequenceForDate(tx, date = new Date()) {
  // On compte les BC du jour pour faire un numéro incrémental.
  // Simple (ok au début). Si tu veux solide, on fera une table "counters".
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const count = await tx.bons_commande.count({
    where: { created_at: { gte: start, lte: end } },
  });

  return count + 1;
}

async function createBonCommande({ demandeId, fournisseurId, dateCommande, items }, createdByAgentId) {
  if (!demandeId) throw new Error("demandeId requis");
  if (!items?.length) throw new Error("items requis (au moins 1 ligne)");

  return prisma.$transaction(async (tx) => {
    const seq = await nextSequenceForDate(tx, new Date());
    const numero = buildBonCommandeNumero(seq, new Date());

    const bc = await tx.bons_commande.create({
      data: {
        uuid: uuid36(),
        demande_id: Number(demandeId),
        numero,
        fournisseur_id: fournisseurId ? Number(fournisseurId) : null,
        statut: "brouillon",
        date_commande: dateCommande ? new Date(dateCommande) : null,
        created_by_id: Number(createdByAgentId),
        bon_commande_items: {
          create: items.map((it) => ({
            uuid: uuid36(),
            designation: String(it.designation || "").trim(),
            quantite: it.quantite ?? 1,
            prix_unitaire: it.prix_unitaire ?? null,
            unite: it.unite ?? null,
            total_ligne: it.total_ligne ?? null, // optionnel, sinon calcul front ou plus tard
          })),
        },
      },
      include: { bon_commande_items: true },
    });

    return bc;
  });
}

async function listBonsCommande({ statut, demandeId, fournisseurId, q, skip = 0, take = 50 }) {
  const where = {
    ...(statut ? { statut } : {}),
    ...(demandeId ? { demande_id: Number(demandeId) } : {}),
    ...(fournisseurId ? { fournisseur_id: Number(fournisseurId) } : {}),
    ...(q
      ? {
          OR: [
            { numero: { contains: q } },
            { demandes_paiement: { motif: { contains: q } } },
            { fournisseurs: { nom: { contains: q } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.bons_commande.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: Number(skip),
      take: Number(take),
      include: { bon_commande_items: true, fournisseurs: true, demandes_paiement: true },
    }),
    prisma.bons_commande.count({ where }),
  ]);

  return { items, total };
}

async function getBonCommandeById(id) {
  return prisma.bons_commande.findUnique({
    where: { id: Number(id) },
    include: { bon_commande_items: true, fournisseurs: true, demandes_paiement: true, documents: true, receptions: true },
  });
}

async function getBonCommandeByUuid(uuid) {
  return prisma.bons_commande.findUnique({
    where: { uuid },
    include: { bon_commande_items: true, fournisseurs: true, demandes_paiement: true, documents: true, receptions: true },
  });
}

async function updateBonCommande(id, payload) {
  return prisma.bons_commande.update({
    where: { id: Number(id) },
    data: {
      fournisseur_id: payload.fournisseurId !== undefined ? (payload.fournisseurId ? Number(payload.fournisseurId) : null) : undefined,
      statut: payload.statut !== undefined ? payload.statut : undefined,
      date_commande: payload.dateCommande !== undefined ? (payload.dateCommande ? new Date(payload.dateCommande) : null) : undefined,
      updated_at: new Date(),
    },
    include: { bon_commande_items: true },
  });
}

async function replaceItems(id, items = []) {
  if (!Array.isArray(items) || items.length === 0) throw new Error("items requis (au moins 1 ligne)");

  return prisma.$transaction(async (tx) => {
    const bcId = Number(id);

    await tx.bon_commande_items.deleteMany({ where: { bon_commande_id: bcId } });

    const created = await tx.bon_commande_items.createMany({
      data: items.map((it) => ({
        uuid: uuid36(),
        bon_commande_id: bcId,
        designation: String(it.designation || "").trim(),
        quantite: it.quantite ?? 1,
        prix_unitaire: it.prix_unitaire ?? null,
        unite: it.unite ?? null,
        total_ligne: it.total_ligne ?? null,
      })),
    });

    const bc = await tx.bons_commande.findUnique({
      where: { id: bcId },
      include: { bon_commande_items: true },
    });

    return { bc, createdCount: created.count };
  });
}

// Actions statut (on reste simple)
async function setStatus(id, statut) {
  return prisma.bons_commande.update({
    where: { id: Number(id) },
    data: { statut, updated_at: new Date() },
  });
}

module.exports = {
  createBonCommande,
  listBonsCommande,
  getBonCommandeById,
  getBonCommandeByUuid,
  updateBonCommande,
  replaceItems,
  setStatus,
};
