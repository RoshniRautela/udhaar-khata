import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import TransactionForm from "../components/TransactionForm";
import { formatINR, formatDate } from "../utils/format";

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null); // { customer, balance, transactions }
  const [formType, setFormType] = useState(null); // "credit" | "payment" | null
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/customers/${id}/transactions`);
      setData(res.data);
      setError("");
    } catch (err) {
      setError(err.response?.status === 404 ? "Customer not found" : "Could not load customer");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = async () => {
    setFormType(null);
    await load();
  };

  const deleteTransaction = async (txId) => {
    if (!window.confirm("Delete this entry? The balance will be recalculated.")) return;
    try {
      await api.delete(`/transactions/${txId}`);
      await load();
    } catch {
      setError("Could not delete entry");
    }
  };

  const deleteCustomer = async () => {
    if (!window.confirm("Delete this customer and ALL their entries? This cannot be undone.")) return;
    try {
      await api.delete(`/customers/${id}`);
      navigate("/");
    } catch {
      setError("Could not delete customer");
    }
  };

  const balance = data?.balance || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-800">← Back to customers</Link>

        {loading && <p className="text-gray-500">Loading...</p>}
        {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        {data && (
          <>
            {/* Header + balance */}
            <div className="bg-white border rounded-xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold text-gray-800">{data.customer.name}</h1>
                  {data.customer.phone && <p className="text-sm text-gray-500">{data.customer.phone}</p>}
                  {data.customer.address && <p className="text-sm text-gray-500">{data.customer.address}</p>}
                </div>
                <button onClick={deleteCustomer} className="text-xs text-gray-400 hover:text-red-600">
                  Delete customer
                </button>
              </div>

              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-500">
                  {balance > 0 ? "You will get" : balance < 0 ? "Paid in advance" : "All settled"}
                </p>
                <p
                  className={`text-3xl font-bold ${
                    balance > 0 ? "text-red-600" : balance < 0 ? "text-emerald-600" : "text-gray-400"
                  }`}
                >
                  {formatINR(Math.abs(balance))}
                </p>
              </div>
            </div>

            {/* Action buttons */}
            {!formType && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setFormType("credit")}
                  className="bg-red-600 text-white py-3 rounded-xl font-medium"
                >
                  You gave ₹
                </button>
                <button
                  onClick={() => setFormType("payment")}
                  className="bg-emerald-600 text-white py-3 rounded-xl font-medium"
                >
                  You got ₹
                </button>
              </div>
            )}

            {formType && (
              <TransactionForm
                customerId={id}
                type={formType}
                onSaved={handleSaved}
                onCancel={() => setFormType(null)}
              />
            )}

            {/* History */}
            <div>
              <h2 className="font-semibold text-gray-800 mb-2">History</h2>
              {data.transactions.length === 0 ? (
                <p className="text-center text-gray-500 py-8 bg-white border rounded-xl">
                  No entries yet.
                </p>
              ) : (
                <ul className="bg-white border rounded-xl divide-y">
                  {data.transactions.map((t) => (
                    <li key={t._id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm text-gray-800">{t.note || (t.type === "credit" ? "Credit given" : "Payment received")}</p>
                        <p className="text-xs text-gray-500">{formatDate(t.date)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className={`font-semibold ${t.type === "credit" ? "text-red-600" : "text-emerald-600"}`}>
                          {t.type === "credit" ? "" : "−"}
                          {formatINR(t.amount)}
                        </p>
                        <button
                          onClick={() => deleteTransaction(t._id)}
                          className="text-xs text-gray-400 hover:text-red-600"
                          aria-label="Delete entry"
                        >
                          ✕
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}