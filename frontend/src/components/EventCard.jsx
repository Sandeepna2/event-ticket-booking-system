import { Calendar, Edit3, MapPin, PlusCircle, Ticket, Trash2, Users } from "lucide-react";
import { formatDateTime, formatPrice, getCategoryStyle, isEventStarted } from "../utils/formatters";

export default function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}) {
  const soldOut = event.seats_available <= 0;
  const started = isEventStarted(event.event_datetime);
  const disabled = soldOut || started;
  const categoryStyle = getCategoryStyle(event.category);

  let bookLabel = "Book Tickets";
  if (started) {
    bookLabel = "Event Started";
  } else if (soldOut) {
    bookLabel = "Sold Out";
  }

  return (
    <article className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col">
      <div className={`h-2 bg-gradient-to-r ${categoryStyle.accent}`} />
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${categoryStyle.badge}`}
            >
              {event.category}
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
              {event.event_code}
            </span>
          </div>

          <h3 className="mt-3 text-lg font-bold text-slate-900 leading-snug">{event.name}</h3>

          <div className="mt-3 space-y-1.5 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{formatDateTime(event.event_datetime)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
              <span
                className={
                  soldOut
                    ? "text-rose-600 font-semibold"
                    : event.seats_available <= 10
                    ? "text-amber-600 font-semibold"
                    : "text-slate-700 font-medium"
                }
              >
                {soldOut ? "0 seats remaining" : `${event.seats_available} seats available`}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                Ticket Price
              </div>
              <div className="text-xl font-extrabold text-slate-900">
                {formatPrice(event.ticket_price)}
              </div>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onBook(event)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                disabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm cursor-pointer"
              }`}
            >
              <Ticket className="w-4 h-4" />
              {bookLabel}
            </button>
          </div>

          {isAdmin && (
            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Add Seats
              </button>
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
