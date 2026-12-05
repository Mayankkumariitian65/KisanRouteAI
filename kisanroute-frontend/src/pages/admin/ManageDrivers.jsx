import { UserRoleDirectory } from "./ManageFarmers";

export function ManageDrivers() {
  return (
    <UserRoleDirectory
      role="driver"
      title="Manage Drivers"
      subtitle="View registered drivers and account status."
    />
  );
}

export default ManageDrivers;
