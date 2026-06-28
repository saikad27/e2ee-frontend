import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { generateAndStoreKeyPair, uploadPublicKey } from "../crypto/keys";
import { useAuth } from "../context/AuthContext";
import "./AadhaarVerificationPage.css";

export default function AadhaarVerificationPage() {
    const [aadhaar, setAadhaar] = useState("");
    const [isFocused, setIsFocused] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [otp, setOtp] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [resendTimer, setResendTimer] = useState(0);
    const navigate = useNavigate();
    const token = localStorage.getItem("access_token");
    const { setIsVerified } = useAuth();

    useEffect(() => {
        if (resendTimer <= 0) return;
        const interval = setInterval(() => {
            setResendTimer((prev) => prev - 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [resendTimer]);

    const getMaskedAadhaar = (value) => {
        if (value.length <= 4) return value;
        return "XXXX XXXX " + value.slice(-4);
    };

    const handleGetOtp = async () => {
        setError("");
        setMessage("");
        const res = await fetch("http://localhost:9090/get/otp", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            setOtpSent(true);
            setResendTimer(30);
            setMessage("OTP sent to your Aadhaar-linked email address.");
        } else {
            setError("Failed to send OTP. Please try again.");
        }
    };

    const handleVerifyAndRegister = async () => {
        setError("");
        setMessage("");

        const otpRes = await fetch("http://localhost:9090/verify/otp", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ otp })
        });

        if (!otpRes.ok) {
            setError("Invalid OTP. Please try again.");
            return;
        }

        const aadhaarRes = await fetch("http://localhost:9090/register/aadhaar", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(aadhaar)
        });

        if (!aadhaarRes.ok) {
            setError("Aadhaar is already in use. Please use a different one.");
            return;
        }

        try {
            console.log("Generating key pair...");
            const publicKeyBase64 = await generateAndStoreKeyPair();
            console.log("Key generated, uploading...");
            await uploadPublicKey(publicKeyBase64, token);
            console.log("Upload successful");
        } catch (e) {
            console.error("Key generation/upload failed:", e);
        }

        setIsVerified(true);
        navigate("/get/connections");
    };

    return (
        <div className="verify-layout">
            <div className="verify-card">
                <h2 className="verify-title">Aadhaar Verification</h2>

                <input
                    className="verify-input"
                    type="text"
                    maxLength={isFocused ? 12 : 14}
                    value={isFocused ? aadhaar : getMaskedAadhaar(aadhaar)}
                    onChange={e => setAadhaar(e.target.value.replace(/\D/g, ""))}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Enter 12-digit Aadhaar number"
                />

                {aadhaar.length === 12 && !otpSent && (
                    <button className="verify-btn" onClick={handleGetOtp}>Get OTP</button>
                )}

                {message && <p className="verify-message">{message}</p>}
                {error && <p className="verify-error">{error}</p>}

                {otpSent && (
                    <>
                        <input
                            className="verify-input"
                            type="text"
                            value={otp}
                            onChange={e => setOtp(e.target.value)}
                            placeholder="Enter OTP"
                        />
                        <button className="verify-btn" onClick={handleVerifyAndRegister}>
                            Verify & Register
                        </button>
                        <div>
                            {resendTimer > 0 ? (
                                <p className="resend-timer">Resend OTP in {resendTimer}s</p>
                            ) : (
                                <button className="resend-btn" onClick={handleGetOtp}>
                                    Resend OTP
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}