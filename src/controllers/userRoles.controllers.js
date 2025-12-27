const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function whereIdOrUuid(idOrUuid) {
  const n = Number(idOrUuid);
  return Number.isFinite(n) ? { id: n } : { uuid: idOrUuid };
}

async function resolveUser(idOrUuid) {
  return prisma.users.findFirst({ where: { ...whereIdOrUuid(idOrUuid), deleted_at: null } });
}

async function resolveRoleByName(roleName) {
  return prisma.roles.findFirst({ where: { name: roleName, deleted_at: null, is_active: true } });
}

exports.getUserRoles = async (req, res) => {
  const user = await resolveUser(req.params.idOrUuid);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  const rows = await prisma.user_roles.findMany({
    where: { user_id: user.id },
    include: { roles: true },
  });

  res.json({ success: true, data: rows.map((r) => r.roles.name) });
};

exports.setUserRoles = async (req, res) => {
  const user = await resolveUser(req.params.idOrUuid);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  const roles = Array.isArray(req.body.roles) ? req.body.roles : [];
  if (roles.length === 0) return res.status(400).json({ success: false, message: "roles[] required" });

  const dbRoles = await prisma.roles.findMany({
    where: { name: { in: roles }, deleted_at: null, is_active: true },
  });

  if (dbRoles.length !== roles.length) {
    return res.status(400).json({ success: false, message: "Some roles are invalid/inactive" });
  }

  await prisma.$transaction(async (tx) => {
    await tx.user_roles.deleteMany({ where: { user_id: user.id } });
    await tx.user_roles.createMany({
      data: dbRoles.map((r) => ({ user_id: user.id, role_id: r.id })),
      skipDuplicates: true,
    });
  });

  res.json({ success: true, message: "Roles updated" });
};

exports.addRole = async (req, res) => {
  const user = await resolveUser(req.params.idOrUuid);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  const role = await resolveRoleByName(req.params.roleName);
  if (!role) return res.status(400).json({ success: false, message: "Role not found/inactive" });

  await prisma.user_roles.create({
    data: { user_id: user.id, role_id: role.id },
  }).catch(() => null);

  res.json({ success: true, message: "Role added" });
};

exports.removeRole = async (req, res) => {
  const user = await resolveUser(req.params.idOrUuid);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  const role = await resolveRoleByName(req.params.roleName);
  if (!role) return res.status(400).json({ success: false, message: "Role not found/inactive" });

  await prisma.user_roles.delete({
    where: { user_id_role_id: { user_id: user.id, role_id: role.id } },
  }).catch(() => null);

  res.json({ success: true, message: "Role removed" });
};
