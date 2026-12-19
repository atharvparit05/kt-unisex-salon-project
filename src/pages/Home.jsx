
import React from "react";
import { useNavigate } from "react-router-dom";

function App() {
  const navigate = useNavigate();

  return (
    <div className="App">

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="subtitle">Welcome to KT Unisex Salon</p>

          <h1>
            Your Style.
            <br />
            <span>Your Confidence</span>
          </h1>

          <p className="description">
            Premium hair, beauty and grooming services
            designed to make you look and feel your best.
          </p>

          <div className="hero-buttons">
            <button
              className="gold-btn"
              onClick={() => navigate("/appointment")}
            >
              Book Appointment
            </button>

            <button
              className="outline-btn"
              onClick={() => navigate("/services")}
            >
              Explore Services
            </button>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="about" id="about">
        <p className="section-title">About Us</p>

        <h2>
          Where Style Meets<span>Luxury</span>
        </h2>

        <p>
          KT Unisex Salon is your destination for premium hair,
          beauty, and grooming services. Our team of skilled
          professionals is dedicated to providing you with a
          personalized experience that enhances your natural
          beauty and boosts your confidence.
        </p>
      </section>

      {/* Services */}
      <section className="services" id="services">
        <p className="section-title">Our Services</p>
        <h2>Beauty And Grooming</h2>

        <div className="service-grid">

          <div className="service-card">
            <div className="icon">✂️</div>
            <h3>Haircut & Styling</h3>
            <p>
              Get a fresh look with our expert haircut and styling services.
            </p>
            <strong>From ₹120</strong>
          </div>

          <div className="service-card">
            <div className="icon">💆‍♀️</div>
            <h3>Hair Color</h3>
            <p>Premium hair coloring with expert care.</p>
            <strong>From ₹499</strong>
          </div>

          <div className="service-card">
            <div className="icon">🧔🏻‍♂️</div>
            <h3>Beard Grooming</h3>
            <p>
              Professional beard trimming and styling services.
            </p>
            <strong>From ₹59</strong>
          </div>

        </div>
      </section>

      {/* CTA */}
      <section className="cta">
        <p>Ready for a new look?</p>
        <h2>Book Your Appointment Today!</h2>

        <button
          className="gold-btn"
          onClick={() => navigate("/appointment")}
        >
          Book Now
        </button>
      </section>

      {/* Footer */}
      <footer className="footer" id="contact">
        <h2>
          KT <span>Unisex Salon</span>
        </h2>

        <p>Premium Style | Beauty | Grooming</p>
        <p>📲 9049050772</p>
        <p>📍 Bajar Peth Haldi</p>

        <p className="copyright">
          © 2026 KT Unisex Salon. All rights reserved.
        </p>
      </footer>

    </div>
  );
}

export default App;
