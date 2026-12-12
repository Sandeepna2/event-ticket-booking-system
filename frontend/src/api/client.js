const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, { method = "GET", body, token, params } = {}) {
  let url = `${API_BASE}${path}`;
  if (params) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    if (qs) {
      url += `?${qs}`;
    }
  }

  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    if (data?.detail) {
      message = Array.isArray(data.detail)
        ? data.detail.map((item) => item.msg || JSON.stringify(item)).join("; ")
        : String(data.detail);
    }
    throw new ApiError(message, response.status);
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  getMe: (token) => request("/auth/me", { token }),

  getEvents: (token, includePast = false) =>
    request("/events", { token, params: includePast ? { include_past: true } : undefined }),

  searchEvents: (token, filters) =>
    request("/events/search", { token, params: filters }),

  createEvent: (token, payload) =>
    request("/events", { method: "POST", token, body: payload }),

  updateEvent: (token, eventId, payload) =>
    request(`/events/${eventId}`, { method: "PUT", token, body: payload }),

  deleteEvent: (token, eventId) =>
    request(`/events/${eventId}`, { method: "DELETE", token }),

  addSeats: (token, eventId, seats) =>
    request(`/events/${eventId}/add-seats`, { method: "POST", token, body: { seats } }),

  bookTickets: (token, eventId, tickets) =>
    request(`/events/${eventId}/book`, { method: "POST", token, body: { tickets } }),

  getMyBookings: (token) => request("/bookings/me", { token }),

  cancelBooking: (token, bookingId) =>
    request(`/bookings/${bookingId}/cancel`, { method: "POST", token }),
};
