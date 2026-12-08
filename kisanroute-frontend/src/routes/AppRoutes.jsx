import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Loader from "../components/common/Loader";
import DashboardLayout from "../components/layout/DashboardLayout";
import PublicLayout from "../components/layout/PublicLayout";
import { useAuth } from "../hooks/useAuth";
import { ROLE_HOME_PATHS } from "../utils/constants";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";

const Home = lazy(() => import("../pages/public/Home"));
const Features = lazy(() => import("../pages/public/Features"));
const HowItWorks = lazy(() => import("../pages/public/HowItWorks"));
const About = lazy(() => import("../pages/public/About"));
const Contact = lazy(() => import("../pages/public/Contact"));
const NotFound = lazy(() => import("../pages/public/NotFound"));

const Login = lazy(() => import("../pages/auth/Login"));
const Register = lazy(() => import("../pages/auth/Register"));

const FarmerDashboard = lazy(() => import("../pages/farmer/Dashboard"));
const BookTransport = lazy(() => import("../pages/farmer/BookTransport"));
const BulkTransport = lazy(() => import("../pages/farmer/BulkTransport"));
const BookSlot = lazy(() => import("../pages/farmer/BookSlot"));
const AvailableVehicles = lazy(() => import("../pages/farmer/AvailableVehicles"));
const LiveQueue = lazy(() => import("../pages/farmer/LiveQueue"));
const MyBookings = lazy(() => import("../pages/farmer/MyBookings"));
const TrackVehicle = lazy(() => import("../pages/farmer/TrackVehicle"));
const Notifications = lazy(() => import("../pages/farmer/Notifications"));
const Profile = lazy(() => import("../pages/farmer/Profile"));

const TransporterDashboard = lazy(() => import("../pages/transporter/Dashboard"));
const TransporterVehicles = lazy(() => import("../pages/transporter/Vehicles"));
const TransporterRequests = lazy(() => import("../pages/transporter/Requests"));
const TransporterDrivers = lazy(() => import("../pages/transporter/Drivers"));
const TripHistory = lazy(() => import("../pages/transporter/TripHistory"));

const DriverDashboard = lazy(() => import("../pages/driver/Dashboard"));
const AssignedTrips = lazy(() => import("../pages/driver/AssignedTrips"));
const TripDetails = lazy(() => import("../pages/driver/TripDetails"));

const AdminDashboard = lazy(() => import("../pages/admin/Dashboard"));
const Analytics = lazy(() => import("../pages/admin/Analytics"));
const ManageMandis = lazy(() => import("../pages/admin/ManageMandis"));
const ManageSlots = lazy(() => import("../pages/admin/ManageSlots"));
const QueueManagement = lazy(() => import("../pages/admin/QueueManagement"));
const ManageBookings = lazy(() => import("../pages/admin/ManageBookings"));
const ManageVehicles = lazy(() => import("../pages/admin/ManageVehicles"));
const ManageFarmers = lazy(() => import("../pages/admin/ManageFarmers"));
const ManageTransporters = lazy(() => import("../pages/admin/ManageTransporters"));
const ManageDrivers = lazy(() => import("../pages/admin/ManageDrivers"));
const AiAssistant = lazy(() => import("../pages/common/AiAssistant"));

function DashboardRedirect() {
  const { user } = useAuth();
  const target = user ? ROLE_HOME_PATHS[user.role] || "/farmer/dashboard" : "/login";
  return <Navigate to={target} replace />;
}

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="container section">
          <Loader rows={4} />
        </div>
      }
    >
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/booking" element={<Navigate to="/farmer/book-transport" replace />} />
          <Route path="/bulk-booking" element={<Navigate to="/farmer/bulk-transport" replace />} />
          <Route path="/queue" element={<Navigate to="/farmer/live-queue" replace />} />
          <Route path="/slots" element={<Navigate to="/farmer/book-slot" replace />} />
          <Route path="/vehicles" element={<Navigate to="/farmer/vehicles" replace />} />
          <Route path="/notifications" element={<Navigate to="/farmer/notifications" replace />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

          <Route element={<RoleRoute allowedRoles={["farmer"]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
              <Route path="/farmer/book-transport" element={<BookTransport />} />
              <Route path="/farmer/bulk-transport" element={<BulkTransport />} />
              <Route path="/farmer/book-slot" element={<BookSlot />} />
              <Route path="/farmer/vehicles" element={<AvailableVehicles />} />
              <Route path="/farmer/live-queue" element={<LiveQueue />} />
              <Route path="/farmer/bookings" element={<MyBookings />} />
              <Route path="/farmer/track" element={<TrackVehicle />} />
              <Route path="/farmer/notifications" element={<Notifications />} />
              <Route path="/farmer/assistant" element={<AiAssistant />} />
              <Route path="/farmer/profile" element={<Profile />} />
            </Route>
          </Route>

          <Route element={<RoleRoute allowedRoles={["transporter"]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/transporter/dashboard" element={<TransporterDashboard />} />
              <Route path="/transporter/vehicles" element={<TransporterVehicles />} />
              <Route path="/transporter/requests" element={<TransporterRequests />} />
              <Route path="/transporter/drivers" element={<TransporterDrivers />} />
              <Route path="/transporter/trips" element={<TripHistory />} />
              <Route path="/transporter/assistant" element={<AiAssistant />} />
            </Route>
          </Route>

          <Route element={<RoleRoute allowedRoles={["driver"]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/driver/dashboard" element={<DriverDashboard />} />
              <Route path="/driver/trips" element={<AssignedTrips />} />
              <Route path="/driver/trips/:id" element={<TripDetails />} />
              <Route path="/driver/assistant" element={<AiAssistant />} />
            </Route>
          </Route>

          <Route element={<RoleRoute allowedRoles={["admin"]} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/analytics" element={<Analytics />} />
              <Route path="/admin/assistant" element={<AiAssistant />} />
              <Route path="/admin/mandis" element={<ManageMandis />} />
              <Route path="/admin/slots" element={<ManageSlots />} />
              <Route path="/admin/queue" element={<QueueManagement />} />
              <Route path="/admin/bookings" element={<ManageBookings />} />
              <Route path="/admin/vehicles" element={<ManageVehicles />} />
              <Route path="/admin/farmers" element={<ManageFarmers />} />
              <Route path="/admin/transporters" element={<ManageTransporters />} />
              <Route path="/admin/drivers" element={<ManageDrivers />} />
            </Route>
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
