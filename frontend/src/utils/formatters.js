export function formatPrice(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount || 0));
}

export function formatDateTime(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function toLocalDateTimeInputValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function isEventStarted(isoString) {
  return new Date(isoString).getTime() <= Date.now();
}

export const CATEGORY_STYLES = {
  concert: {
    badge: "bg-violet-100 text-violet-800 border-violet-200",
    accent: "from-violet-600 to-fuchsia-600",
  },
  conference: {
    badge: "bg-indigo-100 text-indigo-800 border-indigo-200",
    accent: "from-indigo-600 to-sky-600",
  },
  sports: {
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    accent: "from-emerald-600 to-teal-600",
  },
  theatre: {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    accent: "from-amber-500 to-rose-600",
  },
};

export function getCategoryStyle(category) {
  const key = String(category || "").toLowerCase();
  return (
    CATEGORY_STYLES[key] || {
      badge: "bg-slate-100 text-slate-800 border-slate-200",
      accent: "from-slate-700 to-slate-900",
    }
  );
}
