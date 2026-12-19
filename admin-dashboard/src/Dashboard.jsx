
import { useEffect, useState } from "react";

import Appointments from "./Appointments";
import Customers from "./Customers";
import Services from "./Services";
import Messages from "./Messages";
import Settings from "./Settings";

const API = "http://localhost:5000/api";

function Dashboard({ token, admin, onLogout }) {
  const [activePage, setActivePage] = useState("overview");
  const [stats, setStats] = useState({
    total_bookings: 0,
    total_customers: 0,
    total_revenue: 0,
    pending_bookings: 0
  });

  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminProfile, setAdminProfile] = useState(admin || {});

  const headers = {
    Authorization: `Bearer ${token}`
  };

  useEffect(() => {
    verifyAdmin();
    fetchDashboardData();
  }, []);

  async function verifyAdmin() {
    try {
      const response = await fetch(`${API}/admin/profile`, {
        headers
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Admin verification failed");
      }

      const data = await response.json();

      setAdminProfile(data.admin || admin || {});
    } catch (error) {
      console.error("Admin verification:", error);
    }
  }

  async function fetchDashboardData() {
    try {
      setLoading(true);

      const [statsResponse, overviewResponse] = await Promise.all([
        fetch(`${API}/admin/stats`, { headers }),
        fetch(`${API}/admin/overview-details`, { headers })
      ]);

      if (
        statsResponse.status === 401 ||
        overviewResponse.status === 401
      ) {
        onLogout();
        return;
      }

      if (!statsResponse.ok || !overviewResponse.ok) {
        throw new Error("Unable to load dashboard data");
      }

      const statsData = await statsResponse.json();
      const overviewData = await overviewResponse.json();

      setStats(statsData.stats || {});

      setMonthlyRevenue(
        overviewData.monthlyRevenue || []
      );

      setRecentAppointments(
        overviewData.recentAppointments || []
      );
    } catch (error) {
      console.error("Dashboard error:", error);
    } finally {
      setLoading(false);
    }
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  }

  function formatDate(date) {
    if (!date) return "-";

    const dateValue = new Date(date);

    if (Number.isNaN(dateValue.getTime())) {
      return String(date);
    }

    return dateValue.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function renderOverview() {
    return (
      <>
        <div className="page-header">
          <div>
            <h1>Dashboard Overview</h1>
            <p>Welcome to KT Unisex Salon Admin Dashboard.</p>
          </div>

          <button
            className="settings-save-btn"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📅</div>
            <div>
              <p>Total Bookings</p>
              <h2>{stats.total_bookings || 0}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div>
              <p>Total Customers</p>
              <h2>{stats.total_customers || 0}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div>
              <p>Total Revenue</p>
              <h2>{formatCurrency(stats.total_revenue)}</h2>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⏳</div>
            <div>
              <p>Pending Bookings</p>
              <h2>{stats.pending_bookings || 0}</h2>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-panel">
            <h2>Monthly Revenue</h2>

            {monthlyRevenue.length === 0 ? (
              <p className="empty-message">
                No revenue data available.
              </p>
            ) : (
              <div className="revenue-list">
                {monthlyRevenue.map((item, index) => (
                  <div className="revenue-item" key={index}>
                    <span>{item.month}</span>

                    <div className="revenue-bar-container">
                      <div
                        className="revenue-bar"
                        style={{
                          width: `${
                            Math.max(
                              2,
                              (Number(item.revenue) /
                                Math.max(
                                  ...monthlyRevenue.map(
                                    (entry) =>
                                      Number(entry.revenue || 0)
                                  ),
                                  1
                                )) *
                                100
                            )
                          }%`
                        }}
                      />
                    </div>

                    <strong>
                      {formatCurrency(item.revenue)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="dashboard-panel">
            <h2>Recent Appointments</h2>

            {recentAppointments.length === 0 ? (
              <p className="empty-message">
                No appointments available.
              </p>
            ) : (
              <div className="recent-appointments">
                {recentAppointments.map((appointment) => (
                  <div
                    className="recent-appointment-item"
                    key={appointment.id}
                  >
                    <div>
                      <strong>{appointment.customer_name}</strong>
                      <p>{appointment.service_name}</p>
                      <small>
                        {formatDate(appointment.appointment_date)}
                        {" · "}
                        {String(appointment.appointment_time).slice(0, 5)}
                      </small>
                    </div>

                    <span
                      className={`status-badge ${String(
                        appointment.status || ""
                      ).toLowerCase()}`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  function renderContent() {
    switch (activePage) {
      case "appointments":
        return (
          <Appointments
            token={token}
            onLogout={onLogout}
          />
        );

      case "customers":
        return (
          <Customers
            token={token}
            onLogout={onLogout}
          />
        );

      case "services":
        return (
          <Services
            token={token}
            onLogout={onLogout}
          />
        );

      case "messages":
        return (
          <Messages
            token={token}
            onLogout={onLogout}
          />
        );

      case "settings":
        return (
          <Settings
            token={token}
            admin={adminProfile}
            onLogout={onLogout}
          />
        );

      case "overview":
      default:
        return renderOverview();
    }
  }

  const navigation = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "appointments", label: "Appointments", icon: "📅" },
    { id: "customers", label: "Customers", icon: "👥" },
    { id: "services", label: "Services", icon: "✂️" },
    { id: "messages", label: "Messages", icon: "✉️" },
    { id: "settings", label: "Settings", icon: "⚙️" }
  ];

  return (
    <div className="dashboard-layout">

      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">KT</div>

          <div>
            <h2>KT UNISEX</h2>
            <span>SALON ADMIN</span>
          </div>
        </div>

        <div className="sidebar-menu">
          <p className="sidebar-heading">MAIN MENU</p>

          {navigation.map((item) => (
            <button
              key={item.id}
              className={`sidebar-link ${
                activePage === item.id ? "active" : ""
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-admin">
            <div className="admin-avatar">
              {(adminProfile.name || adminProfile.username || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                {adminProfile.name ||
                  adminProfile.username ||
                  "Administrator"}
              </strong>
              <small>Administrator</small>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={onLogout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-label">KT UNISEX SALON</span>
          </div>

          <div className="topbar-right">
            <span className="admin-welcome">
              Welcome,{" "}
              {adminProfile.name ||
                adminProfile.username ||
                "Admin"}
            </span>

            <div className="topbar-avatar">
              {(adminProfile.name || adminProfile.username || "A")
                .charAt(0)
                .toUpperCase()}
            </div>
          </div>
        </header>

        <div className="dashboard-main">
          {loading && activePage === "overview" ? (
            <div className="dashboard-loading">
              Loading dashboard...
            </div>
          ) : (
            renderContent()
          )}
        </div>

        <footer className="dashboard-footer">
          © {new Date().getFullYear()} KT Unisex Salon. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
