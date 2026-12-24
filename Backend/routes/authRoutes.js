const express = require("express");
const { register, login, getMe, getPendingUsers, approveUser } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authMiddleware, getMe);
router.get("/pending", authMiddleware, roleMiddleware(["admin"]), getPendingUsers);
router.put("/:id/approve", authMiddleware, roleMiddleware(["admin"]), approveUser);

module.exports = router;
