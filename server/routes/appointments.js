
const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// ==========================================
// GET SALON SETTINGS
// ==========================================

async function getSalonSettings(db = pool) {
  const result = await db.query(
    `SELECT
       opening_time,
       closing_time,
       weekly_holidays,
       slot_duration,
       advance_booking_days,
       booking_enabled
     FROM salon_settings
     WHERE id = 1`
  );

  if (result.rows.length === 0) {
    throw new Error("Salon settings not found.");
  }

  return result.rows[0];
}

// ==========================================
// DATE FUNCTIONS
// ==========================================

function getTodayIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = {};
  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
}

function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

function getWeekday(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
  ][date.getUTCDay()];
}

// ==========================================
// TIME FUNCTIONS
// ==========================================

function normalizeTime(time) {
  return String(time).slice(0, 5);
}

function timeToMinutes(time) {
  const [hours, minutes] = normalizeTime(time).split(":").map(Number);
  return hours * 60 + minutes;
}

function isValidTimeFormat(time) {
  return (
    typeof time === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  );
}

// ==========================================
// BOOKING DATE VALIDATION
// ==========================================

function isBookingDateAllowed(date, settings) {
  const today = getTodayIndia();
  const firstDate = addDays(today, 1);
  const lastDate = addDays(
    today,
    Number(settings.advance_booking_days)
  );

  return date >= firstDate && date <= lastDate;
}

// ==========================================
// WEEKLY HOLIDAYS
// ==========================================

function getWeeklyHolidays(settings) {
  let holidays = settings.weekly_holidays || [];

  if (typeof holidays === "string") {
    try {
      holidays = JSON.parse(holidays);
    } catch {
      holidays = [];
    }
  }

  return Array.isArray(holidays) ? holidays : [];
}

function isWeeklyHoliday(date, settings) {
  const holidays = getWeeklyHolidays(settings);
  const weekday = getWeekday(date);

  return holidays.some(
    (day) => String(day).toLowerCase() === weekday.toLowerCase()
  );
}

// ==========================================
// GENERATE DYNAMIC TIME SLOTS
// ==========================================

function generateSlots(settings) {
  const slots = [];

  const openingMinutes = timeToMinutes(settings.opening_time);
  const closingMinutes = timeToMinutes(settings.closing_time);
  const slotDuration = Number(settings.slot_duration);

  if (
    !Number.isFinite(slotDuration) ||
    slotDuration <= 0 ||
    openingMinutes >= closingMinutes
  ) {
    return slots;
  }

  for (
    let current = openingMinutes;
    current + slotDuration <= closingMinutes;
    current += slotDuration
  ) {
    const hours = Math.floor(current / 60);
    const minutes = current % 60;

    const time =
      String(hours).padStart(2, "0") +
      ":" +
      String(minutes).padStart(2, "0");

    slots.push(time);
  }

  return slots;
}

// ==========================================
// PUBLIC: CUSTOMER BOOKING SETTINGS
// GET /api/appointments/booking-settings
// ==========================================

router.get("/booking-settings", async (req, res) => {
  try {
    const settings = await getSalonSettings();

    res.json({
      success: true,
      settings: {
        openingTime: normalizeTime(settings.opening_time),
        closingTime: normalizeTime(settings.closing_time),
        weeklyHolidays: getWeeklyHolidays(settings),
        slotDuration: Number(settings.slot_duration),
        advanceBookingDays: Number(settings.advance_booking_days),
        bookingEnabled: settings.booking_enabled
      }
    });
  } catch (error) {
    console.error("Booking settings error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load booking settings."
    });
  }
});

// ==========================================
// PUBLIC: GET AVAILABLE SLOTS
// GET /api/appointments/available-slots?date=YYYY-MM-DD
// ==========================================

router.get("/available-slots", async (req, res) => {
  try {
    const { date } = req.query;

    if (!date || !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date."
      });
    }

    const settings = await getSalonSettings();

    if (!settings.booking_enabled) {
      return res.status(403).json({
        success: false,
        message: "Online appointment booking is currently closed."
      });
    }

    if (!isBookingDateAllowed(date, settings)) {
      return res.status(400).json({
        success: false,
        message: `You can book appointments only for the next ${settings.advance_booking_days} days.`
      });
    }

    if (isWeeklyHoliday(date, settings)) {
      return res.json({
        success: true,
        date,
        holiday: true,
        message: "Salon is closed on this day.",
        slots: []
      });
    }

    const validSlots = generateSlots(settings);

    const result = await pool.query(
      `SELECT appointment_time
       FROM appointments
       WHERE appointment_date = $1
       AND status <> 'cancelled'`,
      [date]
    );

    const bookedTimes = result.rows.map((row) =>
      normalizeTime(row.appointment_time)
    );

    const slots = validSlots.map((time) => ({
      time,
      available: !bookedTimes.includes(time)
    }));

    res.json({
      success: true,
      date,
      holiday: false,
      slots,
      businessHours: {
        openingTime: normalizeTime(settings.opening_time),
        closingTime: normalizeTime(settings.closing_time),
        slotDuration: Number(settings.slot_duration)
      }
    });
  } catch (error) {
    console.error("Available slots error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch available slots."
    });
  }
});

// ==========================================
// CUSTOMER: CREATE APPOINTMENT
// POST /api/appointments
// ==========================================

router.post("/", async (req, res) => {
  const {
    name,
    phone,
    service_id,
    appointment_date,
    appointment_time,
    notification_consent,
    idempotency_key
  } = req.body;

  // Validate required fields
  if (
    !name ||
    !phone ||
    !service_id ||
    !appointment_date ||
    !appointment_time ||
    !idempotency_key
  ) {
    return res.status(400).json({
      success: false,
      message: "Please fill all required fields."
    });
  }

  const cleanName = String(name).trim();
  const cleanPhone = String(phone).trim();
  const cleanEmail = req.body.email
    ? String(req.body.email).trim()
    : null;

  const requestKey = String(idempotency_key).trim();

  if (!cleanName || !cleanPhone) {
    return res.status(400).json({
      success: false,
      message: "Name and phone are required."
    });
  }

  if (!/^[0-9]{10}$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid 10-digit mobile number."
    });
  }

  if (!/^[a-zA-Z0-9-]{8,100}$/.test(requestKey)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking request key. Please refresh and try again."
    });
  }

  if (!Number.isInteger(Number(service_id)) || Number(service_id) <= 0) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid service."
    });
  }

  if (!isValidDate(appointment_date)) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment date."
    });
  }

  if (!isValidTimeFormat(appointment_time)) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment time."
    });
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock this request key so simultaneous retries wait for one another
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1))",
      [requestKey]
    );

    // If this exact request was already completed, return its old booking
    const existingRequest = await client.query(
      `SELECT *
       FROM appointments
       WHERE booking_request_key = $1
       LIMIT 1`,
      [requestKey]
    );

    if (existingRequest.rows.length > 0) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        duplicateRequest: true,
        message: "This booking request was already processed.",
        appointment: existingRequest.rows[0]
      });
    }

    // Read latest salon settings
    const settings = await getSalonSettings(client);

    if (!settings.booking_enabled) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: "Online appointment booking is currently closed."
      });
    }

    // Validate date range on the server
    if (!isBookingDateAllowed(appointment_date, settings)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: `You can book appointments only for the next ${settings.advance_booking_days} days.`
      });
    }

    // Validate weekly holiday
    if (isWeeklyHoliday(appointment_date, settings)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Salon is closed on this day. Please select another date."
      });
    }

    // Validate selected time against current business hours
    const validSlots = generateSlots(settings);

    if (!validSlots.includes(appointment_time)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid appointment time. Please select an available slot."
      });
    }

    // Validate service
    const serviceResult = await client.query(
      "SELECT id FROM services WHERE id = $1",
      [service_id]
    );

    if (serviceResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Selected service was not found."
      });
    }

    // Find existing customer by mobile number
    const customerResult = await client.query(
      `SELECT id
       FROM customers
       WHERE phone = $1
       LIMIT 1`,
      [cleanPhone]
    );

    let customerId;

    if (customerResult.rows.length > 0) {
      customerId = customerResult.rows[0].id;

      await client.query(
        `UPDATE customers
         SET name = $1,
             email = $2,
             notification_consent = $3
         WHERE id = $4`,
        [
          cleanName,
          cleanEmail,
          notification_consent === true,
          customerId
        ]
      );
    } else {
      const newCustomer = await client.query(
        `INSERT INTO customers
         (name, phone, email, notification_consent)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          cleanName,
          cleanPhone,
          cleanEmail,
          notification_consent === true
        ]
      );

      customerId = newCustomer.rows[0].id;
    }

    // Generate invoice access token
    const invoiceAccessToken = crypto
      .randomBytes(32)
      .toString("hex");

    // Insert exactly one appointment for this request key
    const appointmentResult = await client.query(
      `INSERT INTO appointments
       (
         customer_id,
         service_id,
         appointment_date,
         appointment_time,
         status,
         invoice_access_token,
         booking_request_key
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        customerId,
        service_id,
        appointment_date,
        appointment_time,
        "pending",
        invoiceAccessToken,
        requestKey
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      duplicateRequest: false,
      message: "Appointment booked successfully!",
      appointment: appointmentResult.rows[0]
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Booking error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This slot is already booked. Please select another slot."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to book appointment."
    });
  } finally {
    client.release();
  }
});

// ==========================================
// ADMIN: GET ALL APPOINTMENTS
// GET /api/appointments
// ==========================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         a.*,
         c.name AS customer_name,
         c.phone AS customer_phone,
         c.email AS customer_email,
         s.name AS service_name,
         s.price AS service_price,
         s.duration_minutes
       FROM appointments a
       JOIN customers c ON a.customer_id = c.id
       JOIN services s ON a.service_id = s.id
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`
    );

    res.json({
      success: true,
      appointments: result.rows
    });
  } catch (error) {
    console.error("Admin appointments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch appointments."
    });
  }
});

// ==========================================
// ADMIN: UPDATE APPOINTMENT STATUS
// PATCH /api/appointments/:id/status
// ==========================================

router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "cancelled",
      "completed"
    ];

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID."
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment status."
      });
    }

    const result = await pool.query(
      `UPDATE appointments
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    res.json({
      success: true,
      message: "Appointment status updated successfully.",
      appointment: result.rows[0]
    });
  } catch (error) {
    console.error("Status update error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update appointment status."
    });
  }
});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
