import { useState } from "react";
import { AlertCircle, Minus, Plus, Ticket, X } from "lucide-react";
import { formatDateTime, formatPrice } from "../utils/formatters";

export default function BookModal({ event, onClose, onConfirm }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!event) return null;

  const maxSeats = event.seats_available;
  const totalPrice = Number(event.ticket_price) * tickets;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err.message || "Unable to complete booking.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-indigo-600" />
            <h2 id="book-modal-title" className="text-lg font-bold text-slate-900">
              Confirm Ticket Booking
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Close booking dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-xs font-mono font-semibold text-indigo-600">{event.event_code}</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">{event.name}</div>
            <div className="text-xs text-slate-500 mt-1">
              {event.venue} &bull; {formatDateTime(event.event_datetime)}
            </div>
            <div className="mt-2 text-xs font-medium text-slate-600">
              {maxSeats} seats available &bull; {formatPrice(event.ticket_price)} per ticket
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="ticket-count" className="block text-sm font-semibold text-slate-700 mb-2">
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="w-10 h-10 rounded-xl border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Decrease tickets"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                required
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 1 : Math.max(1, Math.min(maxSeats, val)));
                }}
                className="w-24 text-center py-2 rounded-xl border border-slate-300 text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                className="w-10 h-10 rounded-xl border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Increase tickets"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-sm font-medium text-slate-600">Total Price</span>
            <span className="text-2xl font-extrabold text-indigo-600">{formatPrice(totalPrice)}</span>
          </div>

          <div className="flex gap-3 pt-1">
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
              {submitting ? "Booking..." : `Book ${tickets} Ticket${tickets > 1 ? "s" : ""}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
