import { useState } from "react";
import { useParams, Link } from "react-router-dom";

const API_URL = "https://kt-unisex-salon-project.onrender.com/api";

function InvoiceDownload() {
  const { token } = useParams();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function downloadInvoice() {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `${API_URL}/invoices/public/${encodeURIComponent(token)}/pdf`
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        throw new Error(
          errorData.message || "Invoice is not available yet."
        );
      }

      const blob = await response.blob();

      if (blob.type !== "application/pdf") {
        throw new Error("Invalid invoice file received.");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "KT-Salon-Invoice.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage("Invoice downloaded successfully!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <section className="page-hero">
        <p className="section-title">KT UNISEX SALON</p>

        <h1>
          Your <span>Invoice</span>
        </h1>

        <p>Download your appointment invoice</p>
      </section>

      <section
        style={{
          maxWidth: "600px",
          margin: "40px auto",
          padding: "30px",
          textAlign: "center"
        }}
      >
        <h2>Invoice Download</h2>

        <p>
          Your invoice will be available after the salon
          completes your appointment and generates the invoice.
        </p>

        <button
          className="gold-btn"
          onClick={downloadInvoice}
          disabled={loading}
        >
          {loading ? "Checking..." : "Check & Download Invoice"}
        </button>

        {message && (
          <p
            role="status"
            aria-live="polite"
            style={{ marginTop: "20px" }}
          >
            {message}
          </p>
        )}

        <div style={{ marginTop: "25px" }}>
          <Link to="/">Back to Home</Link>
        </div>
      </section>
    </div>
  );
}

export default InvoiceDownload;