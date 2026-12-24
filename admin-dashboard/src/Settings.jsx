
import { useEffect, useState } from "react";

const API = "https://kt-unisex-salon-project.onrender.com/api";

const initialSettings = {
  salon_name: "KT Unisex Salon",
  salon_address: "",
  salon_phone: "",
  salon_email: "",
  salon_logo: "",
  opening_time: "07:00",
  closing_time: "21:00",
  weekly_holidays: ["Sunday"],
  slot_duration: 30,
  advance_booking_days: 7,
  booking_enabled: true,
  theme: "dark"
};

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

function Settings({ token, admin, onLogout }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [settings, setSettings] = useState(initialSettings);
  const [adminName, setAdminName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/settings`, {
        headers: authHeaders
      });

      const data = await response.json();

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Settings load failed");
      }

      const saved = data.settings || data.salon_settings || {};

      setSettings({
        ...initialSettings,
        ...saved,
        opening_time: saved.opening_time?.slice(0, 5) || "07:00",
        closing_time: saved.closing_time?.slice(0, 5) || "21:00",
        weekly_holidays: Array.isArray(saved.weekly_holidays)
          ? saved.weekly_holidays
          : initialSettings.weekly_holidays
      });

      const adminData = data.admin || admin || {};

      setAdminName(adminData.name || "");
      setUsername(adminData.username || "");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function updateSetting(name, value) {
    setSettings((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function showMessage(text) {
    setMessage(text);
    setError("");
  }

  function showError(text) {
    setError(text);
    setMessage("");
  }

  async function saveProfile(e) {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await fetch(`${API}/settings/profile`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ name: adminName })
      });

      const data = await response.json();

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed");
      }

      showMessage("Admin profile updated successfully!");
    } catch (err) {
      showError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveSettings(e) {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await fetch(`${API}/settings`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(settings)
      });

      const data = await response.json();

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Settings update failed");
      }

      showMessage("Settings saved successfully!");
    } catch (err) {
      showError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleHoliday(day) {
    const updated = settings.weekly_holidays.includes(day)
      ? settings.weekly_holidays.filter((item) => item !== day)
      : [...settings.weekly_holidays, day];

    updateSetting("weekly_holidays", updated);
  }

  async function changePassword(e) {
    e.preventDefault();

    if (passwordData.newPassword.length < 8) {
      showError("New password must be at least 8 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showError("New password and confirm password do not match.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API}/auth/change-password`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });

      const data = await response.json();

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Password update failed");
      }

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      showMessage("Password changed successfully!");
    } catch (err) {
      showError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function downloadBackup() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API}/settings/backup/export`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Backup download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "kt-salon-backup.json";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      showMessage("Backup downloaded successfully!");
    } catch (err) {
      showError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function applyTheme(theme) {
    updateSetting("theme", theme);
    document.body.classList.toggle("admin-light-theme", theme === "light");
  }

  const tabs = [
    { id: "profile", label: "Admin Profile", icon: "👤" },
    { id: "salon", label: "Salon Information", icon: "🏪" },
    { id: "hours", label: "Business Hours", icon: "🕒" },
    { id: "booking", label: "Booking Settings", icon: "📅" },
    { id: "security", label: "Security", icon: "🔐" },
    { id: "appearance", label: "Appearance", icon: "🎨" },
    { id: "backup", label: "Data & Backup", icon: "💾" }
  ];

  if (loading) {
    return <div className="settings-loading">Loading Settings...</div>;
  }

  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your salon and admin preferences.</p>
        </div>
      </div>

      {message && <div className="settings-success">{message}</div>}
      {error && <div className="settings-error">{error}</div>}

      <div className="settings-layout">
        <div className="settings-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`settings-tab ${
                activeTab === tab.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveTab(tab.id);
                setMessage("");
                setError("");
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="settings-content">

          {activeTab === "profile" && (
            <form className="settings-card" onSubmit={saveProfile}>
              <h2>Admin Profile</h2>
              <p>Manage your administrator account information.</p>

              <label>Admin Name</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Enter admin name"
                required
              />

              <label>Username</label>
              <input
                type="text"
                value={username}
                disabled
              />

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          )}

          {activeTab === "salon" && (
            <form className="settings-card" onSubmit={saveSettings}>
              <h2>Salon Information</h2>
              <p>Update your salon's basic information.</p>

              <label>Salon Name</label>
              <input
                value={settings.salon_name}
                onChange={(e) => updateSetting("salon_name", e.target.value)}
                required
              />

              <label>Salon Address</label>
              <textarea
                value={settings.salon_address}
                onChange={(e) => updateSetting("salon_address", e.target.value)}
                placeholder="Enter salon address"
              />

              <label>Phone Number</label>
              <input
                type="tel"
                value={settings.salon_phone}
                onChange={(e) => updateSetting("salon_phone", e.target.value)}
              />

              <label>Email Address</label>
              <input
                type="email"
                value={settings.salon_email}
                onChange={(e) => updateSetting("salon_email", e.target.value)}
              />

              <label>Salon Logo URL</label>
              <input
                type="url"
                value={settings.salon_logo}
                onChange={(e) => updateSetting("salon_logo", e.target.value)}
                placeholder="https://example.com/logo.png"
              />

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Salon Information"}
              </button>
            </form>
          )}

          {activeTab === "hours" && (
            <form className="settings-card" onSubmit={saveSettings}>
              <h2>Business Hours</h2>
              <p>Set your salon's working hours and weekly holidays.</p>

              <div className="settings-two-columns">
                <div>
                  <label>Opening Time</label>
                  <input
                    type="time"
                    value={settings.opening_time}
                    onChange={(e) => updateSetting("opening_time", e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label>Closing Time</label>
                  <input
                    type="time"
                    value={settings.closing_time}
                    onChange={(e) => updateSetting("closing_time", e.target.value)}
                    required
                  />
                </div>
              </div>

              <label>Weekly Holidays</label>
              <div className="holiday-list">
                {days.map((day) => (
                  <label className="holiday-option" key={day}>
                    <input
                      type="checkbox"
                      checked={settings.weekly_holidays.includes(day)}
                      onChange={() => toggleHoliday(day)}
                    />
                    {day}
                  </label>
                ))}
              </div>

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Business Hours"}
              </button>
            </form>
          )}

          {activeTab === "booking" && (
            <form className="settings-card" onSubmit={saveSettings}>
              <h2>Booking Settings</h2>
              <p>Manage online appointment booking rules.</p>

              <label>Appointment Slot Duration</label>
              <select
                value={settings.slot_duration}
                onChange={(e) => updateSetting("slot_duration", Number(e.target.value))}
              >
                <option value={15}>15 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
                <option value={60}>60 Minutes</option>
                <option value={90}>90 Minutes</option>
                <option value={120}>120 Minutes</option>
              </select>

              <label>Advance Booking Days</label>
              <input
                type="number"
                min="1"
                max="30"
                value={settings.advance_booking_days}
                onChange={(e) => updateSetting("advance_booking_days", Number(e.target.value))}
                required
              />

              <div className="settings-toggle-row">
                <div>
                  <strong>Online Booking</strong>
                  <p>Allow customers to book appointments online.</p>
                </div>

                <input
                  type="checkbox"
                  checked={settings.booking_enabled}
                  onChange={(e) => updateSetting("booking_enabled", e.target.checked)}
                />
              </div>

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Booking Settings"}
              </button>
            </form>
          )}

          {activeTab === "security" && (
            <form className="settings-card" onSubmit={changePassword}>
              <h2>Security</h2>
              <p>Change your administrator password.</p>

              <label>Current Password</label>
              <input
                type="password"
                autoComplete="current-password"
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    currentPassword: e.target.value
                  })
                }
                required
              />

              <label>New Password</label>
              <input
                type="password"
                autoComplete="new-password"
                value={passwordData.newPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    newPassword: e.target.value
                  })
                }
                minLength="8"
                required
              />

              <label>Confirm New Password</label>
              <input
                type="password"
                autoComplete="new-password"
                value={passwordData.confirmPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    confirmPassword: e.target.value
                  })
                }
                required
              />

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Updating..." : "Change Password"}
              </button>
            </form>
          )}

          {activeTab === "appearance" && (
            <form className="settings-card" onSubmit={saveSettings}>
              <h2>Appearance</h2>
              <p>Choose your preferred admin dashboard theme.</p>

              <div className="theme-options">
                <button
                  type="button"
                  className={`theme-choice ${
                    settings.theme === "dark" ? "selected" : ""
                  }`}
                  onClick={() => applyTheme("dark")}
                >
                  <span className="theme-preview dark-preview">Aa</span>
                  <strong>Dark Theme</strong>
                  <small>Black and gold appearance</small>
                </button>

                <button
                  type="button"
                  className={`theme-choice ${
                    settings.theme === "light" ? "selected" : ""
                  }`}
                  onClick={() => applyTheme("light")}
                >
                  <span className="theme-preview light-preview">Aa</span>
                  <strong>Light Theme</strong>
                  <small>Light background appearance</small>
                </button>
              </div>

              <button className="settings-save-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Appearance"}
              </button>
            </form>
          )}

          {activeTab === "backup" && (
            <div className="settings-card">
              <h2>Data & Backup</h2>
              <p>Export your salon database records as a JSON file.</p>

              <div className="backup-info">
                <h3>Database Backup</h3>
                <p>
                  Your backup contains customer details, services,
                  appointments, invoices and contact messages.
                </p>
              </div>

              <button
                className="settings-save-btn"
                onClick={downloadBackup}
                disabled={saving}
              >
                {saving ? "Preparing..." : "Download Database Backup"}
              </button>

              <p className="settings-warning">
                Keep downloaded backup files secure. They contain private
                customer information.
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default Settings;
