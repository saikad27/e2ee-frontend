import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { handleCallback } from "../utils/auth";
import { useAuth } from "../context/AuthContext";

export default function CallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const { setIsLoggedIn } = useAuth();

  useEffect(() => {
    handleCallback()
      .then(() => {
        setIsLoggedIn(true);
        navigate("/get/connections");
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p>Login failed: {error}</p>;
  return <p>Logging you in...</p>;
}
