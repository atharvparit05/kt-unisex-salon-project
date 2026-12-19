
const express = require("express");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Customer sends a message
router.post("/", async (req, res) => {
  try {
    const { name, phone, email, message } = req.body;

    if (!name?.trim() || !phone?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, mobile number and message are required"
      });
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit mobile number"
      });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address"
      });
    }

    const result = await pool.query(
      `INSERT INTO messages (name, phone, email, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, phone, email, message, is_read, created_at`,
      [
        name.trim(),
        phone.trim(),
        email?.trim() || null,
        message.trim()
      ]
    );

    res.status(201).json({
      success: true,
      message: "Your message has been sent successfully",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Send message error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to send message"
    });
  }
});

// Admin gets all messages
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM messages
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      messages: result.rows
    });

  } catch (error) {
    console.error("Fetch messages error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch messages"
    });
  }
});

// Admin marks a message as read
router.patch("/:id/read", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID"
      });
    }

    const result = await pool.query(
      `UPDATE messages
       SET is_read = TRUE
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    res.json({
      success: true,
      message: "Message marked as read",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Update message error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update message"
    });
  }
});

module.exports = router;
