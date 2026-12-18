
import { useLocation, useNavigate } from "react-router-dom";
import { FiBell, FiLogOut, FiUser } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const pageTitles = {
    "/": "Dashboard",
    "/patients": "Patients",
    "/appointments": "Appointments",
    "/doctors": "Doctors",
    "/consultations": "Consultations",
    "/admissions": "Admissions",
    "/beds": "Beds",
    "/billing": "Billing",
    "/discharges": "Discharges",
  };

  const handleLogout = async () => {
    try {
      // Backend logout will be connected here later.
      logout();
      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          {pageTitles[location.pathname] || "HIMS"}
        </h2>
        <p className="text-xs text-slate-400">
          Hospital Information Management System
        </p>
      </div>

      <div className="flex items-center gap-5">
        <button className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <FiBell size={20} />
        </button>

        <div className="flex items-center gap-3 border-l border-slate-200 pl-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <FiUser size={20} />
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user?.name || "Staff User"}
            </p>
            <p className="text-xs capitalize text-slate-400">
              {user?.role || "Staff"}
            </p>
          </div>

          <button
            onClick={handleLogout}
            title="Logout"
            className="ml-2 rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <FiLogOut size={19} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
