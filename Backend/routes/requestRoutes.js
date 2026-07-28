const express = require("express");
const {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
} = require("../controllers/requestController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.route("/").post(optionalAuthMiddleware, createRequest).get(authMiddleware, getAllRequests);
router
  .route("/:id")
  .get(optionalAuthMiddleware, getRequestById)
  .put(authMiddleware, updateRequest)
  .delete(authMiddleware, roleMiddleware(["admin"]), deleteRequest);

module.exports = router;
