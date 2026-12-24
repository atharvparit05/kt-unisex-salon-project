
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = `${(import.meta.env.VITE_API_URL || "https://kt-unisex-salon-project.onrender.com").replace(/\/$/, "")}/api`;

function getIndiaDate() {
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

function getWeekday(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      timeZone: "UTC"
    }
  );
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function createRequestKey() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function Appointment() {
  const submitLock = useRef(false);
  const requestKey = useRef(null);

  const [settings, setSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [message, setMessage] = useState("");
  const [bookingToken, setBookingToken] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    service: "",
    date: "",
    time: "",
    notificationConsent: false
  });

  const today = getIndiaDate();
  const minDate = addDays(today, 1);

  const maxDate = settings
    ? addDays(today, settings.advanceBookingDays)
    : minDate;

  const selectedWeekday = formData.date
    ? getWeekday(formData.date)
    : "";

  const isHoliday = Boolean(
    settings &&
      formData.date &&
      settings.weeklyHolidays.some(
        (day) =>
          String(day).toLowerCase() === selectedWeekday.toLowerCase()
      )
  );

  // Load booking settings and services
  useEffect(() => {
    let active = true;

    async function loadPageData() {
      try {
        const [settingsResponse, servicesResponse] = await Promise.all([
          fetch(`${API_URL}/appointments/booking-settings`),
          fetch(`${API_URL}/services`)
        ]);

        const settingsData = await settingsResponse.json();
        const servicesData = await servicesResponse.json();

        if (!settingsResponse.ok || !settingsData.success) {
          throw new Error(
            settingsData.message || "Unable to load booking settings."
          );
        }

        if (!servicesResponse.ok || !servicesData.success) {
          throw new Error(
            servicesData.message || "Unable to load services."
          );
        }

        if (!active) return;

        const bookingSettings = settingsData.settings;

        setSettings({
          openingTime: bookingSettings.openingTime,
          closingTime: bookingSettings.closingTime,
          weeklyHolidays: bookingSettings.weeklyHolidays || [],
          slotDuration: Number(bookingSettings.slotDuration),
          advanceBookingDays: Number(
            bookingSettings.advanceBookingDays
          ),
          bookingEnabled: bookingSettings.bookingEnabled
        });

        setServices(servicesData.services || []);
      } catch (error) {
        if (active) {
          console.error(error);
          setSettingsError(error.message);
        }
      } finally {
        if (active) {
          setSettingsLoading(false);
          setLoading(false);
        }
      }
    }

    loadPageData();

    return () => {
      active = false;
    };
  }, []);

  // Load available slots when date changes
  useEffect(() => {
    if (
      !formData.date ||
      !settings ||
      isHoliday ||
      !settings.bookingEnabled
    ) {
      setSlots([]);
      setSlotsError("");
      setSlotsLoading(false);
      return;
    }

    let active = true;

    async function fetchSlots() {
      setSlotsLoading(true);
      setSlotsError("");
      setSlots([]);

      try {
        const response = await fetch(
          `${API_URL}/appointments/available-slots?date=${encodeURIComponent(
            formData.date
          )}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load slots.");
        }

        if (active) {
          setSlots(data.slots || []);
        }
      } catch (error) {
        if (active) {
          setSlotsError(error.message);
        }
      } finally {
        if (active) {
          setSlotsLoading(false);
        }
      }
    }

    fetchSlots();

    return () => {
      active = false;
    };
  }, [formData.date, settings, isHoliday]);

  // Handle form changes
  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    // A changed form is a new booking request
    requestKey.current = null;
    setMessage("");
    setBookingToken("");

    if (name === "date") {
      setSlots([]);

      setFormData((previous) => ({
        ...previous,
        date: value,
        time: ""
      }));

      return;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));
  }

  // Submit booking
  async function handleSubmit(event) {
    event.preventDefault();

    // Prevent double click / simultaneous submissions
    if (submitLock.current) return;

    if (!settings || !settings.bookingEnabled) {
      setMessage("Online booking is currently closed.");
      return;
    }

    if (!formData.name.trim() || !/^[0-9]{10}$/.test(formData.mobile)) {
      setMessage("Please enter your name and a valid 10-digit mobile number.");
      return;
    }

    if (!formData.service || !formData.date || !formData.time) {
      setMessage("Please select a service, date and time slot.");
      return;
    }

    if (formData.date < minDate || formData.date > maxDate) {
      setMessage(
        `Booking is available only for the next ${settings.advanceBookingDays} days.`
      );
      return;
    }

    if (isHoliday) {
      setMessage("Salon is closed on this day. Please select another date.");
      return;
    }

    const selectedSlot = slots.find(
      (slot) =>
        slot.time === formData.time &&
        slot.available === true
    );

    if (!selectedSlot) {
      setMessage("This slot is not available. Please select another slot.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setMessage("");
    setBookingToken("");

    // Keep the same key if this request needs to be retried
    if (!requestKey.current) {
      requestKey.current = createRequestKey();
    }

    const currentRequestKey = requestKey.current;

    try {
      const response = await fetch(`${API_URL}/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          phone: formData.mobile,
          service_id: Number(formData.service),
          appointment_date: formData.date,
          appointment_time: formData.time,
          notification_consent: formData.notificationConsent,
          idempotency_key: currentRequestKey
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Booking failed.");
      }

      const token = data.appointment?.invoice_access_token;

      setMessage("Appointment booked successfully!");

      if (token) {
        setBookingToken(token);
      } else {
        setMessage(
          "Appointment booked, but invoice link could not be created. Please contact the salon."
        );
      }

      requestKey.current = null;

      setFormData({
        name: "",
        mobile: "",
        service: "",
        date: "",
        time: "",
        notificationConsent: false
      });

      setSlots([]);
    } catch (error) {
      setMessage(error.message || "Something went wrong.");

      // Keep requestKey unchanged so retry uses the same key
      try {
        const response = await fetch(
          `${API_URL}/appointments/available-slots?date=${encodeURIComponent(
            formData.date
          )}`
        );

        const data = await response.json();

        if (response.ok && data.success) {
          setSlots(data.slots || []);
        }
      } catch (refreshError) {
        console.error(refreshError);
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <style>{`
        .kt-date-input {
          width: 100%;
          box-sizing: border-box;
          background: #0b0b0b;
          color: #ffffff;
          border: 1px solid #c9a45c;
          padding: 16px 20px;
          border-radius: 5px;
          color-scheme: dark;
          cursor: pointer;
          font-size: 16px;
          outline: none;
        }

        .kt-date-input::-webkit-calendar-picker-indicator {
          filter: invert(75%) sepia(50%) saturate(500%)
            hue-rotate(5deg) brightness(100%);
          cursor: pointer;
          width: 23px;
          height: 23px;
        }

        .kt-date-input:focus {
          border-color: #e0bd68;
          box-shadow: 0 0 7px rgba(201, 164, 92, 0.35);
        }

        .kt-slot-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(105px, 1fr));
          gap: 10px;
          margin-top: 15px;
        }

        .kt-slot {
          padding: 12px 6px;
          border-radius: 7px;
          border: 1px solid #c9a45c;
          background: #111111;
          color: #ffffff;
          cursor: pointer;
          transition: 0.2s;
        }

        .kt-slot:hover:not(:disabled) {
          background: #c9a45c;
          color: #111111;
        }

        .kt-slot.selected {
          background: #c9a45c;
          color: #111111;
          border: 2px solid #e0bd68;
        }

        .kt-slot:disabled {
          background: #292929;
          color: #777777;
          border-color: #444444;
          cursor: not-allowed;
          opacity: 0.7;
        }

        .kt-booking-notice {
          padding: 14px;
          margin: 15px 0;
          border: 1px solid #c9a45c;
          border-radius: 7px;
          color: #e0bd68;
          line-height: 1.6;
        }
      `}</style>

      <section className="page-hero">
        <p className="section-title">BOOK YOUR VISIT</p>
        <h1>
          Book <span>Appointment</span>
        </h1>
        <p>Choose your service and preferred date and time.</p>
      </section>

      <section className="appointment-page">
        {settingsLoading && <p>Loading appointment settings...</p>}

        {settingsError && (
          <p role="alert" style={{ color: "#ff7777" }}>
            {settingsError}
          </p>
        )}

        {!settingsLoading && settings && (
          <>
            {!settings.bookingEnabled ? (
              <div className="kt-booking-notice">
                <h3>Online Booking Currently Closed</h3>
                <p>
                  Online appointments are temporarily unavailable.
                  Please check again later.
                </p>
              </div>
            ) : (
              <form className="appointment-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  name="name"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  disabled={submitting}
                />

                <input
                  type="tel"
                  name="mobile"
                  placeholder="Mobile Number"
                  value={formData.mobile}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  maxLength={10}
                  title="Enter a valid 10 digit mobile number"
                  required
                  disabled={submitting}
                />

                <select
                  name="service"
                  value={formData.service}
                  onChange={handleChange}
                  required
                  disabled={loading || submitting}
                >
                  <option value="">
                    {loading ? "Loading services..." : "Select Service"}
                  </option>

                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} - ₹{service.price}
                    </option>
                  ))}
                </select>

                <label
                  style={{
                    display: "block",
                    marginTop: "18px",
                    marginBottom: "10px"
                  }}
                >
                  <strong>Select Appointment Date</strong>
                </label>

                <input
                  type="date"
                  className="kt-date-input"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  min={minDate}
                  max={maxDate}
                  onKeyDown={(event) => event.preventDefault()}
                  onPaste={(event) => event.preventDefault()}
                  required
                  disabled={submitting}
                />

                <p style={{ fontSize: "13px", marginTop: "8px" }}>
                  Book from tomorrow up to the next{" "}
                  {settings.advanceBookingDays} days.
                </p>

                <p style={{ fontSize: "13px" }}>
                  Salon timing: {formatTime(settings.openingTime)} –{" "}
                  {formatTime(settings.closingTime)}.
                  Each slot is {settings.slotDuration} minutes.
                </p>

                {settings.weeklyHolidays.length > 0 && (
                  <p style={{ fontSize: "13px" }}>
                    Weekly holidays: {settings.weeklyHolidays.join(", ")}
                  </p>
                )}

                {formData.date && isHoliday && (
                  <div className="kt-booking-notice">
                    Salon is closed on {selectedWeekday}.
                    Please select another date.
                  </div>
                )}

                {formData.date && !isHoliday && (
                  <div style={{ margin: "22px 0" }}>
                    <h3>Select Available Time Slot</h3>

                    {slotsLoading && <p>Loading available slots...</p>}

                    {slotsError && (
                      <p role="alert" style={{ color: "#ff7777" }}>
                        {slotsError}
                      </p>
                    )}

                    {!slotsLoading &&
                      !slotsError &&
                      slots.length === 0 && (
                        <p>No slots available for this date.</p>
                      )}

                    {!slotsLoading && slots.length > 0 && (
                      <div className="kt-slot-grid">
                        {slots.map((slot) => {
                          const selected = formData.time === slot.time;

                          return (
                            <button
                              key={slot.time}
                              type="button"
                              className={`kt-slot ${
                                selected ? "selected" : ""
                              }`}
                              disabled={!slot.available || submitting}
                              onClick={() => {
                                requestKey.current = null;

                                setFormData((previous) => ({
                                  ...previous,
                                  time: slot.time
                                }));

                                setMessage("");
                                setBookingToken("");
                              }}
                            >
                              <div>{formatTime(slot.time)}</div>
                              <small>
                                {selected
                                  ? "Selected"
                                  : slot.available
                                    ? "Available"
                                    : "Booked"}
                              </small>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                    margin: "12px 0",
                    fontSize: "14px",
                    lineHeight: "1.6",
                    cursor: "pointer"
                  }}
                >
                  <input
                    type="checkbox"
                    name="notificationConsent"
                    checked={formData.notificationConsent}
                    onChange={handleChange}
                    disabled={submitting}
                    style={{
                      width: "18px",
                      height: "18px",
                      marginTop: "3px"
                    }}
                  />

                  <span>
                    I agree to receive appointment-related updates
                    from KT Unisex Salon if such updates are enabled.
                  </span>
                </label>

                <button
                  type="submit"
                  className="gold-btn"
                  disabled={
                    submitting ||
                    loading ||
                    slotsLoading ||
                    services.length === 0 ||
                    !formData.date ||
                    !formData.time ||
                    Boolean(isHoliday)
                  }
                >
                  {submitting ? "Booking..." : "Book Appointment"}
                </button>

                {message && (
                  <p role="status" aria-live="polite">
                    {message}
                  </p>
                )}

                {bookingToken && (
                  <div
                    style={{
                      marginTop: "20px",
                      padding: "18px",
                      border: "1px solid #c9a45c",
                      borderRadius: "8px"
                    }}
                  >
                    <h3>Appointment Booked!</h3>
                    <p>
                      You can download your invoice after the salon
                      generates it.
                    </p>

                    <Link
                      to={`/invoice/${bookingToken}`}
                      className="gold-btn"
                      style={{
                        display: "inline-block",
                        textDecoration: "none",
                        marginTop: "10px"
                      }}
                    >
                      View / Download Invoice
                    </Link>

                    <p style={{ fontSize: "12px", marginTop: "12px" }}>
                      Keep this secure link private.
                    </p>
                  </div>
                )}
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default Appointment;
