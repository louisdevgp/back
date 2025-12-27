const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");
const ctrl = require("../controllers/validation.controllers");
const requireRole = require("../middlewares/requireRole.middleware");

router.get("/pending", auth, requireRole(["RESPONSABLE", "DIRECTEUR", "DAF", "DGA", "DG"]), ctrl.listMyPendingValidations);
router.post("/:stepId/approve", auth, requireRole(["RESPONSABLE", "DIRECTEUR", "DAF", "DGA", "DG"]), ctrl.approveStep);
router.post("/:stepId/reject", auth, requireRole(["RESPONSABLE", "DIRECTEUR", "DAF", "DGA", "DG"]), ctrl.rejectStep);
router.get("/demande/:demandeId", auth, ctrl.listByDemande);

module.exports = router;
