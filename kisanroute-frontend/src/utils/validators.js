export function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || "").trim());
}

export function isValidEmail(email) {
  if (!email) return true;
  return /^\S+@\S+\.\S+$/.test(String(email).trim());
}

export function formatVehicleType(type) {
  if (!type) return "Vehicle";
  return String(type)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
