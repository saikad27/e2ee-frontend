import { createContext, useContext, useEffect, useRef, useState } from "react";
import { refreshAccessToken } from "../utils/auth";
import { useAuth } from "./AuthContext";

const MessagesContext = createContext();

export function MessagesProvider({ children }) {
  const [messages, setMessages] = useState({});
  const [unreadCounts, setUnreadCounts] = useState({});
  const pollingRef = useRef(false);
  const { isVerified } = useAuth();

  const incrementUnread = (chatUserId) => {
    setUnreadCounts((prev) => ({
      ...prev,
      [chatUserId]: (prev[chatUserId] || 0) + 1,
    }));
  };

  const clearUnread = (chatUserId) => {
    setUnreadCounts((prev) => ({ ...prev, [chatUserId]: 0 }));
  };

  const mergeMessages = (newMessages) => {
    const myId = JSON.parse(atob(localStorage.getItem("access_token").split(".")[1])).sub;
    setMessages((prev) => {
      const updated = { ...prev };
      newMessages.forEach((msg) => {
        const chatKey = msg.senderId === myId ? msg.receiverId : msg.senderId;
        const existing = updated[chatKey] || [];
        const existingIds = new Set(existing.map((m) => m.messageId));
        if (!existingIds.has(msg.messageId)) {
          updated[chatKey] = [...existing, msg];
          incrementUnread(chatKey);
        }
      });
      return updated;
    });
  };

  const addMessage = (chatUserId, msg) => {
    setMessages((prev) => ({
      ...prev,
      [chatUserId]: [...(prev[chatUserId] || []), msg],
    }));
  };

  const loadChat = async (chatUserId) => {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    const res = await fetch(
      `http://localhost:9090/fetch/all/messages?userId=${chatUserId}`,
      { method: "GET", headers: { Authorization: `Bearer ${token}` } }
    );

    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => ({ ...prev, [chatUserId]: data }));
    }
  };

  useEffect(() => {
    if (!isVerified || pollingRef.current) return;

    pollingRef.current = true;

    const poll = async () => {
      while (pollingRef.current) {
        try {
          const res = await fetch("http://localhost:9090/fetch/new/messages", {
            method: "POST",
            headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
          });

          if (res.status === 401) {
            const newToken = await refreshAccessToken();
            if (!newToken) return;
            continue;
          }

          if (res.status === 200) {
            const data = await res.json();
            mergeMessages(data);
          }
        } catch (err) {
          await new Promise((r) => setTimeout(r, 5000));
        }
        await new Promise((r) => setTimeout(r, 2000));
      }
    };

    poll();

    return () => { pollingRef.current = false; };
  }, [isVerified]);

  return (
    <MessagesContext.Provider value={{ messages, loadChat, addMessage, unreadCounts, clearUnread }}>
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessages() {
  return useContext(MessagesContext);
}