import { useState } from "react";
import api from "../api";

export default function PaymentForm({ customerId, onSaved, onCancel }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/transactions", { customerId, type: "payment", amount, note });
      onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save payment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 space-y-3">
      <h2 className="font-semibold text-emerald-600">Payment received (paisa mila)</h2>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

      <input
        className="w-full border rounded-lg px-3 py-2 text-lg"
        type="number"
        inputMode="decimal"
        min="0.01"
        step="0.01"
        placeholder="Amount (₹)"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        autoFocus
        required
      />
      <input
        className="w-full border rounded-lg px-3 py-2"
        placeholder="Note (optional), e.g. Cash / UPI"
        maxLength={200}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex gap-2">
        <button disabled={submitting} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-medium disabled:opacity-60">
          {submitting ? "Saving..." : "Save & notify"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border text-gray-600">Cancel</button>
      </div>
    </form>
  );
}