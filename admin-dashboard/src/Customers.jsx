import { useEffect, useState } from "react";
import { Users, Search, RefreshCw } from "lucide-react";

const API_URL = "https://kt-unisex-salon-project.onrender.com/api";

function Customers({ token }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/customers`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load customers");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      console.error("CUSTOMERS ERROR:", err);
      setError(err.message || "Failed to fetch customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCustomers();
    }
  }, [token]);

  const filteredCustomers = customers.filter((customer) => {
    const searchText = search.toLowerCase();

    return (
      customer.name?.toLowerCase().includes(searchText) ||
      customer.phone?.includes(searchText) ||
      customer.email?.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="customers-page">

      <div className="customers-header">
        <div>
          <h2>Customers Management</h2>
          <p>View and manage your salon customers.</p>
        </div>

        <button onClick={fetchCustomers} disabled={loading}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="customers-summary">
        <Users size={25} />
        <div>
          <h3>{customers.length}</h3>
          <p>Total Customers</p>
        </div>
      </div>

      <div className="customers-search">
        <Search size={19} />
        <input
          type="text"
          placeholder="Search name, mobile or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <p>Loading customers...</p>}

      {error && (
        <div className="service-error">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="customers-table-wrapper">
          <table className="customers-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer Name</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Total Appointments</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td>#{customer.id}</td>
                  <td>{customer.name}</td>
                  <td>{customer.phone}</td>
                  <td>{customer.email || "—"}</td>
                  <td>{customer.total_appointments}</td>
                </tr>
              ))}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="5">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}

export default Customers;