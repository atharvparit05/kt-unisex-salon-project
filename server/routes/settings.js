
const express = require("express");
const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// All settings routes require admin login
router.use(authMiddleware);

// GET all salon settings and admin profile
router.get("/", async (req, res) => {
  try {
    const [settingsResult, adminResult] = await Promise.all([
      pool.query("SELECT * FROM salon_settings WHERE id = 1"),
      pool.query(
        "SELECT id, username, name FROM admin_users WHERE id = $1",
        [req.admin.id]
      )
    ]);

    if (!adminResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Admin not found"
      });
    }

    res.json({
      success: true,
      settings: settingsResult.rows[0],
      admin: adminResult.rows[0]
    });

  } catch (error) {
    console.error("Settings fetch error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch settings"
    });
  }
});

// UPDATE admin profile
router.patch("/profile", async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Admin name is required"
      });
    }

    const result = await pool.query(
      `UPDATE admin_users
       SET name = $1
       WHERE id = $2
       RETURNING id, username, name`,
      [name.trim(), req.admin.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Admin not found"
      });
    }

    res.json({
      success: true,
      message: "Admin profile updated",
      admin: result.rows[0]
    });

  } catch (error) {
    console.error("Profile update error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to update admin profile"
    });
  }
});

// UPDATE salon settings
router.put("/", async (req, res) => {
  try {
    const {
      salon_name,
      salon_address,
      salon_phone,
      salon_email,
      salon_logo,
      opening_time,
      closing_time,
      weekly_holidays,
      slot_duration,
      advance_booking_days,
      booking_enabled,
      theme
    } = req.body;

    if (!salon_name || !salon_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Salon name is required"
      });
    }

    if (
      !/^\d{2}:\d{2}(:\d{2})?$/.test(opening_time || "") ||
      !/^\d{2}:\d{2}(:\d{2})?$/.test(closing_time || "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid business hours"
      });
    }

    if (opening_time >= closing_time) {
      return res.status(400).json({
        success: false,
        message: "Closing time must be later than opening time"
      });
    }

    if (
      !Array.isArray(weekly_holidays) ||
      weekly_holidays.some(day =>
        !["Monday", "Tuesday", "Wednesday", "Thursday",
          "Friday", "Saturday", "Sunday"].includes(day)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid weekly holidays"
      });
    }

    if (
      !Number.isInteger(Number(slot_duration)) ||
      Number(slot_duration) < 15 ||
      Number(slot_duration) > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Slot duration must be between 15 and 120 minutes"
      });
    }

    if (
      !Number.isInteger(Number(advance_booking_days)) ||
      Number(advance_booking_days) < 1 ||
      Number(advance_booking_days) > 30
    ) {
      return res.status(400).json({
        success: false,
        message: "Advance booking days must be between 1 and 30"
      });
    }

    if (typeof booking_enabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid booking availability setting"
      });
    }

    if (!["dark", "light"].includes(theme)) {
      return res.status(400).json({
        success: false,
        message: "Invalid theme"
      });
    }

    const result = await pool.query(
      `UPDATE salon_settings SET
        salon_name = $1,
        salon_address = $2,
        salon_phone = $3,
        salon_email = $4,
        salon_logo = $5,
        opening_time = $6,
        closing_time = $7,
        weekly_holidays = $8,
        slot_duration = $9,
        advance_booking_days = $10,
        booking_enabled = $11,
        theme = $12,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [
        salon_name.trim(),
        salon_address || "",
        salon_phone || "",
        salon_email || "",
        salon_logo || "",
        opening_time,
        closing_time,
        JSON.stringify(weekly_holidays),
        Number(slot_duration),
        Number(advance_booking_days),
        booking_enabled,
        theme
      ]
    );

    res.json({
      success: true,
      message: "Salon settings updated successfully",
      settings: result.rows[0]
    });

  } catch (error) {
    console.error("Settings update error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to update salon settings"
    });
  }
});

// Export selected salon data as JSON backup
router.get("/backup/export", async (req, res) => {
  try {
    const tables = [
      "customers",
      "services",
      "appointments",
      "invoices",
      "messages"
    ];

    const backup = {
      exported_at: new Date().toISOString(),
      exported_by: req.admin.username,
      data: {}
    };

    for (const table of tables) {
      const result = await pool.query(
        `SELECT * FROM ${table} ORDER BY id ASC`
      );

      backup.data[table] = result.rows;
    }

    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="kt-salon-backup.json"'
    );

    res.json(backup);

  } catch (error) {
    console.error("Backup export error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to export backup"
    });
  }
});

module.exports = router;
