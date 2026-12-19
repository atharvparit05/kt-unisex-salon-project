
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authMiddleware = require("./middleware/authMiddleware");

// Routes
const authRoutes = require("./routes/auth");
const servicesRoutes = require("./routes/services");
const appointmentsRoutes = require("./routes/appointments");
const customersRoutes = require("./routes/customers");
const invoicesRoutes = require("./routes/invoices");
const messagesRoutes = require("./routes/messages");
const settingsRoutes = require("./routes/settings");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/services", servicesRoutes);
app.use("/api/appointments", appointmentsRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/invoices", invoicesRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/settings", settingsRoutes);

// Admin Profile
app.get("/api/admin/profile", authMiddleware, (req, res) => {
  res.json({
    success: true,
    admin: req.admin
  });
});

// Dashboard Stats
app.get("/api/admin/stats", authMiddleware, async (req, res, next) => {
  try {
    const db = require("./db");

    const result = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM appointments) AS total_bookings,
        (SELECT COUNT(*) FROM customers) AS total_customers,
        (
          SELECT COALESCE(SUM(total_amount), 0)
          FROM invoices
          WHERE payment_status = 'paid'
        ) AS total_revenue,
        (
          SELECT COUNT(*)
          FROM appointments
          WHERE status = 'pending'
        ) AS pending_bookings
    `);

    res.json({
      success: true,
      stats: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Dashboard Overview Details
app.get(
  "/api/admin/overview-details",
  authMiddleware,
  async (req, res, next) => {
    try {
      const db = require("./db");

      const revenue = await db.query(`
        SELECT
          TO_CHAR(
            DATE_TRUNC('month', created_at),
            'Mon'
          ) AS month,
          COALESCE(SUM(total_amount), 0) AS revenue
        FROM invoices
        WHERE payment_status = 'paid'
          AND created_at >= NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
      `);

      const appointments = await db.query(`
        SELECT
          a.id,
          c.name AS customer_name,
          s.name AS service_name,
          a.appointment_date,
          a.appointment_time,
          a.status
        FROM appointments a
        JOIN customers c ON a.customer_id = c.id
        JOIN services s ON a.service_id = s.id
        ORDER BY a.created_at DESC
        LIMIT 5
      `);

      res.json({
        success: true,
        monthlyRevenue: revenue.rows,
        recentAppointments: appointments.rows
      });
    } catch (error) {
      next(error);
    }
  }
);

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "KT Unisex Salon API is running"
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// Global Error Handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`KT Unisex Salon API running on port ${PORT}`);
});
