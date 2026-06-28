const AUTH_SERVER = "http://localhost:8080/realms/e2ee";
const CLIENT_ID = "e2ee_front_end";
const REDIRECT_URI = "http://localhost:5173/callback";
const SCOPES = "openid offline_access";
const SIGNUP_REDIRECT_URI = "http://localhost:5173";

const AUTHORIZE_ENDPOINT = `${AUTH_SERVER}/protocol/openid-connect/auth`;
const TOKEN_ENDPOINT = `${AUTH_SERVER}/protocol/openid-connect/token`;

function generateRandomString(length = 64) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}
export function initiateSignup() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: "http://localhost:5173",
    response_type: "code",
  });

  window.location.href = `${AUTH_SERVER}/protocol/openid-connect/registrations?${params}`;
}
async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function initiateLogin() {
  const codeVerifier = generateRandomString();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateRandomString(16);

  sessionStorage.setItem("pkce_verifier", codeVerifier);
  sessionStorage.setItem("pkce_state", state);

  const params = new URLSearchParams({
      response_type: "code",
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      scope: SCOPES,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      prompt: "login",  // forces Keycloak to show login form every time
  });

  window.location.href = `${AUTHORIZE_ENDPOINT}?${params}`;
}

export async function handleCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const returnedState = params.get("state");
  const storedState = sessionStorage.getItem("pkce_state");
  const codeVerifier = sessionStorage.getItem("pkce_verifier");

  if (!code) throw new Error("No authorization code in callback.");
  if (returnedState !== storedState) throw new Error("State mismatch. Possible CSRF.");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: REDIRECT_URI,
    client_id: CLIENT_ID,
    code_verifier: codeVerifier,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Token exchange failed: ${err}`);
  }

  const tokens = await res.json();
  console.log(tokens);
  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);

  sessionStorage.removeItem("pkce_verifier");
  sessionStorage.removeItem("pkce_state");

  return tokens;
}

export function logout() {
  localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("isVerified");
    window.location.href = "/login";
}

export function getAccessToken() {
  return localStorage.getItem("access_token");
}

export function isAuthenticated() {
  return !!getAccessToken();
}
export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem("refresh_token");
  if (!refreshToken) {
    logout();
    return null;
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: CLIENT_ID,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    logout();
    return null;
  }

  const tokens = await res.json();
  localStorage.setItem("access_token", tokens.access_token);
  localStorage.setItem("refresh_token", tokens.refresh_token);
  return tokens.access_token;
}