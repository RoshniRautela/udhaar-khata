import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import { formatINR } from "../utils/format";

const STATUS_TEXT = {
  sent: "Message sent to the customer.",
  simulated: "Message simulated (see the server console).",
  link: "Tap below to send it on WhatsApp.",
  skipped: "No message sent.",
};

export default function Billing() {
  const [params] = useSearchParams();
  const preselect = params.get("customer");

  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("credit");
  const [product, setProduct] = useState("");
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get("/customers")
      .then((res) => {
        setCustomers(res.data);
        if (preselect) setSelected(res.data.find((c) => c._id === preselect) || null);
      })
      .catch(() => setError("Could not load customers"));
  }, [preselect]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return customers
      .filter((c) => c.name.toLowerCase().includes(q) || (c.phone || "").includes(q))
      .slice(0, 5);
  }, [customers, query]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (type === "credit" && !selected) {
      setError("Select a customer for an Udhaar entry");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/transactions", {
        customerId: selected?._id,
        type,
        productName: product,
        amount,
      });
      setResult(res.data);
      if (res.data.recorded) setSelected({ ...selected, currentBalance: res.data.balance });
      setProduct("");
      setAmount("");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const isCredit = type === "credit";

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-6 space-y-4">
        <h1 className="text-xl font-bold text-gray-800">New bill</h1>

        <div className="grid grid-cols-2 gap-2 bg-gray-200 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => { setType("credit"); setResult(null); }}
            className={`py-2 rounded-lg font-medium ${isCredit ? "bg-red-600 text-white" : "text-gray-600"}`}
          >
            CREDIT (Udhaar)
          </button>
          <button
            type="button"
            onClick={() => { setType("cash"); setResult(null); }}
            className={`py-2 rounded-lg font-medium ${!isCredit ? "bg-emerald-600 text-white" : "text-gray-600"}`}
          >
            CASH / PAID
          </button>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 space-y-3">
          {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

          {/* Customer picker */}
          {selected ? (
            <div className="flex items-center justify-between border rounded-lg px-3 py-2">
              <div>
                <p className="font-medium text-gray-800">{selected.name}</p>
                <p className="text-xs text-gray-500">
                  Current balance: {formatINR(selected.currentBalance)}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-sm text-gray-500">
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder={isCredit ? "Search customer by name or phone *" : "Customer (optional for cash)"}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {matches.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border rounded-lg mt-1 shadow divide-y">
                  {matches.map((c) => (
                    <li key={c._id}>
                      <button
                        type="button"
                        onClick={() => { setSelected(c); setQuery(""); }}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50"
                      >
                        <span className="font-medium">{c.name}</span>
                        <span className="text-xs text-gray-500 ml-2">{c.phone}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <input
            className="w-full border rounded-lg px-3 py-2"
            placeholder="Product / items *"
            maxLength={200}
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            required={isCredit}
          />
          <input
            className="w-full border rounded-lg px-3 py-2 text-lg"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="Amount (₹) *"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />

          <button
            disabled={submitting}
            className={`w-full text-white py-3 rounded-lg font-medium disabled:opacity-60 ${isCredit ? "bg-red-600" : "bg-emerald-600"}`}
          >
            {submitting ? "Saving..." : isCredit ? "Save Udhaar & notify customer" : "Complete cash sale"}
          </button>
        </form>

        {result && !result.recorded && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            {result.notice}
          </div>
        )}

        {result?.recorded && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm space-y-2">
            <p className="font-medium text-emerald-800">
              Udhaar recorded. New balance: {formatINR(result.balance)}
            </p>
            {result.message.status === "failed" ? (
              <p className="text-red-600">Saved, but the message failed: {result.message.error}</p>
            ) : (
              <p className="text-gray-700">{STATUS_TEXT[result.message.status]}</p>
            )}
            {result.message.link && (
              <a
                href={result.message.link}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-emerald-600 text-white px-3 py-2 rounded-lg"
              >
                Open WhatsApp
              </a>
            )}
          </div>
        )}
      </main>
    </div>
  );
}