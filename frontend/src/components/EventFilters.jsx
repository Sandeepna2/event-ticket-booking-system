import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

export default function EventFilters({ filters, onChange, onSearch, onReset }) {
  const handleField = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    onChange({ ...filters, [field]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            aria-label="Search by event name"
            placeholder="Search event name (e.g., Synthwave, Summit)..."
            value={filters.name}
            onChange={handleField("name")}
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="sm:w-56">
          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="Filter by venue..."
            value={filters.venue}
            onChange={handleField("venue")}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="sm:w-44">
          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={handleField("category")}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 capitalize"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="capitalize">
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filter
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1 border-t border-slate-100">
        <div>
          <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-500 mb-1">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={handleField("startDate")}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-500 mb-1">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={handleField("endDate")}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-500 mb-1">
            Min Price ($)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={filters.minPrice}
            onChange={handleField("minPrice")}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-500 mb-1">
            Max Price ($)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="0.01"
            placeholder="500"
            value={filters.maxPrice}
            onChange={handleField("maxPrice")}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-end pb-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.includePast}
              onChange={handleField("includePast")}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Include started / past events
          </label>
        </div>
      </div>
    </form>
  );
}
