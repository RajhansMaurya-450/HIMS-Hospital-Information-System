
import {
  FiGrid,
  FiUsers,
  FiCalendar,
  FiUserCheck,
  FiActivity,
  FiLayers,
  FiCreditCard,
  FiClipboard,
  FiSettings,
} from "react-icons/fi";

import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const menuItems = [
  {
    name: "Dashboard",
    path: "/",
    icon: FiGrid,
    roles: ["admin", "reception"],
  },
  {
    name: "Patients",
    path: "/patients",
    icon: FiUsers,
    roles: ["admin", "reception"],
  },
  {
    name: "Appointments",
    path: "/appointments",
    icon: FiCalendar,
    roles: ["admin", "reception"],
  },
  {
    name: "Doctors",
    path: "/doctors",
    icon: FiUserCheck,
    roles: ["admin", "reception"],
  },
  {
    name: "Consultations",
    path: "/consultations",
    icon: FiActivity,
    roles: ["admin"],
  },
  {
    name: "Admissions",
    path: "/admissions",
    icon: FiLayers,
    roles: ["admin", "reception"],
  },
  {
    name: "Beds",
    path: "/beds",
    icon: FiGrid,
    roles: ["admin", "reception"],
  },
  {
    name: "Billing",
    path: "/billing",
    icon: FiCreditCard,
    roles: ["admin", "reception"],
  },
  {
    name: "Discharges",
    path: "/discharges",
    icon: FiClipboard,
    roles: ["admin", "reception"],
  },
];

const Sidebar = () => {
  const { user } = useAuth();

  const userRole = user?.role?.toLowerCase();

  const filteredMenuItems = menuItems.filter((item) =>
    item.roles.includes(userRole)
  );

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-slate-200 bg-white">

      {/* Logo */}
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
        <div className="rounded-xl bg-blue-600 p-2.5 text-white">
          <FiActivity size={24} />
        </div>

        <div>
          <h1 className="text-xl font-bold text-slate-800">HIMS</h1>
          <p className="text-xs text-slate-400">Hospital Management</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Main Menu
        </p>

        {filteredMenuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* User Role */}
      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-xl p-3 text-slate-500">
          <FiSettings size={19} />
          <div>
            <p className="text-sm font-medium text-slate-700">
              {user?.name || "User"}
            </p>
            <p className="text-xs capitalize text-slate-400">
              {userRole || "Unknown Role"}
            </p>
          </div>
        </div>
      </div>

    </aside>
  );
};

export default Sidebar;
