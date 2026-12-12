import { useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { toLocalDateTimeInputValue } from "../utils/formatters";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

export default function EventFormModal({ initialEvent, onClose, onSave }) {
  const isEditing = Boolean(initialEvent);
  const [form, setForm] = useState({
    event_code: initialEvent?.event_code || "",
    name: initialEvent?.name || "",
    venue: initialEvent?.venue || "",
    category: initialEvent?.category || "concert",
    event_datetime: initialEvent
      ? toLocalDateTimeInputValue(initialEvent.event_datetime)
      : "",
    ticket_price: initialEvent ? String(initialEvent.ticket_price) : "",
    seats_available: initialEvent ? String(initialEvent.seats_available) : "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        event_code: form.event_code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        event_datetime: new Date(form.event_datetime).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: parseInt(form.seats_available, 10),
      };
      await onSave(payload, initialEvent?.id);
    } catch (err) {
      setError(err.message || "Unable to save event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-slate-900">
            {isEditing ? `Edit Event (${initialEvent.event_code})` : "Create New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-code" className="block text-xs font-semibold text-slate-700 mb-1">
                Event Code
              </label>
              <input
                id="ev-code"
                type="text"
                required
                placeholder="CON-2026-99"
                value={form.event_code}
                onChange={handleChange("event_code")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="ev-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                id="ev-category"
                value={form.category}
                onChange={handleChange("category")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white capitalize focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ev-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Event Name
            </label>
            <input
              id="ev-name"
              type="text"
              required
              placeholder="Electric Midnight Tour"
              value={form.name}
              onChange={handleChange("name")}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="ev-venue" className="block text-xs font-semibold text-slate-700 mb-1">
              Venue
            </label>
            <input
              id="ev-venue"
              type="text"
              required
              placeholder="Red Rocks Amphitheatre"
              value={form.venue}
              onChange={handleChange("venue")}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="ev-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Ticket Price ($)
              </label>
              <input
                id="ev-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={handleChange("ticket_price")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="ev-seats" className="block text-xs font-semibold text-slate-700 mb-1">
                Seats Available
              </label>
              <input
                id="ev-seats"
                type="number"
                required
                min="0"
                step="1"
                value={form.seats_available}
                onChange={handleChange("seats_available")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="ev-dt" className="block text-xs font-semibold text-slate-700 mb-1">
                Date & Time
              </label>
              <input
                id="ev-dt"
                type="datetime-local"
                required
                value={form.event_datetime}
                onChange={handleChange("event_datetime")}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
