import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from "lucide-react";
import { formatDateTime, formatPrice, getCategoryStyle, isEventStarted } from "../utils/formatters";

export default function MyBookingsPage({ bookings, loading, onCancelBooking, cancellingId }) {
  const confirmedCount = bookings.filter((b) => b.status === "confirmed").length;
  const totalTickets = bookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.tickets, 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review your ticket reservations and cancel eligible upcoming bookings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-xs text-sm">
            <span className="text-slate-500">Active Bookings: </span>
            <span className="font-bold text-slate-900">{confirmedCount}</span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-xs text-sm">
            <span className="text-slate-500">Active Tickets: </span>
            <span className="font-bold text-indigo-600">{totalTickets}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events to book your first tickets.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === "confirmed";
            const eventStarted = isEventStarted(booking.event.event_datetime);
            const canCancel = isConfirmed && !eventStarted;
            const categoryStyle = getCategoryStyle(booking.event.category);

            return (
              <div
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        isConfirmed
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {booking.status.toUpperCase()}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${categoryStyle.badge}`}
                    >
                      {booking.event.category}
                    </span>
                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {booking.event.event_code}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {formatDateTime(booking.event.event_datetime)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.booked_at)}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <div className="text-xs text-slate-500">
                      {booking.tickets} ticket{booking.tickets > 1 ? "s" : ""}
                    </div>
                    <div className="text-xl font-extrabold text-slate-900">
                      {formatPrice(booking.total_price)}
                    </div>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => onCancelBooking(booking.id)}
                      className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
                    >
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel Booking"}
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-400 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                      {!isConfirmed ? "Cancelled" : "Event Started"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
