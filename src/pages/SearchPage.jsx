import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function SearchPage() {
  const [searchUsername, setSearchUsername] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState(null);
  const [connectionDetail, setConnectionDetail] = useState(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("access_token");

  const handleSearch = async () => {
    setSearchResult(null);
    setConnectionDetail(null);
    setSearchError(null);
    const res = await fetch(
      `http://localhost:9090/search?username=${searchUsername}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) {
      setSearchError("User not found.");
      return;
    }
    const data = await res.json();
    setSearchResult(data);
  };

  const handleSearchResultClick = async (userId) => {
    const res = await fetch(
      `http://localhost:9090/get/user?userId=${userId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const data = await res.json();
    setConnectionDetail(data);
  };

  const handleConnect = async (receiverId) => {
    const res = await fetch(
      `http://localhost:9090/connection/request/send?requestReceiverId=${receiverId}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const data = await res.json();
    setConnectionDetail(data);
  };

  const handleUnsend = async (receiverId) => {
    const res = await fetch(
      `http://localhost:9090/connection/request/unsend?requestReceiverId=${receiverId}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const data = await res.json();
    setConnectionDetail(data);
  };

  const handleUnfriend = async (friendId) => {
    const res = await fetch(
      `http://localhost:9090/connection/remove?friendId=${friendId}`,
      { method: "POST", headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const data = await res.json();
    setConnectionDetail(data);
  };

  const handleOpenChat = (userId) => {
    const myId = JSON.parse(atob(token.split(".")[1])).sub;
    navigate(`/chat/${userId}`, { state: { myId, chatUserId: userId } });
  };

  return (
    <div style={{ display: "flex", height: "100vh", flexDirection: "column" }}>

      {/* Top bar */}
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #ccc", display: "flex", alignItems: "center", gap: "12px" }}>
        <button onClick={() => navigate("/get/connections")} style={{ cursor: "pointer" }}>← Back</button>
        <input
          type="text"
          placeholder="Search username..."
          value={searchUsername}
          onChange={(e) => setSearchUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          style={{ flex: 1, padding: "8px", boxSizing: "border-box" }}
        />
        <button onClick={handleSearch} style={{ cursor: "pointer" }}>Search</button>
      </div>

      {/* Results */}
      <div style={{ padding: "16px" }}>
        {searchError && <p style={{ color: "red" }}>{searchError}</p>}

        {searchResult && (
          <div
            onClick={() => handleSearchResultClick(searchResult.userId)}
            style={{
              padding: "10px 14px",
              background: "#f0f0f0",
              borderRadius: "6px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "12px"
            }}
          >
            <div style={{
              width: "36px", height: "36px", borderRadius: "50%",
              background: "#4a90e2", color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: "bold"
            }}>
              {searchResult.username.charAt(0).toUpperCase()}
            </div>
            <span>{searchResult.username}</span>
          </div>
        )}

        {connectionDetail && (
          <div style={{
            padding: "14px",
            background: "#e8f0fe",
            borderRadius: "6px",
          }}>
            <p style={{ margin: "0 0 10px" }}><strong>{connectionDetail.userName}</strong></p>
            {connectionDetail.connectionStatus === "none" && (
              <button onClick={() => handleConnect(connectionDetail.userId)}>Add Friend</button>
            )}
            {connectionDetail.connectionStatus === "pending" && (
              <button onClick={() => handleUnsend(connectionDetail.userId)}>Unsend Request</button>
            )}
            {connectionDetail.connectionStatus === "active" && (
              <>
                <button onClick={() => handleOpenChat(connectionDetail.userId)}>Open Chat</button>
                <button onClick={() => handleUnfriend(connectionDetail.userId)} style={{ marginLeft: "8px" }}>Unfriend</button>
              </>
            )}
          </div>
        )}
      </div>

    </div>
  );
}