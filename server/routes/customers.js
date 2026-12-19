const express = require("express");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Get all customers
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.phone,
        c.email,
        c.created_at,
        COUNT(a.id)::INTEGER AS total_appointments
      FROM customers c
      LEFT JOIN appointments a
        ON a.customer_id = c.id
      GROUP BY
        c.id,
        c.name,
        c.phone,
        c.email,
        c.created_at
      ORDER BY c.id DESC
    `);

    res.json({
      success: true,
      customers: result.rows
    });

  } catch (error) {
    console.error("Customers fetch error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch customers"
    });
  }
});

module.exports = router;
