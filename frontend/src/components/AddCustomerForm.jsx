import { useState } from "react";
import api from "../api";

export default function AddCustomerForm({ onAdded, onCancel }) {
  const [form, setForm] = useState({ name: "", phone: "", address: "", openingBalance: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/customers", form);
      onAdded();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add customer");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 space-y-3">
      <h2 className="font-semibold text-gray-800">New customer</h2>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

      <input className="w-full border rounded-lg px-3 py-2" name="name" placeholder="Name *" value={form.name} onChange={update} required />
      <input className="w-full border rounded-lg px-3 py-2" name="phone" placeholder="Phone * (used for messages)" value={form.phone} onChange={update} required />
      <input className="w-full border rounded-lg px-3 py-2" name="address" placeholder="Address (optional)" value={form.address} onChange={update} />
      <input className="w-full border rounded-lg px-3 py-2" name="openingBalance" type="number" min="0" step="0.01" placeholder="Existing dues from notebook (optional, ₹)" value={form.openingBalance} onChange={update} />

      <div className="flex gap-2">
        <button disabled={submitting} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-medium disabled:opacity-60">
          {submitting ? "Saving..." : "Save customer"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border text-gray-600">Cancel</button>
      </div>
    </form>
  );
}