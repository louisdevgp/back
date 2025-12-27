// src/services/users.services.js
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function isUuid(v) {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

function whereIdOrUuid(idOrUuid) {
  return isUuid(idOrUuid) ? { uuid: idOrUuid } : { id: Number(idOrUuid) };
}

async function getMe(userId) {

  const agent = await prisma.agents.findMany({ where: { user_id: userId } });
  console.log("Agent for userId", userId, ":", agent);
  const delegations = await prisma.delegations.findMany({ where: { delegate_id: agent[0]?.id} });
  console.log("Delegations for agentId", agent[0]?.id, ":", delegations);


  const users = await prisma.users.findUnique({
    where: { id: userId },
    include: { user_roles: { include: { roles: true }, }, agents: true },
  });

  users.agents = agent;
  users.delegations = delegations;
  console.log("User with agent and delegations:", users);
  return users;
}

async function list({ q, is_active, include_deleted, page = 1, limit = 20 }) {
  const skip = (Number(page) - 1) * Number(limit);

  const where = {
    ...(include_deleted ? {} : { deleted_at: null }),
    ...(typeof is_active === "undefined" ? {} : { is_active: String(is_active) === "true" }),
    ...(q
      ? {
          OR: [
            { email: { contains: q } },
            { nom: { contains: q } },
            { prenom: { contains: q } },
          ],
        }
      : {}),
  };

  const [total, data] = await Promise.all([
    prisma.users.count({ where }),
    prisma.users.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { id: "desc" },
      include: { user_roles: { include: { roles: true } }, agents: true },
    }),
  ]);

  return { total, page: Number(page), limit: Number(limit), data };
}

async function getByIdOrUuid(idOrUuid) {
  return prisma.users.findFirst({
    where: whereIdOrUuid(idOrUuid),
    include: { user_roles: { include: { roles: true } }, agents: true },
  });
}

async function createUser({ uuid, email, password_hash, nom, prenom, is_active = true, roleNames = [] }) {
  // roles via table roles (name)
  const roles = roleNames?.length
    ? await prisma.roles.findMany({ where: { name: { in: roleNames }, deleted_at: null } })
    : [];

  return prisma.users.create({
    data: {
      uuid,
      email,
      password_hash,
      nom,
      prenom,
      is_active,
      user_roles: roles.length
        ? {
            create: roles.map((r) => ({ role_id: r.id })),
          }
        : undefined,
    },
    include: { user_roles: { include: { roles: true } }, agents: true },
  });
}

async function updateUser(idOrUuid, { nom, prenom, is_active, roleNames }) {
  // update infos
  const user = await prisma.users.update({
    where: whereIdOrUuid(idOrUuid),
    data: {
      ...(typeof nom === "undefined" ? {} : { nom }),
      ...(typeof prenom === "undefined" ? {} : { prenom }),
      ...(typeof is_active === "undefined" ? {} : { is_active }),
    },
    include: { user_roles: true },
  });

  // update roles if provided
  if (Array.isArray(roleNames)) {
    const roles = await prisma.roles.findMany({ where: { name: { in: roleNames }, deleted_at: null } });

    await prisma.user_roles.deleteMany({ where: { user_id: user.id } });
    if (roles.length) {
      await prisma.user_roles.createMany({
        data: roles.map((r) => ({ user_id: user.id, role_id: r.id })),
      });
    }
  }

  return getByIdOrUuid(user.id);
}

async function softDelete(idOrUuid) {
  return prisma.users.update({
    where: whereIdOrUuid(idOrUuid),
    data: { deleted_at: new Date() },
  });
}

async function restore(idOrUuid) {
  return prisma.users.update({
    where: whereIdOrUuid(idOrUuid),
    data: { deleted_at: null },
  });
}

module.exports = {
  getMe,
  list,
  getByIdOrUuid,
  createUser,
  updateUser,
  softDelete,
  restore,
};
