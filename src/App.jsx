import { BrowserRouter, Routes, Route } from "react-router-dom";
import CallbackPage from "./pages/CallbackPage";
import LoginPage from "./pages/LoginPage";
import AadhaarVerificationPage from "./pages/AadhaarVerificationPage";
import MenuPage from "./pages/MenuPage";
import LandingPage from "./pages/LandingPage";
import SearchPage from "./pages/SearchPage";
import IncomingRequestsPage from "./pages/IncomingRequestsPage";
import ChatPage from "./pages/ChatPage";
import { AuthProvider } from "./context/AuthContext";
import { IncomingRequestsProvider } from "./context/IncomingRequestsContext";
import { MessagesProvider } from "./context/MessagesContext";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <IncomingRequestsProvider>
          <MessagesProvider>
            <Routes>
              <Route path="/callback" element={<CallbackPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/verify" element={<AadhaarVerificationPage />} />
              <Route path="/get/connections" element={<MenuPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/incoming-requests" element={<IncomingRequestsPage />} />
              <Route path="/chat/:userId" element={<ChatPage />} />
              <Route path="/" element={<LandingPage />} />
            </Routes>
          </MessagesProvider>
        </IncomingRequestsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
