import { useEffect } from "react";
import { initiateLogin, initiateSignup } from "../utils/auth";

export default function LandingPage() {
  useEffect(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  }, []);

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
      position: "relative",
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
        fontSize: 28, fontWeight: 500, color: "#fff",
        margin: "0 0 0.5rem", letterSpacing: "-0.3px", textAlign: "center",
      }}>
        End-to-end encrypted messages
      </h1>

      <p style={{
        fontSize: 15, color: "rgba(255,255,255,0.45)",
        margin: "0 0 2.5rem", textAlign: "center",
        maxWidth: 320, lineHeight: 1.6,
      }}>
        Private conversations, secured by your keys. Nobody else can read what you share.
      </p>

      <div style={{ display: "flex", gap: 12 }}>
        <button onClick={initiateLogin} style={{
          padding: "11px 28px", borderRadius: 10, fontSize: 14,
          fontWeight: 500, cursor: "pointer", border: "none",
          background: "linear-gradient(135deg, #4a90e2, #7b52e8)",
          color: "#fff",
        }}>
          Log in
        </button>
        <button onClick={initiateSignup} style={{
          padding: "11px 28px", borderRadius: 10, fontSize: 14,
          fontWeight: 500, cursor: "pointer",
          background: "transparent", color: "rgba(255,255,255,0.7)",
          border: "0.5px solid rgba(255,255,255,0.18)",
        }}>
          Create account
        </button>
      </div>

      <span style={{
        position: "absolute", bottom: "2rem",
        fontSize: 12, color: "rgba(255,255,255,0.2)",
      }}>
        Your keys never leave your device
      </span>
    </div>
  );
}