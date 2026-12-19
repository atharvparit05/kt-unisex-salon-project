
import { useState } from "react";

function Contact() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    message: ""
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSuccess("");
    setError("");

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!form.name.trim() || !form.message.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/messages",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: form.name,
            phone: form.phone,
            email: form.email,
            message: form.message
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Message sending failed");
      }

      setSuccess("Thank you! Your message has been sent successfully.");

      setForm({
        name: "",
        phone: "",
        email: "",
        message: ""
      });

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">

      <section className="page-hero">
        <p className="section-title">
          GET IN TOUCH
        </p>

        <h1>
          Contact <span>Us</span>
        </h1>

        <p>
          We would love to hear from you
        </p>
      </section>

      <section className="contact-page">

        <div className="contact-info">

          <div className="contact-card">
            <h3>📞 Phone</h3>
            <p>9049050772</p>
          </div>

          <div className="contact-card">
            <h3>📍 Address</h3>
            <p>Bajar Peth, Haldi</p>
          </div>

          <div className="contact-card">
            <h3>🕐 Opening Hours</h3>
            <p>Monday - Sunday</p>
            <p>9:00 AM - 9:00 PM</p>
          </div>

        </div>

        <form className="contact-form" onSubmit={handleSubmit}>

          <h2>Send Us a Message</h2>

          <input
            type="text"
            name="name"
            placeholder="Your Name"
            value={form.name}
            onChange={handleChange}
            maxLength={100}
            required
          />

          <input
            type="tel"
            name="phone"
            placeholder="Mobile Number"
            value={form.phone}
            onChange={handleChange}
            maxLength={10}
            inputMode="numeric"
            pattern="[0-9]{10}"
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            maxLength={150}
          />

          <textarea
            name="message"
            placeholder="Your Message"
            rows="5"
            value={form.message}
            onChange={handleChange}
            maxLength={2000}
            required
          />

          {success && (
            <p style={{ color: "green" }}>
              {success}
            </p>
          )}

          {error && (
            <p style={{ color: "#e74c3c" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            className="gold-btn"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Message"}
          </button>

        </form>

      </section>

    </div>
  );
}

export default Contact;
