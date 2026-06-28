import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import { useMessages } from "../context/MessagesContext";
import { encryptMessage, decryptMessage, fetchAndImportPublicKey, getPublicKeyBase64 } from "../crypto/keys";
import "./ChatPage.css";

async function tryDecrypt(ciphertext) {
  try {
    return await decryptMessage(ciphertext);
  } catch (err) {
    console.error("Decryption failed:", err.message);
    try {
      const pubKey = await getPublicKeyBase64();
      console.log("IndexedDB public key:", pubKey);
    } catch (e) {
      console.error("Could not read public key from IndexedDB:", e.message);
    }
    return ciphertext;
  }
}

export default function ChatPage() {
  const { userId: chatUserId } = useParams();
  const location = useLocation();
  const chatUsername = location.state?.username || "Chat";
  const { messages, loadChat, addMessage, clearUnread } = useMessages();

  const [input, setInput] = useState("");
  const [decryptedMessages, setDecryptedMessages] = useState([]);
  const [encryptError, setEncryptError] = useState(null);

  const bottomRef = useRef(null);
  const recipientPublicKeyRef = useRef(null);
  const myPublicKeyRef = useRef(null);
  const decryptedCacheRef = useRef({});

  const token = localStorage.getItem("access_token");
  const claims = token ? JSON.parse(atob(token.split(".")[1])) : {};
  const myId = claims.sub;

  const rawMessages = messages[chatUserId] || [];

  useEffect(() => {
    if (chatUserId) {
      loadChat(chatUserId);
      clearUnread(chatUserId);
    }
  }, [chatUserId]);

  useEffect(() => {
    if (rawMessages.length === 0) {
      setDecryptedMessages([]);
      return;
    }

    (async () => {
      // Debug: compare IndexedDB public key vs backend public key
      try {
        const indexedDBKey = await getPublicKeyBase64();
        const backendKey = await fetch(`http://localhost:9090/keys/${myId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).then(r => r.json()).then(d => d.publicKey);

        console.log("IndexedDB public key (first 50):", indexedDBKey.substring(0, 50));
        console.log("Backend public key (first 50):", backendKey.substring(0, 50));
        console.log("Keys match:", indexedDBKey === backendKey);
      } catch (err) {
        console.error("Key comparison failed:", err.message);
      }

      const results = await Promise.all(
        rawMessages.map(async (msg) => {
          if (decryptedCacheRef.current[msg.messageId]) {
            return { ...msg, plaintext: decryptedCacheRef.current[msg.messageId] };
          }

          let plaintext;
          if (msg.senderId === myId) {
            plaintext = msg.sentMessage ? await tryDecrypt(msg.sentMessage) : "[old message]";
          } else {
            plaintext = msg.receivedMessage ? await tryDecrypt(msg.receivedMessage) : "[old message]";
          }

          decryptedCacheRef.current[msg.messageId] = plaintext;
          return { ...msg, plaintext };
        })
      );
      setDecryptedMessages(results);
    })();
  }, [rawMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [decryptedMessages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    setEncryptError(null);

    try {
      if (!recipientPublicKeyRef.current) {
        recipientPublicKeyRef.current = await fetchAndImportPublicKey(chatUserId, token);
      }
      if (!myPublicKeyRef.current) {
        myPublicKeyRef.current = await fetchAndImportPublicKey(myId, token);
      }

      const receivedMessage = await encryptMessage(text, recipientPublicKeyRef.current);
      const sentMessage = await encryptMessage(text, myPublicKeyRef.current);
      const messageId = crypto.randomUUID();

      decryptedCacheRef.current[messageId] = text;

      const msg = {
        senderId: myId,
        receiverId: chatUserId,
        receivedMessage,
        sentMessage,
        messageId,
        sentAt: new Date().toISOString(),
      };

      addMessage(chatUserId, msg);

      await fetch("http://localhost:9090/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(msg),
      });
    } catch (err) {
      console.error("Send failed:", err);
      setEncryptError("Failed to encrypt or send. Does this user have a public key?");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-layout">

      <div className="chat-header">
        <div className="chat-header-avatar">
          {chatUsername.charAt(0).toUpperCase()}
        </div>
        <span className="chat-header-name">{chatUsername}</span>
      </div>

      <div className="messages-container">
        {decryptedMessages.length === 0 && (
          <p className="no-messages">No messages yet. Say hello!</p>
        )}
        {decryptedMessages.map((msg) => {
          const isMine = msg.senderId === myId;
          const time = isMine
            ? msg.receivedAt
              ? new Date(msg.receivedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "Sent"
            : msg.sentAt
              ? new Date(msg.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "";

          return (
            <div key={msg.messageId} className={`bubble-wrapper ${isMine ? "mine" : "theirs"}`}>
              <div className={`bubble ${isMine ? "mine" : "theirs"}`}>
                {msg.plaintext}
              </div>
              <span className="timestamp">{time}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {encryptError && (
        <p style={{ color: "red", padding: "0 1rem", fontSize: "0.85rem" }}>{encryptError}</p>
      )}

      <div className="input-bar">
        <input
          className="message-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
        />
        <button className="send-btn" onClick={sendMessage}>
          Send
        </button>
      </div>
    </div>
  );
}