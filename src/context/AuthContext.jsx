import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("access_token"));
  const [isVerified, setIsVerified] = useState(
    () => localStorage.getItem("isVerified") === "true"
  );

  const setIsVerifiedPersisted = (val) => {
    localStorage.setItem("isVerified", String(val));
    setIsVerified(val);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, isVerified, setIsVerified: setIsVerifiedPersisted }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}