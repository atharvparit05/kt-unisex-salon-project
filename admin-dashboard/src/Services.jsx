import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Scissors,
  RefreshCw
} from "lucide-react";

const API = "https://kt-unisex-salon-project.onrender.com/api/services";

function Services({ token }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    name: "",
    description: "",
    price: "",
    duration_minutes: "30"
  };

  const [form, setForm] = useState(emptyForm);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  // LOAD SERVICES
  const loadServices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load services");
      }

      setServices(data.services || []);
    } catch (err) {
      console.error("SERVICES ERROR:", err);
      setError(err.message || "Failed to fetch services");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // ADD SERVICE
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
    setShowForm(true);
  };

  // EDIT SERVICE
  const openEditForm = (service) => {
    setEditingId(service.id);

    setForm({
      name: service.name || "",
      description: service.description || "",
      price: String(service.price ?? ""),
      duration_minutes: String(service.duration_minutes ?? 30)
    });

    setMessage("");
    setError("");
    setShowForm(true);
  };

  // SAVE SERVICE
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      form.price === "" ||
      form.duration_minutes === ""
    ) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const isEditing = editingId !== null;
      const url = isEditing ? `${API}/${editingId}` : API;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers,
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          price: Number(form.price),
          duration_minutes: Number(form.duration_minutes)
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save service");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setMessage(data.message || "Service saved successfully.");

      await loadServices();
    } catch (err) {
      console.error("SAVE SERVICE ERROR:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE SERVICE
  const deleteService = async (service) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${service.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API}/${service.id}`, {
        method: "DELETE",
        headers
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete service");
      }

      setMessage(data.message || "Service deleted successfully.");

      await loadServices();
    } catch (err) {
      console.error("DELETE SERVICE ERROR:", err);
      setError(err.message);
    }
  };

  return (
    <div className="services-page">
      <div className="section-heading">
        <div>
          <h2>Salon Services</h2>
          <p>Manage your salon services, prices and duration.</p>
        </div>

        <button className="gold-button" onClick={openAddForm}>
          <Plus size={17} />
          Add Service
        </button>
      </div>

      {message && (
        <div className="service-message">{message}</div>
      )}

      {error && (
        <div className="service-error">{error}</div>
      )}

      {loading ? (
        <div className="empty-section">
          <RefreshCw size={30} />
          <p>Loading services...</p>
        </div>
      ) : services.length === 0 ? (
        <div className="empty-section">
          <Scissors size={35} />
          <h2>No Services Found</h2>
          <p>Add your first salon service.</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Description</th>
                <th>Price</th>
                <th>Duration</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td>
                    <strong>{service.name}</strong>
                  </td>

                  <td>{service.description || "—"}</td>

                  <td>₹{Number(service.price).toFixed(2)}</td>

                  <td>{service.duration_minutes} min</td>

                  <td>
                    <div className="actions">
                      <button
                        className="service-edit"
                        title="Edit Service"
                        onClick={() => openEditForm(service)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="service-delete"
                        title="Delete Service"
                        onClick={() => deleteService(service)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="service-modal-overlay">
          <div className="service-modal">
            <div className="service-modal-header">
              <h2>
                {editingId ? "Edit Service" : "Add New Service"}
              </h2>

              <button
                className="service-close"
                onClick={() => setShowForm(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Service Name *</label>

              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Example: Haircut & Styling"
                required
              />

              <label>Description</label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter service description"
                rows="3"
              />

              <label>Price (₹) *</label>

              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="Enter price"
                required
              />

              <label>Duration (Minutes) *</label>

              <input
                name="duration_minutes"
                type="number"
                min="1"
                step="1"
                value={form.duration_minutes}
                onChange={handleChange}
                required
              />

              <div className="service-form-actions">
                <button
                  type="button"
                  className="service-cancel"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="gold-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Service"
                    : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Services;