// Access tokens stay in memory. The backend keeps refresh tokens in an HttpOnly cookie.
const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
let accessToken = null;
let refreshRequest = null;

class ApiError extends Error {
  constructor(message, status = 0, code = "") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function errorMessage(data, status) {
  if (typeof data?.detail === "string") return data.detail;
  if (data && typeof data === "object") {
    for (const value of Object.values(data)) {
      const message = Array.isArray(value) ? value.find((item) => typeof item === "string") : value;
      if (typeof message === "string") return message;
    }
  }
  return `Request failed (${status})`;
}

function authHeaders(extra = {}) {
  return {
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...extra,
  };
}

async function refreshAccessToken() {
  if (refreshRequest) return refreshRequest;
  refreshRequest = (async () => {
    try {
      const response = await fetch(`${API}/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        accessToken = null;
        return null;
      }
      const data = await response.json();
      accessToken = data.access || null;
      return accessToken;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshRequest = null;
    }
  })();
  return refreshRequest;
}

async function requestJson(path, options = {}, allowRefresh = true) {
  const headers = authHeaders(options.headers);
  const response = await fetch(API + path, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && allowRefresh && accessToken && path !== "/auth/refresh/" && path !== "/auth/login/" && path !== "/auth/register/") {
    const refreshed = await refreshAccessToken();
    if (refreshed) return requestJson(path, options, false);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) accessToken = null;
    if (response.status === 429) throw new ApiError("AI request limit reached. Please try again later.", 429, data.code);
    throw new ApiError(errorMessage(data, response.status), response.status, data.code);
  }
  return data;
}

async function requestChatStream(messages, onChunk, allowRefresh = true) {
  const response = await fetch(`${API}/ai/chat/stream/`, {
    method: "POST",
    headers: authHeaders({ Accept: "application/json" }),
    credentials: "include",
    body: JSON.stringify({ messages }),
  });
  if (response.status === 401 && allowRefresh && accessToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return requestChatStream(messages, onChunk, false);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(errorMessage(data, response.status), response.status, data.code);
  }
  if (!response.body) throw new ApiError("Streaming is unavailable in this browser. Please try again.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  const handleLine = (line) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "chunk") onChunk(event.text || "");
    else if (event.type === "error") throw new ApiError(event.detail || "The assistant is temporarily unavailable.", 0, event.code);
    else if (event.type === "done") completed = true;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      let newline;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        handleLine(line);
      }
      if (done) break;
    }
    if (buffer.trim()) handleLine(buffer);
    if (!completed) throw new ApiError("The assistant stream ended before the answer was complete.");
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
}

export const api = {
  restoreSession: refreshAccessToken,
  clearSession: () => { accessToken = null; },
  login: async (username, password) => {
    accessToken = null;
    const data = await requestJson("/auth/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }, false);
    accessToken = data.access;
    return data;
  },
  register: (account) => requestJson("/auth/register/", {
    method: "POST",
    body: JSON.stringify(account),
  }, false),
  me: () => requestJson("/auth/me/"),
  logout: async () => {
    const response = await requestJson("/auth/logout/", { method: "POST", body: JSON.stringify({}) });
    accessToken = null;
    return response;
  },
  symptoms: () => requestJson("/symptoms/"),
  predict: (symptoms) => requestJson("/predict/", { method: "POST", body: JSON.stringify({ symptoms }) }),
  history: () => requestJson("/history/"),
  remove: (id) => requestJson(`/history/${id}/`, { method: "DELETE" }),
  aiChat: (messages) => requestJson("/ai/chat/", { method: "POST", body: JSON.stringify({ messages }) }),
  aiChatStream: requestChatStream,
  explainPrediction: (prediction, symptoms) => requestJson("/ai/explain-prediction/", { method: "POST", body: JSON.stringify({ prediction, symptoms }) }),
};

export { ApiError };
