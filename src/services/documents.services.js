const prisma = require("../config/prisma");
const { uploadBufferToCloudinary } = require("../services/cloudinary.services");
const { v4: uuidv4 } = require("uuid");

async function createDocumentFromUpload({ file, body, upload_by_id }) {
  const {
    demande_id = null,
    reception_id = null,
    paiement_id = null,
    bon_commande_id = null,
    type_document,
  } = body;

  if (!type_document) throw new Error("type_document is required");
  if (!file) throw new Error("file is required");

  const uploaded = await uploadBufferToCloudinary(file.buffer, "gp-achats/documents");

  return prisma.documents.create({
    data: {
      uuid: uuidv4(),
      demande_id: demande_id ? Number(demande_id) : null,
      reception_id: reception_id ? Number(reception_id) : null,
      paiement_id: paiement_id ? Number(paiement_id) : null,
      bon_commande_id: bon_commande_id ? Number(bon_commande_id) : null,
      type_document,
      url: uploaded.secure_url,
      nom_fichier: file.originalname,
      format: file.mimetype,
      taille: BigInt(file.size),
      upload_by_id: Number(upload_by_id),
    },
  });
}

async function listDocuments(filters = {}) {
  const where = {};
  for (const key of ["demande_id", "reception_id", "paiement_id", "bon_commande_id"]) {
    if (filters[key] != null) where[key] = Number(filters[key]);
  }
  if (filters.type_document) where.type_document = filters.type_document;

  return prisma.documents.findMany({
    where,
    orderBy: { created_at: "desc" },
  });
}

async function getDocumentById(id) {
  return prisma.documents.findUnique({ where: { id: Number(id) } });
}

async function deleteDocument(id) {
  return prisma.documents.delete({ where: { id: Number(id) } });
}

module.exports = {
  createDocumentFromUpload,
  listDocuments,
  getDocumentById,
  deleteDocument,
};
