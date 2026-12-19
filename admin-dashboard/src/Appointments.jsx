
import { useEffect, useState } from "react";
import {
  CalendarDays,
  RefreshCw,
  CheckCircle,
  XCircle,
  Receipt,
  Download,
  Printer
} from "lucide-react";

function Appointments({ token }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [discount, setDiscount] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState(null);

  // LOAD APPOINTMENTS
  const loadAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/appointments",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load appointments");
      }

      setAppointments(data.appointments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [token]);

  // UPDATE STATUS
  const updateStatus = async (id, status) => {
    const labels = {
      confirmed: "confirm",
      cancelled: "cancel"
    };

    if (!window.confirm(
      `Are you sure you want to ${labels[status]} this appointment?`
    )) {
      return;
    }

    try {
      setUpdatingId(id);
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/appointments/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Status update failed");
      }

      await loadAppointments();

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // OPEN INVOICE FORM
  const openInvoiceForm = (appointment) => {
    setSelectedAppointment(appointment);
    setDiscount("0");
    setPaymentStatus("unpaid");
    setPaymentMethod("cash");
    setGeneratedInvoice(null);
    setError("");
  };

  // GENERATE INVOICE
  const generateInvoice = async (e) => {
    e.preventDefault();

    if (!selectedAppointment) return;

    try {
      setInvoiceLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${selectedAppointment.id}/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            discount: Number(discount),
            payment_status: paymentStatus,
            payment_method:
              paymentStatus === "paid" ? paymentMethod : null
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invoice generation failed");
      }

      setGeneratedInvoice(data.invoice);
      await loadAppointments();

    } catch (err) {
      setError(err.message);
    } finally {
      setInvoiceLoading(false);
    }
  };

  // DOWNLOAD PDF
  const downloadInvoicePDF = async (appointmentId) => {
    try {
      setPdfLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/invoices/${appointmentId}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Unable to download PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `KT-Salon-Invoice-${appointmentId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (err) {
      setError(err.message);
    } finally {
      setPdfLoading(false);
    }
  };

  // STATUS COLORS
  const statusStyle = (status) => {
    if (status === "confirmed") return "#16a34a";
    if (status === "cancelled") return "#dc2626";
    if (status === "completed") return "#2563eb";
    return "#d97706";
  };

  return (
    <div className="empty-section">

      {/* HEADER */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "12px",
        flexWrap: "wrap"
      }}>
        <h2>
          <CalendarDays size={22} />
          {" "}Appointments
        </h2>

        <button onClick={loadAppointments} disabled={loading}>
          <RefreshCw size={16} />
          {" "}Refresh
        </button>
      </div>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {/* APPOINTMENT TABLE */}
      {loading ? (
        <p>Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <p>No appointments found.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{
            width: "100%",
            borderCollapse: "collapse"
          }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Mobile</th>
                <th>Service</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {appointments.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>

                  <td>
                    {item.customer_name || `Customer ${item.customer_id}`}
                  </td>

                  <td>{item.customer_phone || "—"}</td>

                  <td>
                    {item.service_name || `Service ${item.service_id}`}
                  </td>

                  <td>
                    {String(item.appointment_date).slice(0, 10)}
                  </td>

                  <td>
                    {String(item.appointment_time).slice(0, 5)}
                  </td>

                  <td>
                    <span style={{
                      color: statusStyle(item.status),
                      fontWeight: "bold"
                    }}>
                      {item.status.toUpperCase()}
                    </span>
                  </td>

                  <td>
                    <div style={{
                      display: "flex",
                      gap: "6px",
                      flexWrap: "wrap"
                    }}>

                      {item.status === "pending" && (
                        <button
                          disabled={updatingId === item.id}
                          onClick={() =>
                            updateStatus(item.id, "confirmed")
                          }
                        >
                          <CheckCircle size={15} />
                          Confirm
                        </button>
                      )}

                      {["pending", "confirmed"].includes(item.status) && (
                        <>
                          <button
                            disabled={updatingId === item.id}
                            onClick={() => openInvoiceForm(item)}
                          >
                            <Receipt size={15} />
                            Complete & Invoice
                          </button>

                          <button
                            disabled={updatingId === item.id}
                            onClick={() =>
                              updateStatus(item.id, "cancelled")
                            }
                          >
                            <XCircle size={15} />
                            Cancel
                          </button>
                        </>
                      )}

                      {item.status === "completed" && (
                        <span style={{ color: "#2563eb" }}>
                          <CheckCircle size={15} />
                          Completed
                        </span>
                      )}

                      {item.status === "cancelled" && (
                        <span style={{ color: "#dc2626" }}>
                          Cancelled
                        </span>
                      )}

                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* INVOICE MODAL */}
      {selectedAppointment && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.65)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "15px",
          zIndex: 1000
        }}>

          <div style={{
            background: "#ffffff",
            color: "#222",
            padding: "25px",
            borderRadius: "12px",
            width: "100%",
            maxWidth: "450px",
            maxHeight: "90vh",
            overflowY: "auto"
          }}>

            {!generatedInvoice ? (
              <>
                <h2>
                  <Receipt size={22} />
                  {" "}Generate Invoice
                </h2>

                <hr />

                <p>
                  Customer: <strong>
                    {selectedAppointment.customer_name}
                  </strong>
                </p>

                <p>
                  Service: <strong>
                    {selectedAppointment.service_name}
                  </strong>
                </p>

                <p>
                  Mobile: {selectedAppointment.customer_phone || "—"}
                </p>

                <form onSubmit={generateInvoice}>

                  <label>Discount Amount (₹)</label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "10px",
                      margin: "8px 0 16px",
                      boxSizing: "border-box"
                    }}
                  />

                  <label>Payment Status</label>

                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      margin: "8px 0 16px"
                    }}
                  >
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                  </select>

                  {paymentStatus === "paid" && (
                    <>
                      <label>Payment Method</label>

                      <select
                        value={paymentMethod}
                        onChange={(e) =>
                          setPaymentMethod(e.target.value)
                        }
                        style={{
                          width: "100%",
                          padding: "10px",
                          margin: "8px 0 16px"
                        }}
                      >
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                        <option value="card">Card</option>
                      </select>
                    </>
                  )}

                  <div style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "15px"
                  }}>

                    <button
                      type="submit"
                      disabled={invoiceLoading}
                    >
                      {invoiceLoading
                        ? "Generating..."
                        : "Generate Invoice"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedAppointment(null)}
                      disabled={invoiceLoading}
                    >
                      Close
                    </button>

                  </div>
                </form>
              </>
            ) : (
              <>
                {/* INVOICE SUCCESS */}
                <div id="invoice-print">

                  <h2 style={{ textAlign: "center" }}>
                    KT UNISEX SALON
                  </h2>

                  <h3 style={{ textAlign: "center" }}>
                    INVOICE
                  </h3>

                  <hr />

                  <p>
                    <strong>Invoice No:</strong>{" "}
                    {generatedInvoice.invoice_number}
                  </p>

                  <p>
                    <strong>Customer:</strong>{" "}
                    {generatedInvoice.customer_name}
                  </p>

                  <p>
                    <strong>Mobile:</strong>{" "}
                    {generatedInvoice.customer_phone}
                  </p>

                  <p>
                    <strong>Service:</strong>{" "}
                    {generatedInvoice.service_name}
                  </p>

                  <hr />

                  <p>
                    Service Amount: ₹
                    {Number(generatedInvoice.service_amount).toFixed(2)}
                  </p>

                  <p>
                    Discount: ₹
                    {Number(generatedInvoice.discount).toFixed(2)}
                  </p>

                  <h2>
                    Total: ₹
                    {Number(generatedInvoice.total_amount).toFixed(2)}
                  </h2>

                  <p>
                    <strong>Payment Status:</strong>{" "}
                    {generatedInvoice.payment_status.toUpperCase()}
                  </p>

                  <p>
                    <strong>Payment Method:</strong>{" "}
                    {generatedInvoice.payment_method
                      ? generatedInvoice.payment_method.toUpperCase()
                      : "Not selected"}
                  </p>

                  <hr />

                  <p style={{ textAlign: "center" }}>
                    Thank you for visiting KT Unisex Salon!
                  </p>

                </div>

                <button
                  onClick={() =>
                    downloadInvoicePDF(selectedAppointment.id)
                  }
                  disabled={pdfLoading}
                >
                  <Download size={16} />
                  {pdfLoading ? "Downloading..." : "Download PDF"}
                </button>

                <button
                  onClick={() => window.print()}
                  style={{ marginLeft: "8px" }}
                >
                  <Printer size={16} />
                  Print
                </button>

                <button
                  onClick={() => {
                    setSelectedAppointment(null);
                    setGeneratedInvoice(null);
                  }}
                  style={{ marginLeft: "8px" }}
                >
                  Close
                </button>

              </>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export default Appointments;
