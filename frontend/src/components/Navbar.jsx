import { CalendarDays, LogOut, ShieldCheck, Ticket, UserCheck } from "lucide-react";

export default function Navbar({ user, activeTab, onTabChange, bookingsCount, onLogout }) {
  const isAdmin = user?.role === "admin";

  const navButtonClass = (tab) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
      activeTab === tab
        ? "bg-indigo-600 text-white shadow-sm"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onTabChange("events")}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">StagePass</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                Tickets
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onTabChange("events")}
              className={navButtonClass("events")}
            >
              <CalendarDays className="w-4 h-4" />
              Upcoming Events
            </button>
            <button
              type="button"
              onClick={() => onTabChange("bookings")}
              className={navButtonClass("bookings")}
            >
              <Ticket className="w-4 h-4" />
              My Bookings
              {bookingsCount > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activeTab === "bookings"
                      ? "bg-white/20 text-white"
                      : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  {bookingsCount}
                </span>
              )}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onTabChange("admin")}
                className={navButtonClass("admin")}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Console
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200">
            <UserCheck className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-medium text-slate-800">{user?.name}</span>
            <span
              className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                isAdmin ? "bg-amber-100 text-amber-800" : "bg-indigo-100 text-indigo-700"
              }`}
            >
              {user?.role}
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
        <button type="button" onClick={() => onTabChange("events")} className={navButtonClass("events")}>
          <CalendarDays className="w-4 h-4" />
          Events
        </button>
        <button type="button" onClick={() => onTabChange("bookings")} className={navButtonClass("bookings")}>
          <Ticket className="w-4 h-4" />
          My Bookings ({bookingsCount})
        </button>
        {isAdmin && (
          <button type="button" onClick={() => onTabChange("admin")} className={navButtonClass("admin")}>
            <ShieldCheck className="w-4 h-4" />
            Admin
          </button>
        )}
      </div>
    </header>
  );
}
