const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

module.exports = (allowed = []) => {
  return async (req, res, next) => {
    try {
      const { userId } = req.user;

      const user = await prisma.users.findUnique({
        where: { id: userId },
        include: { user_roles: { include: { roles: true } } },
      });

      if (!user || user.deleted_at) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const roleNames = user.user_roles.map((ur) => ur.roles.name);
      const ok = allowed.length === 0 ? true : allowed.some((r) => roleNames.includes(r));

      if (!ok) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }

      req.user.roles = roleNames;
      next();
    } catch (e) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
  };
};
