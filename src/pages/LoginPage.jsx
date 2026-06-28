import { initiateLogin } from "../utils/auth";

export default function LoginPage() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f0f0f",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "sans-serif",
      padding: "2rem",
      boxSizing: "border-box",
    }}>
      <div style={{
        width: 48, height: 48,
        borderRadius: 14,
        background: "linear-gradient(135deg, #4a90e2, #7b52e8)",
        display: "flex", alignItems: "center", justifyContent: "center",
        marginBottom: "2rem",
        fontSize: 22,
      }}>
        🔒
      </div>

      <h1 style={{
        fontSize: 24, fontWeight: 500, color: "#fff",
        margin: "0 0 0.5rem", textAlign: "center",
      }}>
        Sign in to continue
      </h1>

      <p style={{
        fontSize: 14, color: "rgba(255,255,255,0.4)",
        margin: "0 0 2rem", textAlign: "center",
      }}>
        You'll be redirected to complete authentication.
      </p>

      <button onClick={initiateLogin} style={{
        padding: "11px 36px", borderRadius: 10, fontSize: 14,
        fontWeight: 500, cursor: "pointer", border: "none",
        background: "linear-gradient(135deg, #4a90e2, #7b52e8)",
        color: "#fff", width: "100%", maxWidth: 280,
      }}>
        Log in
      </button>
    </div>
  );
}