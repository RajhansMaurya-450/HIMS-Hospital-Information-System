
import { useEffect, useState } from "react";
import api from "../services/api";

import {
  FiUsers,
  FiUserCheck,
  FiCalendar,
  FiActivity,
  FiLayers,
  FiCreditCard,
  FiDollarSign,
  FiHome,
  FiTrendingUp,
  FiRefreshCw,
} from "react-icons/fi";

const colorStyles = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  orange: "bg-orange-50 text-orange-600",
  green: "bg-green-50 text-green-600",
  cyan: "bg-cyan-50 text-cyan-600",
  red: "bg-red-50 text-red-600",
  emerald: "bg-emerald-50 text-emerald-600",
  indigo: "bg-indigo-50 text-indigo-600",
};

const formatCurrency = (amount = 0) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    todayAppointments: 0,
    activeAdmissions: 0,
    totalBeds: 0,
    availableBeds: 0,
    occupiedBeds: 0,
    pendingBills: 0,
    totalRevenue: 0,
    pendingAmount: 0,
  });

  const [appointments, setAppointments] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/stats");
      const data = response.data.data;

      setStats(data);
      setAppointments(data.recentAppointments || []);
      setAdmissions(data.recentAdmissions || []);
    } catch (error) {
      console.error("Dashboard API Error:", error);
      setError(
        error.response?.data?.message ||
          "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const statCards = [
    {
      title: "Total Patients",
      value: stats.totalPatients,
      description: "Registered active patients",
      icon: FiUsers,
      color: "blue",
    },
    {
      title: "Total Doctors",
      value: stats.totalDoctors,
      description: "Active doctors",
      icon: FiUserCheck,
      color: "purple",
    },
    {
      title: "Today's Appointments",
      value: stats.todayAppointments,
      description: "Scheduled appointments",
      icon: FiCalendar,
      color: "orange",
    },
    {
      title: "Active Admissions",
      value: stats.activeAdmissions,
      description: "Currently admitted",
      icon: FiActivity,
      color: "green",
    },
    {
      title: "Total Beds",
      value: stats.totalBeds,
      description: "Hospital bed capacity",
      icon: FiHome,
      color: "indigo",
    },
    {
      title: "Available Beds",
      value: stats.availableBeds,
      description: "Ready for allocation",
      icon: FiLayers,
      color: "cyan",
    },
    {
      title: "Occupied Beds",
      value: stats.occupiedBeds,
      description: "Currently occupied",
      icon: FiActivity,
      color: "red",
    },
    {
      title: "Pending Bills",
      value: stats.pendingBills,
      description: "Awaiting payment",
      icon: FiCreditCard,
      color: "emerald",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Welcome Section */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Hospital Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your hospital's activities and performance.
          </p>
        </div>

        <button
          onClick={fetchDashboardStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <FiRefreshCw className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <span>{error}</span>
          <button
            onClick={fetchDashboardStats}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-3xl font-bold text-slate-800">
                    {loading ? "..." : stat.value ?? 0}
                  </h2>
                </div>

                <div className={`rounded-xl p-3 ${colorStyles[stat.color]}`}>
                  <Icon size={23} />
                </div>
              </div>

              <p className="mt-4 text-xs text-slate-400">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Financial Overview */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-800">
          Financial Overview
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Revenue
                </p>

                <h2 className="mt-3 text-2xl font-bold text-emerald-600">
                  {loading ? "..." : formatCurrency(stats.totalRevenue)}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Total payments received
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <FiTrendingUp size={25} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Pending Amount
                </p>

                <h2 className="mt-3 text-2xl font-bold text-red-600">
                  {loading ? "..." : formatCurrency(stats.pendingAmount)}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Outstanding payment balance
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <FiDollarSign size={25} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bed Overview */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-800">
          Bed Availability Overview
        </h2>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Bed Occupancy
            </p>
            <h3 className="mt-1 text-2xl font-bold text-slate-800">
              {loading
                ? "..."
                : `${stats.totalBeds
                    ? Math.round(
                        (stats.occupiedBeds / stats.totalBeds) * 100
                      )
                    : 0}%`}
            </h3>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              Available: {loading ? "..." : stats.availableBeds}
            </span>

            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-3 w-3 rounded-full bg-blue-500" />
              Occupied: {loading ? "..." : stats.occupiedBeds}
            </span>
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-500"
            style={{
              width: `${
                stats.totalBeds
                  ? Math.min(
                      (stats.occupiedBeds / stats.totalBeds) * 100,
                      100
                    )
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Recent Appointments */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800">
            Recent Appointments
          </h3>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading appointments...
            </p>
          ) : appointments.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No recent appointments to display.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {appointments.map((appointment) => (
                <div
                  key={appointment._id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0"
                >
                  <div>
                    <p className="font-semibold text-slate-700">
                      {appointment.patient?.name || "Unknown Patient"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Dr. {appointment.doctor?.name || "Unknown Doctor"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {appointment.department || "N/A"} ·{" "}
                      {formatDate(appointment.date)} · {appointment.time}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                    {appointment.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Admissions */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800">
            Recent Admissions
          </h3>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Loading admissions...
            </p>
          ) : admissions.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No recent admissions to display.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {admissions.map((admission) => (
                <div
                  key={admission._id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0"
                >
                  <div>
                    <p className="font-semibold text-slate-700">
                      {admission.patient?.name || "Unknown Patient"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Dr. {admission.doctor?.name || "Unknown Doctor"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Bed: {admission.bed?.bedNumber || "N/A"} ·{" "}
                      {formatDate(admission.admissionDate)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      admission.status === "Admitted"
                        ? "bg-green-50 text-green-600"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {admission.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
