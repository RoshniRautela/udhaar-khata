import { useState } from "react";
import api from "../api";

export default function TransactionForm({ customerId, type, onSaved, onCancel }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isCredit = type === "credit";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter an amount greater than 0");
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/customers/${customerId}/transactions`, {
        type,
        amount: amt,
        note,
        date,
      });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save transaction");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 space-y-3">
      <h2 className={`font-semibold ${isCredit ? "text-red-600" : "text-emerald-600"}`}>
        {isCredit ? "You gave credit (udhaar diya)" : "You received payment (paisa mila)"}
      </h2>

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
        placeholder="Note (optional), e.g. Rice and dal"
        maxLength={200}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <input
        className="w-full border rounded-lg px-3 py-2"
        type="date"
        max={new Date().toISOString().slice(0, 10)}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />

      <div className="flex gap-2">
        <button
          disabled={submitting}
          className={`flex-1 text-white py-2 rounded-lg font-medium disabled:opacity-60 ${
            isCredit ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          {submitting ? "Saving..." : "Save"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border text-gray-600">
          Cancel
        </button>
      </div>
    </form>
  );
}