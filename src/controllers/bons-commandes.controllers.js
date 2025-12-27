const bcService = require("../services/bons-commandes.services");

// POST /api/bons-commande
async function create(req, res) {
  try {
    const agentId = req.user?.agentId; // à mettre dans token OU à charger depuis DB
    if (!agentId) return res.status(401).json({ success: false, message: "agentId manquant dans le token" });

    const { demandeId, fournisseurId, dateCommande, items } = req.body;

    const bc = await bcService.createBonCommande(
      { demandeId, fournisseurId, dateCommande, items },
      agentId
    );

    return res.status(201).json({ success: true, data: bc });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
}

// GET /api/bons-commande
async function list(req, res) {
  try {
    const { statut, demandeId, fournisseurId, q, skip, take } = req.query;
    const data = await bcService.listBonsCommande({ statut, demandeId, fournisseurId, q, skip, take });
    return res.json({ success: true, ...data });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
}

// GET /api/bons-commande/:id
async function getById(req, res) {
  const bc = await bcService.getBonCommandeById(req.params.id);
  if (!bc) return res.status(404).json({ success: false, message: "Bon de commande introuvable" });
  return res.json({ success: true, data: bc });
}

// GET /api/bons-commande/uuid/:uuid
async function getByUuid(req, res) {
  const bc = await bcService.getBonCommandeByUuid(req.params.uuid);
  if (!bc) return res.status(404).json({ success: false, message: "Bon de commande introuvable" });
  return res.json({ success: true, data: bc });
}

// PUT /api/bons-commande/:id
async function update(req, res) {
  try {
    const updated = await bcService.updateBonCommande(req.params.id, req.body);
    return res.json({ success: true, data: updated });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
}

// PUT /api/bons-commande/:id/items
async function replaceItems(req, res) {
  try {
    const result = await bcService.replaceItems(req.params.id, req.body.items);
    return res.json({ success: true, data: result });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
}

// POST actions
async function submit(req, res) {
  const bc = await bcService.setStatus(req.params.id, "soumis");
  return res.json({ success: true, data: bc });
}

async function approveDaf(req, res) {
  const bc = await bcService.setStatus(req.params.id, "approuve_daf");
  return res.json({ success: true, data: bc });
}

async function approveDg(req, res) {
  const bc = await bcService.setStatus(req.params.id, "approuve_dg");
  return res.json({ success: true, data: bc });
}

async function cancel(req, res) {
  const bc = await bcService.setStatus(req.params.id, "annule");
  return res.json({ success: true, data: bc });
}

module.exports = {
  create,
  list,
  getById,
  getByUuid,
  update,
  replaceItems,
  submit,
  approveDaf,
  approveDg,
  cancel,
};
