import { useEffect } from "react";

export default function SignupPage() {
  useEffect(() => {
    window.location.href =
      "http://localhost:8080/realms/e2ee/protocol/openid-connect/registrations?client_id=e2ee_front_end&response_type=code&scope=openid&redirect_uri=http://localhost:5173/callback&code_challenge_method=S256";
  }, []);

  return <p>Redirecting to registration...</p>;
}