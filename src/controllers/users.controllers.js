// src/controllers/users.controllers.js
const { ok } = require("../utils/response");
const usersService = require("../services/users.services");

async function me(req, res) {
  const { userId } = req.user;

  const user = await usersService.getMe(userId);
  if (!user || user.deleted_at) return res.status(404).json({ success: false, message: "User not found" });

  return ok(res, {
    id: user.id,
    uuid: user.uuid,
    email: user.email,
    nom: user.nom,
    prenom: user.prenom,
    is_active: user.is_active,
    roles: user.user_roles.map((ur) => ur.roles.name),
    agent: user.agents?.[0] || null,
  });
}

async function list(req, res) {
  const data = await usersService.list(req.query);
  return ok(res, data);
}

async function getOne(req, res) {
  const user = await usersService.getByIdOrUuid(req.params.idOrUuid);
  if (!user || user.deleted_at) return res.status(404).json({ success: false, message: "User not found" });
  return ok(res, user);
}

async function create(req, res) {
  // ⚠️ si tu veux créer user + password, mieux de réutiliser auth/register.
  // Ici on suppose que tu crées depuis admin et que password_hash est fourni (ou généré ailleurs).
  const user = await usersService.createUser(req.body);
  return ok(res, user, "User created");
}

async function update(req, res) {
  const user = await usersService.updateUser(req.params.idOrUuid, req.body);
  return ok(res, user, "User updated");
}

async function remove(req, res) {
  await usersService.softDelete(req.params.idOrUuid);
  return ok(res, null, "User deleted");
}

async function restore(req, res) {
  await usersService.restore(req.params.idOrUuid);
  return ok(res, null, "User restored");
}

module.exports = { me, list, getOne, create, update, remove, restore };
