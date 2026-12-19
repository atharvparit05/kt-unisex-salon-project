
import { useState } from "react";
import Login from "./Login";
import Dashboard from "./Dashboard";

function App() {
  const [token, setToken] = useState(null);
  const [admin, setAdmin] = useState(null);

  const handleLogin = (newToken, adminData) => {
    setToken(newToken);
    setAdmin(adminData);
  };

  const handleLogout = () => {
    setToken(null);
    setAdmin(null);
  };

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Dashboard
      token={token}
      admin={admin}
      onLogout={handleLogout}
    />
  );
}

export default App;
