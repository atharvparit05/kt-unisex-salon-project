
const express = require("express");
const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");
const PDFDocument = require("pdfkit");

const router = express.Router();


// REUSABLE PDF GENERATOR
function generateInvoicePDF(invoice, res) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50
  });

  const safeFilename = `${invoice.invoice_number}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${safeFilename}"`
  );

  doc.pipe(res);

  doc
    .fontSize(26)
    .fillColor("#222222")
    .text("KT UNISEX SALON", { align: "center" });

  doc
    .fontSize(11)
    .fillColor("#777777")
    .text("Professional Salon Services", { align: "center" });

  doc.moveDown(2);

  doc
    .fontSize(20)
    .fillColor("#111111")
    .text("INVOICE", { align: "center" });

  doc.moveDown();

  doc
    .fontSize(11)
    .fillColor("#333333")
    .text(`Invoice Number: ${invoice.invoice_number}`)
    .text(
      `Invoice Date: ${new Date(invoice.created_at).toLocaleDateString("en-IN")}`
    );

  doc.moveDown();

  doc
    .fontSize(14)
    .fillColor("#111111")
    .text("Customer Details");

  doc.moveDown(0.5);

  doc
    .fontSize(11)
    .fillColor("#333333")
    .text(`Name: ${invoice.customer_name}`)
    .text(`Mobile: ${invoice.customer_phone}`)
    .text(`Email: ${invoice.customer_email || "Not provided"}`);

  doc.moveDown(1.5);

  doc
    .fontSize(14)
    .fillColor("#111111")
    .text("Service Details");

  doc.moveDown();

  const left = 50;
  const right = 545;

  doc
    .fontSize(11)
    .fillColor("#ffffff")
    .rect(left, doc.y, right - left, 30)
    .fill("#222222");

  const headerY = doc.y + 9;

  doc
    .fillColor("#ffffff")
    .text("Description", left + 10, headerY)
    .text("Amount", 430, headerY, {
      width: 100,
      align: "right"
    });

  doc.moveDown(2);

  const rowY = doc.y;

  doc
    .fillColor("#222222")
    .text(invoice.service_name, left + 10, rowY)
    .text(
      `Rs. ${Number(invoice.service_amount).toFixed(2)}`,
      430,
      rowY,
      { width: 100, align: "right" }
    );

  doc.moveDown(2);

  doc
    .fontSize(11)
    .text(
      `Service Amount: Rs. ${Number(invoice.service_amount).toFixed(2)}`,
      { align: "right" }
    )
    .text(
      `Discount: Rs. ${Number(invoice.discount).toFixed(2)}`,
      { align: "right" }
    );

  doc.moveDown(0.5);

  doc
    .fontSize(16)
    .fillColor("#111111")
    .text(
      `TOTAL: Rs. ${Number(invoice.total_amount).toFixed(2)}`,
      { align: "right" }
    );

  doc.moveDown(1.5);

  doc
    .fontSize(12)
    .fillColor("#333333")
    .text(`Payment Status: ${invoice.payment_status.toUpperCase()}`);

  doc.text(
    `Payment Method: ${
      invoice.payment_method
        ? invoice.payment_method.toUpperCase()
        : "Not selected"
    }`
  );

  doc.moveDown(3);

  doc
    .fontSize(12)
    .fillColor("#777777")
    .text("Thank you for visiting KT Unisex Salon!", {
      align: "center"
    });

  doc.end();
}


// CREATE INVOICE AND COMPLETE APPOINTMENT
router.post("/:appointmentId/create", authMiddleware, async (req, res) => {
  const { appointmentId } = req.params;
  const { discount = 0, payment_status, payment_method } = req.body;

  if (!Number.isInteger(Number(appointmentId)) || Number(appointmentId) <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment ID."
    });
  }

  const client = await pool.connect();

  try {
    const discountAmount = Number(discount);

    if (!Number.isFinite(discountAmount) || discountAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount."
      });
    }

    if (!["paid", "unpaid"].includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status."
      });
    }

    if (
      payment_status === "paid" &&
      !["cash", "upi", "card"].includes(payment_method)
    ) {
      return res.status(400).json({
        success: false,
        message: "Select Cash, UPI or Card."
      });
    }

    const method = payment_status === "paid" ? payment_method : null;

    await client.query("BEGIN");

    const appointmentResult = await client.query(
      `SELECT
         a.id,
         a.status,
         c.name AS customer_name,
         c.phone AS customer_phone,
         c.email AS customer_email,
         s.name AS service_name,
         s.price AS service_price
       FROM appointments a
       JOIN customers c ON c.id = a.customer_id
       JOIN services s ON s.id = a.service_id
       WHERE a.id = $1
       FOR UPDATE OF a`,
      [appointmentId]
    );

    if (appointmentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Appointment not found."
      });
    }

    const appointment = appointmentResult.rows[0];

    if (appointment.status === "cancelled") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Cancelled appointment cannot be invoiced."
      });
    }

    const existingInvoice = await client.query(
      "SELECT id FROM invoices WHERE appointment_id = $1",
      [appointmentId]
    );

    if (existingInvoice.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Invoice already exists."
      });
    }

    const serviceAmount = Number(appointment.service_price);

    if (discountAmount > serviceAmount) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        message: "Discount cannot exceed service amount."
      });
    }

    const totalAmount = serviceAmount - discountAmount;
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const invoiceNumber = `KT-INV-${datePart}-${appointmentId}`;

    const invoiceResult = await client.query(
      `INSERT INTO invoices
       (appointment_id, invoice_number, service_amount, discount,
        total_amount, payment_status, payment_method)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        appointmentId,
        invoiceNumber,
        serviceAmount,
        discountAmount,
        totalAmount,
        payment_status,
        method
      ]
    );

    await client.query(
      "UPDATE appointments SET status = 'completed' WHERE id = $1",
      [appointmentId]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Invoice generated successfully.",
      invoice: {
        ...invoiceResult.rows[0],
        customer_name: appointment.customer_name,
        customer_phone: appointment.customer_phone,
        customer_email: appointment.customer_email,
        service_name: appointment.service_name
      }
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Invoice creation error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate invoice."
    });

  } finally {
    client.release();
  }
});


// CUSTOMER: SECURE PUBLIC INVOICE PDF DOWNLOAD
// GET /api/invoices/public/:token/pdf

router.get("/public/:token/pdf", async (req, res) => {
  try {
    const { token } = req.params;

    // A random token generated with 32 bytes has 64 hexadecimal characters
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    const result = await pool.query(
      `SELECT
         i.invoice_number,
         i.service_amount,
         i.discount,
         i.total_amount,
         i.payment_status,
         i.payment_method,
         i.created_at,
         c.name AS customer_name,
         c.phone AS customer_phone,
         c.email AS customer_email,
         s.name AS service_name
       FROM invoices i
       JOIN appointments a ON a.id = i.appointment_id
       JOIN customers c ON c.id = a.customer_id
       JOIN services s ON s.id = a.service_id
       WHERE a.invoice_access_token = $1
       AND a.status = 'completed'`,
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invoice is not ready yet or the link is invalid."
      });
    }

    generateInvoicePDF(result.rows[0], res);

  } catch (error) {
    console.error("Customer invoice PDF error:", error.message);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Unable to download invoice."
      });
    } else {
      res.destroy(error);
    }
  }
});


// ADMIN: DOWNLOAD INVOICE PDF
// GET /api/invoices/:appointmentId/pdf

router.get("/:appointmentId/pdf", authMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    if (!Number.isInteger(Number(appointmentId)) || Number(appointmentId) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID."
      });
    }

    const result = await pool.query(
      `SELECT
         i.invoice_number,
         i.service_amount,
         i.discount,
         i.total_amount,
         i.payment_status,
         i.payment_method,
         i.created_at,
         c.name AS customer_name,
         c.phone AS customer_phone,
         c.email AS customer_email,
         s.name AS service_name
       FROM invoices i
       JOIN appointments a ON a.id = i.appointment_id
       JOIN customers c ON c.id = a.customer_id
       JOIN services s ON s.id = a.service_id
       WHERE i.appointment_id = $1`,
      [appointmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found."
      });
    }

    generateInvoicePDF(result.rows[0], res);

  } catch (error) {
    console.error("Admin PDF generation error:", error.message);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Unable to generate invoice PDF."
      });
    } else {
      res.destroy(error);
    }
  }
});

module.exports = router;
