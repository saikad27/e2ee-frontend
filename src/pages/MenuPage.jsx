import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useIncomingRequests } from "../context/IncomingRequestsContext";
import { useMessages } from "../context/MessagesContext";
import { useAuth } from "../context/AuthContext";
import "./MenuPage.css";

export default function MenuPage() {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("access_token");
  const myUsername = token ? JSON.parse(atob(token.split(".")[1])).name : "";
  const { incomingRequests } = useIncomingRequests();
  const { unreadCounts } = useMessages();
  const { setIsVerified } = useAuth();

  useEffect(() => {
    fetch("http://localhost:9090/verify/user", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) => {
      if (res.ok) {
        setIsVerified(true);
      } else {
        navigate("/verify");
      }
    });
  }, []);

  useEffect(() => {
    fetch("http://localhost:9090/get/connections", {
      headers: { Authorization: `Bearer ${token}` },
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

  const handleOpenChat = (user) => {
    navigate(`/chat/${user.userId}`, { state: { username: user.username } });
  };

  return (
    <div className="menu-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Messages</h2>
          <span className="sidebar-count">{myUsername}</span>
        </div>

        <div className="connections-list">
          {loading && <p className="state-msg">Loading...</p>}
          {error && <p className="state-msg error">{error}</p>}
          {!loading && !error && connections.length === 0 && (
            <p className="state-msg">No connections yet.</p>
          )}
          {connections.map((user) => (
            <div
              key={user.userId}
              className="connection-item"
              onClick={() => handleOpenChat(user)}
            >
              <div className="avatar-wrapper">
                <div className="avatar">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                {unreadCounts[user.userId] > 0 && (
                  <span className="unread-badge">{unreadCounts[user.userId]}</span>
                )}
              </div>
              <div className="connection-info">
                <span className="connection-name">{user.username}</span>
                <span className="connection-sub">Click to chat</span>
              </div>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button className="footer-btn" onClick={() => navigate("/search")}>
            🔍 Search
          </button>
          <button className="footer-btn" onClick={() => navigate("/incoming-requests")}>
            🔔 Requests
            {incomingRequests.length > 0 && (
              <span className="badge">{incomingRequests.length}</span>
            )}
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <div className="main-placeholder">
          <span className="main-icon">💬</span>
          <p>Select a connection to start chatting</p>
        </div>
      </main>
    </div>
  );
}