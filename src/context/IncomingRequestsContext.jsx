import { createContext, useContext, useEffect, useRef, useState } from "react";
import { refreshAccessToken } from "../utils/auth";
import { useAuth } from "./AuthContext";

const IncomingRequestsContext = createContext();

export function IncomingRequestsProvider({ children }) {
  const [incomingRequests, setIncomingRequests] = useState([]);
  const pollingRef = useRef(false);
  const { isVerified } = useAuth();

  const mergeRequests = (newOnes) => {
    setIncomingRequests((prev) => {
      const existingIds = new Set(prev.map((u) => u.userId));
      const filtered = newOnes.filter((u) => !existingIds.has(u.userId));
      return [...prev, ...filtered];
    });
  };

  useEffect(() => {
    if (!isVerified) return;

    const fetchAll = async () => {
      const token = localStorage.getItem("access_token");
      const res = await fetch("http://localhost:9090/get/all/incoming/connection/requests", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 200) {
        const data = await res.json();
        setIncomingRequests(data);
      }
    };

    fetchAll();
  }, [isVerified]);

  useEffect(() => {
    if (!isVerified || pollingRef.current) return;

    pollingRef.current = true;

    const poll = async () => {
      while (pollingRef.current) {
        try {
          const token = localStorage.getItem("access_token");
          const res = await fetch("http://localhost:9090/get/new/incoming/connection/requests", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });

          if (res.status === 401) {
            const newToken = await refreshAccessToken();
            if (!newToken) return;
            continue;
          }

          if (res.status === 200) {
            const data = await res.json();
            mergeRequests(data);
          }
        } catch (err) {
          await new Promise((r) => setTimeout(r, 5000));
        }
        await new Promise((r) => setTimeout(r, 2000));
      }
    };

    poll();

    return () => {
      pollingRef.current = false;
    };
  }, [isVerified]);

  const removeRequest = (userId) => {
    setIncomingRequests((prev) => prev.filter((u) => u.userId !== userId));
  };

  return (
    <IncomingRequestsContext.Provider value={{ incomingRequests, removeRequest }}>
      {children}
    </IncomingRequestsContext.Provider>
  );
}

export function useIncomingRequests() {
  return useContext(IncomingRequestsContext);
}