import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";

export default function ConnectionsSidebar() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setError("Not authenticated.");
      setLoading(false);
      return;
    }

    let userId;
    try {
      const decoded = jwtDecode(token);
      userId = decoded.sub;           // adjust if your claim key differs
    } catch {
      setError("Invalid token.");
      setLoading(false);
      return;
    }

    fetch(`http://localhost:9090/get/connections?userId=${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setConnections(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">Connections</span>
        <span className="sidebar-count">{connections.length}</span>
      </div>

      <div className="sidebar-body">
        {loading && <p className="sidebar-state">Loading...</p>}
        {error && <p className="sidebar-state error">{error}</p>}
        {!loading && !error && connections.length === 0 && (
          <p className="sidebar-state">No connections yet.</p>
        )}
        {connections.map((user) => (
          <div key={user.userId} className="connection-item">
            <div className="avatar">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div className="connection-info">
              <span className="connection-name">{user.username}</span>
              <span className="connection-id">{user.userId}</span>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}