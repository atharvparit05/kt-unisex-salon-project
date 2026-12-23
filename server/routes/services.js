
const express = require("express");
const router = express.Router();
const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// GET ALL SERVICES - Public
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM services ORDER BY id DESC"
    );

    return res.json({
      success: true,
      services: result.rows
    });

  } catch (error) {
    console.error("FETCH SERVICES ERROR:", {
      message: error.message,
      code: error.code,
      detail: error.detail,
      table: error.table,
      column: error.column
    });

    return res.status(500).json({
      success: false,
      message: "Unable to fetch services"
    });
  }
});

// ADD SERVICE - Admin Only
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, description, price, duration_minutes } = req.body;

    if (!name || price === undefined || duration_minutes === undefined) {
      return res.status(400).json({
        success: false,
        message: "Name, price and duration are required"
      });
    }

    const cleanName = String(name).trim();
    const servicePrice = Number(price);
    const duration = Number(duration_minutes);

    if (
      !cleanName ||
      !Number.isFinite(servicePrice) ||
      servicePrice < 0 ||
      !Number.isInteger(duration) ||
      duration <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid service details"
      });
    }

    const result = await pool.query(
      `INSERT INTO services
       (name, description, price, duration_minutes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        cleanName,
        description || "",
        servicePrice,
        duration
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Service added successfully",
      service: result.rows[0]
    });

  } catch (error) {
    console.error("ADD SERVICE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add service"
    });
  }
});

// UPDATE SERVICE - Admin Only
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, duration_minutes } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID"
      });
    }

    const cleanName = String(name || "").trim();
    const servicePrice = Number(price);
    const duration = Number(duration_minutes);

    if (
      !cleanName ||
      price === undefined ||
      !Number.isFinite(servicePrice) ||
      servicePrice < 0 ||
      duration_minutes === undefined ||
      !Number.isInteger(duration) ||
      duration <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid service details"
      });
    }

    const result = await pool.query(
      `UPDATE services
       SET name = $1,
           description = $2,
           price = $3,
           duration_minutes = $4
       WHERE id = $5
       RETURNING *`,
      [
        cleanName,
        description || "",
        servicePrice,
        duration,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found"
      });
    }

    return res.json({
      success: true,
      message: "Service updated successfully",
      service: result.rows[0]
    });

  } catch (error) {
    console.error("UPDATE SERVICE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update service"
    });
  }
});

// DELETE SERVICE - Admin Only
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID"
      });
    }

    const result = await pool.query(
      "DELETE FROM services WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found"
      });
    }

    return res.json({
      success: true,
      message: "Service deleted successfully"
    });

  } catch (error) {
    console.error("DELETE SERVICE ERROR:", error);

    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "This service has existing appointments and cannot be deleted."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to delete service"
    });
  }
});

module.exports = router;
