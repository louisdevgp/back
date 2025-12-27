const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");
const requireRole = require("../middlewares/requireRole.middleware");
const ctrl = require("../controllers/userRoles.controllers");

router.use(auth);
router.use(requireRole(["ADMIN"]));

router.get("/:idOrUuid/roles", ctrl.getUserRoles);
router.put("/:idOrUuid/roles", ctrl.setUserRoles); // body: { roles: ["DG","DAF"] }
router.post("/:idOrUuid/roles/:roleName", ctrl.addRole);
router.delete("/:idOrUuid/roles/:roleName", ctrl.removeRole);

module.exports = router;
