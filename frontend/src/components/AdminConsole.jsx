import { Edit3, Plus, PlusCircle, ShieldCheck, Trash2 } from "lucide-react";
import { formatDateTime, formatPrice, isEventStarted } from "../utils/formatters";

export default function AdminConsole({
  events,
  onCreateClick,
  onEditClick,
  onAddSeatsClick,
  onDeleteClick,
}) {
  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Administrator Workspace
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Event Inventory & Seat Management
          </h1>
        </div>

        <button
          type="button"
          onClick={onCreateClick}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add New Event
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Event</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Seats</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {events.map((ev) => {
                const started = isEventStarted(ev.event_datetime);
                return (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600">
                      {ev.event_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{ev.name}</div>
                      <div className="text-xs text-slate-500">{ev.venue}</div>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-700">{ev.category}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {formatDateTime(ev.event_datetime)}
                      {started && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold">
                          Started
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {formatPrice(ev.ticket_price)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-bold ${
                          ev.seats_available === 0 ? "text-rose-600" : "text-slate-900"
                        }`}
                      >
                        {ev.seats_available}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAddSeatsClick(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClick(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClick(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No events found. Click &ldquo;Add New Event&rdquo; to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
