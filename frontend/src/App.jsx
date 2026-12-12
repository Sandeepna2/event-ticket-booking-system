import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, CalendarX2, Plus } from "lucide-react";
import { api } from "./api/client";
import AuthScreen from "./components/AuthScreen";
import Navbar from "./components/Navbar";
import EventFilters from "./components/EventFilters";
import EventCard from "./components/EventCard";
import BookModal from "./components/BookModal";
import MyBookingsPage from "./components/MyBookingsPage";
import AdminConsole from "./components/AdminConsole";
import EventFormModal from "./components/EventFormModal";
import AddSeatsModal from "./components/AddSeatsModal";

const DEFAULT_FILTERS = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
  includePast: false,
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("stagepass_token") || "");
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(Boolean(localStorage.getItem("stagepass_token")));
  const [activeTab, setActiveTab] = useState("events");

  const [events, setEvents] = useState([]);
  const [adminEvents, setAdminEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [bookingEvent, setBookingEvent] = useState(null);
  const [formEvent, setFormEvent] = useState(undefined); // undefined=closed, null=create, object=edit
  const [seatsEvent, setSeatsEvent] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4000);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("stagepass_token");
    setToken("");
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab("events");
  }, []);

  const loadEvents = useCallback(
    async (activeToken, activeFilters) => {
      setLoadingEvents(true);
      try {
        const hasSearchCriteria =
          activeFilters.name ||
          activeFilters.venue ||
          activeFilters.category ||
          activeFilters.startDate ||
          activeFilters.endDate ||
          activeFilters.minPrice !== "" ||
          activeFilters.maxPrice !== "";

        if (hasSearchCriteria) {
          const params = {
            name: activeFilters.name.trim(),
            venue: activeFilters.venue.trim(),
            category: activeFilters.category,
            start_date: activeFilters.startDate
              ? `${activeFilters.startDate}T00:00:00Z`
              : "",
            end_date: activeFilters.endDate
              ? `${activeFilters.endDate}T23:59:59Z`
              : "",
            min_price: activeFilters.minPrice,
            max_price: activeFilters.maxPrice,
            include_past: activeFilters.includePast ? "true" : "",
          };
          const data = await api.searchEvents(activeToken, params);
          setEvents(data);
        } else {
          const data = await api.getEvents(activeToken, activeFilters.includePast);
          setEvents(data);
        }
      } catch (err) {
        showToast(err.message || "Failed to load events.", "error");
      } finally {
        setLoadingEvents(false);
      }
    },
    [showToast]
  );

  const loadBookings = useCallback(
    async (activeToken) => {
      setLoadingBookings(true);
      try {
        const data = await api.getMyBookings(activeToken);
        setBookings(data);
      } catch (err) {
        showToast(err.message || "Failed to load bookings.", "error");
      } finally {
        setLoadingBookings(false);
      }
    },
    [showToast]
  );

  const loadAdminEvents = useCallback(async (activeToken) => {
    try {
      const data = await api.getEvents(activeToken, true);
      setAdminEvents(data);
    } catch {
      // Non-admin or transient error handled elsewhere
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const me = await api.getMe(token);
        if (cancelled) return;
        setUser(me);
        await Promise.all([
          loadEvents(token, DEFAULT_FILTERS),
          loadBookings(token),
          me.role === "admin" ? loadAdminEvents(token) : Promise.resolve(),
        ]);
      } catch {
        if (!cancelled) {
          handleLogout();
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, loadEvents, loadBookings, loadAdminEvents, handleLogout]);

  const handleAuthenticate = async (mode, credentials) => {
    const authData =
      mode === "register"
        ? await api.register(credentials)
        : await api.login({ email: credentials.email, password: credentials.password });
    localStorage.setItem("stagepass_token", authData.access_token);
    setToken(authData.access_token);
    setUser(authData.user);
    showToast(`Welcome, ${authData.user.name}!`);
  };

  const handleBookConfirm = async (eventId, tickets) => {
    await api.bookTickets(token, eventId, tickets);
    setBookingEvent(null);
    showToast(`Successfully booked ${tickets} ticket${tickets > 1 ? "s" : ""}!`);
    await Promise.all([
      loadEvents(token, filters),
      loadBookings(token),
      user?.role === "admin" ? loadAdminEvents(token) : Promise.resolve(),
    ]);
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      await api.cancelBooking(token, bookingId);
      showToast("Booking cancelled and seats restored.");
      await Promise.all([
        loadBookings(token),
        loadEvents(token, filters),
        user?.role === "admin" ? loadAdminEvents(token) : Promise.resolve(),
      ]);
    } catch (err) {
      showToast(err.message || "Could not cancel booking.", "error");
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveEvent = async (payload, existingId) => {
    if (existingId) {
      await api.updateEvent(token, existingId, payload);
      showToast("Event updated successfully.");
    } else {
      await api.createEvent(token, payload);
      showToast("New event created successfully.");
    }
    setFormEvent(undefined);
    await Promise.all([loadEvents(token, filters), loadAdminEvents(token)]);
  };

  const handleAddSeats = async (eventId, seats) => {
    await api.addSeats(token, eventId, seats);
    setSeatsEvent(null);
    showToast(`Added ${seats} seats to event.`);
    await Promise.all([loadEvents(token, filters), loadAdminEvents(token)]);
  };

  const handleDeleteEvent = async (eventToDelete) => {
    if (!window.confirm(`Delete "${eventToDelete.name}" (${eventToDelete.event_code})?`)) {
      return;
    }
    try {
      await api.deleteEvent(token, eventToDelete.id);
      showToast("Event deleted.");
      await Promise.all([
        loadEvents(token, filters),
        loadAdminEvents(token),
        loadBookings(token),
      ]);
    } catch (err) {
      showToast(err.message || "Failed to delete event.", "error");
    }
  };

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-medium text-slate-500">
        Loading StagePass...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticate={handleAuthenticate} />;
  }

  const isAdmin = user.role === "admin";
  const activeBookingsCount = bookings.filter((b) => b.status === "confirmed").length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        bookingsCount={activeBookingsCount}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold ${
              toast.type === "error"
                ? "bg-rose-50 text-rose-800 border-rose-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Upcoming Events
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Discover live concerts, conferences, sports finals, and theatre shows.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setFormEvent(null)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  Create Event
                </button>
              )}
            </div>

            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSearch={() => loadEvents(token, filters)}
              onReset={() => {
                setFilters(DEFAULT_FILTERS);
                loadEvents(token, DEFAULT_FILTERS);
              }}
            />

            {loadingEvents ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                Loading events...
              </div>
            ) : events.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <CalendarX2 className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="mt-3 text-base font-bold text-slate-900">No matching events</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try adjusting your search filters or check back soon for new listings.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={isAdmin}
                    onBook={setBookingEvent}
                    onEdit={setFormEvent}
                    onDelete={handleDeleteEvent}
                    onAddSeats={setSeatsEvent}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "bookings" && (
          <MyBookingsPage
            bookings={bookings}
            loading={loadingBookings}
            onCancelBooking={handleCancelBooking}
            cancellingId={cancellingId}
          />
        )}

        {activeTab === "admin" && isAdmin && (
          <AdminConsole
            events={adminEvents}
            onCreateClick={() => setFormEvent(null)}
            onEditClick={setFormEvent}
            onAddSeatsClick={setSeatsEvent}
            onDeleteClick={handleDeleteEvent}
          />
        )}
      </main>

      {bookingEvent && (
        <BookModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}

      {formEvent !== undefined && (
        <EventFormModal
          initialEvent={formEvent}
          onClose={() => setFormEvent(undefined)}
          onSave={handleSaveEvent}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </div>
  );
}
