
const twilio = require("twilio");

function formatPhone(phone) {
  let number = String(phone || "").replace(/\D/g, "");

  if (number.length === 10) {
    number = "91" + number;
  }

  if (number.length === 12 && number.startsWith("91")) {
    return "+" + number;
  }

  throw new Error("Invalid Indian mobile number");
}

async function sendAppointmentConfirmation(appointment) {
  const requiredSettings = [
    "TWILIO_ACCOUNT_SID",
    "TWILIO_AUTH_TOKEN",
    "TWILIO_WHATSAPP_FROM",
    "TWILIO_WHATSAPP_TEMPLATE_SID",
    "TWILIO_SMS_FROM",
    "TWILIO_ENTITY_ID",
    "TWILIO_SMS_TEMPLATE_ID"
  ];

  const missing = requiredSettings.filter(
    (key) => !process.env[key]
  );

  if (missing.length > 0) {
    throw new Error("Twilio settings are not configured yet");
  }

  const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );

  const phone = formatPhone(appointment.customer_phone);

  const date = String(appointment.appointment_date).slice(0, 10);
  const time = String(appointment.appointment_time).slice(0, 5);

  const customerName = appointment.customer_name || "Customer";
  const serviceName = appointment.service_name || "Salon Service";

  const smsBody =
    `Hello ${customerName}, your KT Unisex Salon appointment is confirmed. ` +
    `Service: ${serviceName}. Date: ${date}. Time: ${time}. Thank you.`;

  const results = await Promise.allSettled([
    client.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to: "whatsapp:" + phone,
      contentSid: process.env.TWILIO_WHATSAPP_TEMPLATE_SID,
      contentVariables: JSON.stringify({
        "1": customerName,
        "2": serviceName,
        "3": date,
        "4": time
      })
    }),

    client.messages.create({
      from: process.env.TWILIO_SMS_FROM,
      to: phone,
      body: smsBody,
      entityId: process.env.TWILIO_ENTITY_ID,
      contentTemplateId: process.env.TWILIO_SMS_TEMPLATE_ID
    })
  ]);

  return {
    whatsapp: results[0].status === "fulfilled"
      ? { success: true, sid: results[0].value.sid }
      : { success: false, message: results[0].reason.message },

    sms: results[1].status === "fulfilled"
      ? { success: true, sid: results[1].value.sid }
      : { success: false, message: results[1].reason.message }
  };
}

module.exports = { sendAppointmentConfirmation };
