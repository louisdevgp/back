// src/routes/users.routes.js
const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");
const ctrl = require("../controllers/users.controllers");

// profil connecté
router.get("/me", auth, ctrl.me);

// admin / management (protège aussi par auth pour commencer)
router.get("/", auth, ctrl.list);
router.get("/:idOrUuid", auth, ctrl.getOne);
router.post("/", auth, ctrl.create);
router.patch("/:idOrUuid", auth, ctrl.update);
router.delete("/:idOrUuid", auth, ctrl.remove);
router.post("/:idOrUuid/restore", auth, ctrl.restore);

module.exports = router;
