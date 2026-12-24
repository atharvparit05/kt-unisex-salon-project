import { useEffect, useState } from "react";

const API_URL = "https://kt-unisex-salon-project.onrender.com/api";

function Messages({ token }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/messages`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load messages");
      }

      setMessages(data.messages || []);
    } catch (err) {
      console.error("MESSAGES ERROR:", err);
      setError(err.message || "Failed to fetch messages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMessages();
    }
  }, [token]);

  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${API_URL}/messages/${id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update message");
      }

      setMessages((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );
    } catch (err) {
      console.error("MARK READ ERROR:", err);
      alert(err.message);
    }
  };

  const unreadCount = messages.filter(
    (message) => !message.is_read
  ).length;

  if (loading) {
    return <div className="content">Loading messages...</div>;
  }

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1>Customer Messages</h1>
          <p>Messages received from your website</p>
        </div>

        <button onClick={fetchMessages} className="gold-btn">
          Refresh
        </button>
      </div>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Messages</h3>
          <h2>{messages.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Unread Messages</h3>
          <h2>{unreadCount}</h2>
        </div>
      </div>

      {messages.length === 0 ? (
        <p>No messages received yet.</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Message</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {messages.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.phone}</td>
                  <td>{item.email || "-"}</td>
                  <td>{item.message}</td>
                  <td>
                    {new Date(item.created_at).toLocaleString("en-IN")}
                  </td>
                  <td>
                    {item.is_read ? "Read" : "Unread"}
                  </td>
                  <td>
                    {!item.is_read && (
                      <button
                        className="gold-btn"
                        onClick={() => markAsRead(item.id)}
                      >
                        Mark Read
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Messages;