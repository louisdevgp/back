const prisma = require("../config/prisma"); // adapte si ton prisma client est ailleurs
const { v4: uuidv4 } = require("uuid");

const VALID_ROLES = ["ADMIN", "DEMANDEUR", "RESPONSABLE", "DIRECTEUR", "DAF", "DGA", "DG", "COMPTABLE"];

function assertRoleName(role) {
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`role_name invalide. Valeurs: ${VALID_ROLES.join(", ")}`);
  }
}

exports.createFlow = async ({ code, label, is_active = true }) => {
  if (!code || !label) throw new Error("code et label sont requis");

  return prisma.validation_flows.create({
    data: {
      uuid: uuidv4(),
      code,
      label,
      is_active,
    },
  });
};

exports.listFlows = async () => {
  return prisma.validation_flows.findMany({
    orderBy: { id: "desc" },
    include: { validation_flow_steps: { orderBy: { step_order: "asc" } } },
  });
};

exports.getFlowById = async (id) => {
  const flow = await prisma.validation_flows.findUnique({
    where: { id },
    include: { validation_flow_steps: { orderBy: { step_order: "asc" } } },
  });
  if (!flow) throw new Error("Flow introuvable");
  return flow;
};

exports.updateFlow = async (id, { label, is_active }) => {
  const exists = await prisma.validation_flows.findUnique({ where: { id } });
  if (!exists) throw new Error("Flow introuvable");

  return prisma.validation_flows.update({
    where: { id },
    data: {
      ...(label !== undefined ? { label } : {}),
      ...(is_active !== undefined ? { is_active: !!is_active } : {}),
    },
  });
};

exports.disableFlow = async (id) => {
  const exists = await prisma.validation_flows.findUnique({ where: { id } });
  if (!exists) throw new Error("Flow introuvable");

  return prisma.validation_flows.update({
    where: { id },
    data: { is_active: false },
  });
};

exports.addStep = async (flowId, { step_order, role_name, required = true }) => {
  if (step_order === undefined || !role_name) throw new Error("step_order et role_name requis");
  assertRoleName(role_name);

  // unique(flow_id, step_order) => on doit sécuriser
  const taken = await prisma.validation_flow_steps.findFirst({
    where: { flow_id: flowId, step_order: Number(step_order) },
  });
  if (taken) throw new Error("step_order déjà utilisé pour ce flow");

  return prisma.validation_flow_steps.create({
    data: {
      uuid: uuidv4(),
      flow_id: flowId,
      step_order: Number(step_order),
      role_name,
      required: !!required,
    },
  });
};

exports.updateStep = async (flowId, stepId, { step_order, role_name, required }) => {
  const step = await prisma.validation_flow_steps.findFirst({
    where: { id: stepId, flow_id: flowId },
  });
  if (!step) throw new Error("Step introuvable");

  if (role_name !== undefined) assertRoleName(role_name);

  if (step_order !== undefined && Number(step_order) !== step.step_order) {
    const taken = await prisma.validation_flow_steps.findFirst({
      where: { flow_id: flowId, step_order: Number(step_order) },
    });
    if (taken) throw new Error("step_order déjà utilisé pour ce flow");
  }

  return prisma.validation_flow_steps.update({
    where: { id: stepId },
    data: {
      ...(step_order !== undefined ? { step_order: Number(step_order) } : {}),
      ...(role_name !== undefined ? { role_name } : {}),
      ...(required !== undefined ? { required: !!required } : {}),
    },
  });
};

exports.deleteStep = async (flowId, stepId) => {
  const step = await prisma.validation_flow_steps.findFirst({
    where: { id: stepId, flow_id: flowId },
  });
  if (!step) throw new Error("Step introuvable");

  await prisma.validation_flow_steps.delete({ where: { id: stepId } });
  return { deleted: true };
};

exports.reorderSteps = async (flowId, { items }) => {
  // items: [{ id: stepId, step_order: 1 }, ...]
  if (!Array.isArray(items) || items.length === 0) throw new Error("items requis");

  // check no duplicates step_order
  const orders = items.map((i) => Number(i.step_order));
  const uniqueOrders = new Set(orders);
  if (uniqueOrders.size !== orders.length) throw new Error("step_order dupliqués dans items");

  // transaction
  return prisma.$transaction(async (tx) => {
    // verify all belong to flow
    const ids = items.map((i) => Number(i.id));
    const found = await tx.validation_flow_steps.findMany({
      where: { id: { in: ids }, flow_id: flowId },
      select: { id: true },
    });
    if (found.length !== ids.length) throw new Error("Certains steps n'appartiennent pas à ce flow");

    // apply updates
    for (const it of items) {
      await tx.validation_flow_steps.update({
        where: { id: Number(it.id) },
        data: { step_order: Number(it.step_order) },
      });
    }

    return tx.validation_flow_steps.findMany({
      where: { flow_id: flowId },
      orderBy: { step_order: "asc" },
    });
  });
};
