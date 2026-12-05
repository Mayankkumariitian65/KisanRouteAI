const express = require("express");
const tripController = require("../controllers/tripController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", tripController.listTrips);
router.get("/:id", tripController.getTripById);
router.post(
  "/",
  authorize("transporter", "admin"),
  tripController.createTrip,
);
router.patch(
  "/:id/status",
  authorize("driver", "transporter", "admin"),
  tripController.updateTripStatus,
);
router.patch(
  "/:id/location",
  authorize("driver", "admin"),
  tripController.updateTripLocation,
);

module.exports = router;
