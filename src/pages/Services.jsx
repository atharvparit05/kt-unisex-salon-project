import { useEffect, useState } from "react";

const API_URL = "https://kt-unisex-salon-project.onrender.com/api";

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/services`);

      if (!response.ok) {
        throw new Error("Unable to load services");
      }

      const data = await response.json();

      setServices(data.services || []);

    } catch (err) {
      console.error("Services error:", err);
      setError("Services load hot nahit. Backend check kara.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  return (
    <div className="page">
      <section className="page-hero">
        <p className="section-title">OUR SERVICES</p>

        <h1>
          Beauty & <span>Grooming</span>
        </h1>

        <p>Professional services for men and women</p>
      </section>

      <section className="services-page">
        {loading && <p>Loading services...</p>}

        {error && <p>{error}</p>}

        {!loading && !error && services.length === 0 && (
          <p>Currently no services available.</p>
        )}

        {!loading && !error && (
          <div className="service-grid">
            {services.map((service) => (
              <div className="service-card" key={service.id}>
                <div className="icon">✂️</div>

                <h3>{service.name}</h3>

                <p>{service.description}</p>

                <strong>
                  From ₹{Number(service.price).toFixed(0)}
                </strong>

                {service.duration_minutes && (
                  <p>{service.duration_minutes} minutes</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Services;