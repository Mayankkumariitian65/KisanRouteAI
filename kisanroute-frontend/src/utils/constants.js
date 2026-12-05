export const ROLES = {
  FARMER: "farmer",
  TRANSPORTER: "transporter",
  DRIVER: "driver",
  ADMIN: "admin",
};

export const BIHAR_DISTRICTS = [
  "Patna",
  "Nalanda",
  "Gaya",
  "Muzaffarpur",
  "Bhagalpur",
  "Darbhanga",
  "Purnia",
  "Begusarai",
  "Vaishali",
  "Saran",
  "Rohtas",
  "Bhojpur",
];

export const CROP_TYPES = [
  "Potato",
  "Onion",
  "Tomato",
  "Wheat",
  "Rice",
  "Maize",
  "Vegetables",
  "Pulses",
  "Litchi",
];

export const VEHICLE_TYPES = [
  { value: "tractor_trolley", label: "Tractor Trolley" },
  { value: "pickup_van", label: "Pickup Van" },
  { value: "mini_truck", label: "Mini Truck" },
  { value: "tempo", label: "Tempo" },
  { value: "truck", label: "Full Truck" },
];

export const ROLE_HOME_PATHS = {
  farmer: "/farmer/dashboard",
  transporter: "/transporter/dashboard",
  driver: "/driver/dashboard",
  admin: "/admin/dashboard",
};

export const STATUS_BADGE_MAP = {
  pending: "warning",
  confirmed: "info",
  assigned: "info",
  en_route_pickup: "info",
  loaded: "info",
  in_transit: "warning",
  arrived: "lime",
  arrived_mandi: "lime",
  completed: "success",
  cancelled: "danger",
  available: "success",
  booked: "warning",
  maintenance: "danger",
  inactive: "neutral",
  open: "success",
  full: "warning",
  closed: "danger",
  waiting: "warning",
  called: "lime",
  at_gate: "info",
  unloading: "info",
  no_show: "danger",
  forming: "info",
  matched: "lime",
  dispatched: "warning",
};
