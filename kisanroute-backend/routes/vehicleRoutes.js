const express = require("express");
const vehicleController = require("../controllers/vehicleController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", vehicleController.getVehicles);
router.get(
  "/my",
  protect,
  authorize("transporter", "admin"),
  vehicleController.getMyVehicles,
);
router.get("/:id", protect, vehicleController.getVehicleById);
router.post(
  "/",
  protect,
  authorize("transporter", "admin"),
  vehicleController.createVehicle,
);
router.put(
  "/:id",
  protect,
  authorize("transporter", "admin"),
  vehicleController.updateVehicle,
);
router.delete(
  "/:id",
  protect,
  authorize("transporter", "admin"),
  vehicleController.deleteVehicle,
);

module.exports = router;
