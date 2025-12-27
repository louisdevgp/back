const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function getPendingForUser(userId) {
  // récupérer agent
  const agent = await prisma.agents.findFirst({ where: { user_id: userId }, include: { roles: true } });
  if (!agent) return [];

  console.log("Agent found:", agent);

  return prisma.validation_steps.findMany({
    where: {
      status: "en_attente",
      role_name: agent.roles.name,
    },
    include: {
      demandes_paiement: true,
    },
    orderBy: { level: "asc" },
  });
}

async function approveStep(stepId, userId) {
  return prisma.$transaction(async (tx) => {
    const step = await tx.validation_steps.findUnique({
      where: { id: Number(stepId) },
      include: { demandes_paiement: true },
    });

    if (!step || step.status !== "en_attente") {
      throw new Error("Étape invalide");
    }

    const agent = await tx.agents.findFirst({ where: { user_id: userId }, include: { roles: true } });
    if (!agent || step.role_name !== agent.roles.name) {
      throw new Error("Non autorisé");
    }

    // verifier si l'étape précédente est validée
    if (step.level > 1) {
      const previousStep = await tx.validation_steps.findFirst({
        where: {
          demande_id: step.demande_id,
          level: { lt: step.level },
        },
        orderBy: { level: "desc" },
      });

      if (!previousStep || previousStep.status !== "valide") {
        throw new Error("Étape précédente non validée");
      }
    }

    // valider l'étape
    await tx.validation_steps.update({
      where: { id: step.id },
      data: {
        status: "valide",
        validated_by_id: agent.id,
        validated_at: new Date(),
      },
    });

    // chercher étape suivante
    const nextStep = await tx.validation_steps.findFirst({
      where: {
        demande_id: step.demande_id,
        status: "en_attente",
        level: { gt: step.level },
      },
      orderBy: { level: "asc" },
    });

    if (!nextStep) {
      // plus d'étape → demande approuvée
      await tx.demandes_paiement.update({
        where: { id: step.demande_id },
        data: { statut: "approuvee" },
      });
    }

    return { stepId: step.id, demandeId: step.demande_id };
  });
}

async function rejectStep(stepId, userId, commentaire) {
  return prisma.$transaction(async (tx) => {
    const step = await tx.validation_steps.findUnique({
      where: { id: Number(stepId) },
    });

    const agent = await tx.agents.findFirst({ where: { user_id: userId } });

    await tx.validation_steps.update({
      where: { id: step.id },
      data: {
        status: "rejete",
        validated_by_id: agent.id,
        commentaire,
        validated_at: new Date(),
      },
    });

    await tx.demandes_paiement.update({
      where: { id: step.demande_id },
      data: { statut: "rejete" },
    });

    return true;
  });
}

async function getStepsByDemande(demandeId) {
  return prisma.validation_steps.findMany({
    where: { demande_id: Number(demandeId) },
    orderBy: { level: "asc" },
  });
}


module.exports = {
  getPendingForUser,
  approveStep,
  rejectStep,
  getStepsByDemande,
};
