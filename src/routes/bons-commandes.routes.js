const router = require("express").Router();
const requireAuth = require("../middlewares/auth.middleware.js");
const requireRoles = require("../middlewares/requireRole.middleware.js");
const bcCtrl = require("../controllers/bons-commandes.controllers.js");

router.use(requireAuth);

router.post("/", requireRoles("ADMIN", "DAF", "DGA", "DG", "DIRECTEUR", "RESPONSABLE", "DEMANDEUR"), bcCtrl.create);
router.get("/", bcCtrl.list);
router.get("/:id", bcCtrl.getById);
router.get("/uuid/:uuid", bcCtrl.getByUuid);

router.put("/:id", requireRoles("ADMIN", "DAF", "DGA", "DG", "DIRECTEUR"), bcCtrl.update);
router.put("/:id/items", requireRoles("ADMIN", "DAF", "DGA", "DG", "DIRECTEUR"), bcCtrl.replaceItems);

// actions statut (approbations)
router.post("/:id/submit", requireRoles("ADMIN", "DIRECTEUR", "RESPONSABLE", "DEMANDEUR"), bcCtrl.submit);
router.post("/:id/approve-daf", requireRoles("ADMIN", "DAF"), bcCtrl.approveDaf);
router.post("/:id/approve-dg", requireRoles("ADMIN", "DGA", "DG"), bcCtrl.approveDg);
router.post("/:id/cancel", requireRoles("ADMIN", "DAF", "DGA", "DG", "DIRECTEUR"), bcCtrl.cancel);

module.exports = router;
