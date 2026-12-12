import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AuthScreen from "../components/AuthScreen";
import EventCard from "../components/EventCard";
import BookModal from "../components/BookModal";
import MyBookingsPage from "../components/MyBookingsPage";

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

describe("StagePass Frontend Components", () => {
  it("toggles between Sign In and Create Account forms on AuthScreen", () => {
    render(<AuthScreen onAuthenticate={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByRole("heading", { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it("disables Book button on EventCard when event is sold out or already started", () => {
    const soldOutEvent = {
      id: 1,
      event_code: "SOLD-1",
      name: "Derby Finals",
      venue: "National Stadium",
      category: "sports",
      event_datetime: FUTURE_DATE,
      ticket_price: 100,
      seats_available: 0,
    };

    const { rerender } = render(
      <EventCard
        event={soldOutEvent}
        isAdmin={false}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();

    const startedEvent = { ...soldOutEvent, event_code: "PAST-1", seats_available: 25, event_datetime: PAST_DATE };
    rerender(
      <EventCard
        event={startedEvent}
        isAdmin={false}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /event started/i })).toBeDisabled();

    const upcomingEvent = { ...soldOutEvent, event_code: "UP-1", seats_available: 15, event_datetime: FUTURE_DATE };
    rerender(
      <EventCard
        event={upcomingEvent}
        isAdmin={false}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /book tickets/i })).toBeEnabled();
  });

  it("updates total price dynamically in BookModal and submits selected tickets", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const event = {
      id: 10,
      event_code: "CON-10",
      name: "Synthwave Live",
      venue: "Skyline Arena",
      category: "concert",
      event_datetime: FUTURE_DATE,
      ticket_price: 50,
      seats_available: 10,
    };

    render(<BookModal event={event} onClose={vi.fn()} onConfirm={onConfirm} />);
    expect(screen.getByText("$50.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /increase tickets/i }));
    expect(screen.getByText("$100.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /book 2 tickets/i }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(10, 2);
    });
  });

  it("shows Cancel button only for confirmed upcoming bookings on MyBookingsPage", () => {
    const bookings = [
      {
        id: 1,
        tickets: 2,
        total_price: 160,
        status: "confirmed",
        booked_at: new Date().toISOString(),
        event: {
          id: 1,
          event_code: "UP-1",
          name: "Upcoming Concert",
          venue: "Main Hall",
          category: "concert",
          event_datetime: FUTURE_DATE,
        },
      },
      {
        id: 2,
        tickets: 1,
        total_price: 80,
        status: "cancelled",
        booked_at: new Date().toISOString(),
        event: {
          id: 2,
          event_code: "CAN-2",
          name: "Cancelled Show",
          venue: "Side Hall",
          category: "theatre",
          event_datetime: FUTURE_DATE,
        },
      },
    ];

    render(
      <MyBookingsPage
        bookings={bookings}
        loading={false}
        onCancelBooking={vi.fn()}
        cancellingId={null}
      />
    );

    const cancelButtons = screen.getAllByRole("button", { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText("Upcoming Concert")).toBeInTheDocument();
    expect(screen.getByText("Cancelled Show")).toBeInTheDocument();
  });
});
