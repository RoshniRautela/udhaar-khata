import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import SummaryCards from "../components/SummaryCards";
import AddCustomerForm from "../components/AddCustomerForm";
import { formatINR } from "../utils/format";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    const res = await api.get("/summary");
    setSummary(res.data);
  }, []);

  const loadCustomers = useCallback(async (q = "") => {
    const res = await api.get("/customers", { params: q ? { search: q } : {} });
    setCustomers(res.data);
  }, []);

  // Initial load
  useEffect(() => {
    Promise.all([loadSummary(), loadCustomers()])
      .catch(() => setError("Could not load data"))
      .finally(() => setLoading(false));
  }, [loadSummary, loadCustomers]);

  // Debounced search: waits 300ms after typing stops
  useEffect(() => {
    const t = setTimeout(() => {
      loadCustomers(search).catch(() => setError("Could not search customers"));
    }, 300);
    return () => clearTimeout(t);
  }, [search, loadCustomers]);

  const handleAdded = async () => {
    setShowForm(false);
    await Promise.all([loadSummary(), loadCustomers(search)]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <>
            {summary && <SummaryCards summary={summary} />}

            <div className="flex gap-2">
              <input
                className="flex-1 border rounded-lg px-3 py-2 bg-white"
                placeholder="Search customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                onClick={() => setShowForm((s) => !s)}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium"
              >
                + Add
              </button>
              <button>
                <Link to="/billing" className="bg-gray-800 text-white px-4 py-2 rounded-lg font-medium">New bill</Link>
              </button>
            </div>

            {showForm && <AddCustomerForm onAdded={handleAdded} onCancel={() => setShowForm(false)} />}

            {customers.length === 0 ? (
              <p className="text-center text-gray-500 py-10">
                {search ? "No customers match your search." : "No customers yet. Tap + Add to create one."}
              </p>
            ) : (
              <ul className="bg-white border rounded-xl divide-y">
                {customers.map((c) => (
                  <li key={c._id}>
                    <Link to={`/customers/${c._id}`} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                      <div>
                        <p className="font-medium text-gray-800">{c.name}</p>
                        {c.phone && <p className="text-xs text-gray-500">{c.phone}</p>}
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${c.currentBalance > 0 ? "text-red-600" : c.currentBalance < 0 ? "text-emerald-600" : "text-gray-400"}`}>
                          {formatINR(Math.abs(c.currentBalance))}
                        </p>
                        <p className="text-xs text-gray-500">
                          {c.currentBalance > 0 ? "You will get" : c.currentBalance < 0 ? "Advance" : "Settled"}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}