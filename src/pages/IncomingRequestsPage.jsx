import { useNavigate } from "react-router-dom";
import { useIncomingRequests } from "../context/IncomingRequestsContext";

export default function IncomingRequestsPage() {
  const { incomingRequests, removeRequest } = useIncomingRequests();
  const navigate = useNavigate();
  const token = localStorage.getItem("access_token");

  const handleAccept = async (userId) => {
    const res = await fetch(
      `http://localhost:9090/approve/connection/request?requestIssuerId=${userId}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    removeRequest(userId);
  };

  const handleDecline = async (userId) => {
    const res = await fetch(
      `http://localhost:9090/decline/connection/request?userId=${userId}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    removeRequest(userId);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>

      {/* Top bar */}
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #ccc", display: "flex", alignItems: "center", gap: "12px" }}>
        <button onClick={() => navigate("/get/connections")} style={{ cursor: "pointer" }}>← Back</button>
        <span style={{ fontWeight: "bold", fontSize: "16px" }}>
          Incoming Requests ({incomingRequests.length})
        </span>
      </div>

      {/* List */}
      <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
        {incomingRequests.length === 0 && (
          <p style={{ color: "#aaa" }}>No pending requests.</p>
        )}
        {incomingRequests.map((user) => (
          <div
            key={user.userId}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderBottom: "1px solid #eee",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "36px", height: "36px", borderRadius: "50%",
                background: "#4a90e2", color: "#fff",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: "bold"
              }}>
                {user.username.charAt(0).toUpperCase()}
              </div>
              <span>{user.username}</span>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => handleAccept(user.userId)}
                style={{ padding: "6px 14px", background: "#4a90e2", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
              >
                Accept
              </button>
              <button
                onClick={() => handleDecline(user.userId)}
                style={{ padding: "6px 14px", background: "#f0f0f0", border: "none", borderRadius: "4px", cursor: "pointer" }}
              >
                Decline
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}