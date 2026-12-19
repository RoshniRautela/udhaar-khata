import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import Navbar from "../components/Navbar";
import PaymentForm from "../components/PaymentForm";
import { formatINR, formatDateTime } from "../utils/format";

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [notice, setNotice] = useState(null);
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

  useEffect(() => { load(); }, [load]);

  const handlePaymentSaved = async (result) => {
    setShowPayment(false);
    setNotice(result.message);
    await load();
  };

  const deleteCustomer = async () => {
    if (!window.confirm("Delete this customer and ALL their ledger entries? This cannot be undone.")) return;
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
                  {balance > 0 ? "Outstanding Udhaar" : balance < 0 ? "Paid in advance" : "All settled"}
                </p>
                <p className={`text-3xl font-bold ${balance > 0 ? "text-red-600" : balance < 0 ? "text-emerald-600" : "text-gray-400"}`}>
                  {formatINR(Math.abs(balance))}
                </p>
              </div>
            </div>

            {!showPayment && (
              <div className="grid grid-cols-2 gap-3">
                <Link to={`/billing?customer=${id}`} className="bg-red-600 text-white py-3 rounded-xl font-medium text-center">
                  New Udhaar
                </Link>
                <button onClick={() => { setShowPayment(true); setNotice(null); }} className="bg-emerald-600 text-white py-3 rounded-xl font-medium">
                  Payment received
                </button>
              </div>
            )}

            {showPayment && (
              <PaymentForm customerId={id} onSaved={handlePaymentSaved} onCancel={() => setShowPayment(false)} />
            )}

            {notice && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm space-y-2">
                {notice.status === "failed" && <p className="text-red-600">Saved, but the message failed: {notice.error}</p>}
                {notice.status === "simulated" && <p>Payment saved. Message simulated (see the server console).</p>}
                {notice.status === "sent" && <p>Payment saved. Confirmation sent to the customer.</p>}
                {notice.status === "link" && (
                  <>
                    <p>Payment saved.</p>
                    <a href={notice.link} target="_blank" rel="noreferrer" className="inline-block bg-emerald-600 text-white px-3 py-2 rounded-lg">
                      Open WhatsApp
                    </a>
                  </>
                )}
              </div>
            )}

            <div>
              <h2 className="font-semibold text-gray-800 mb-2">Ledger statement</h2>
              {data.transactions.length === 0 ? (
                <p className="text-center text-gray-500 py-8 bg-white border rounded-xl">No entries yet.</p>
              ) : (
                <div className="bg-white border rounded-xl overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs text-gray-500 border-b">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Item</th>
                        <th className="px-3 py-2 text-right">Udhaar</th>
                        <th className="px-3 py-2 text-right">Paid</th>
                        <th className="px-3 py-2 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.transactions.map((t) => (
                        <tr key={t._id}>
                          <td className="px-3 py-2 whitespace-nowrap text-gray-500">{formatDateTime(t.createdAt)}</td>
                          <td className="px-3 py-2">
                            {t.productName}
                            {t.note && <span className="block text-xs text-gray-400">{t.note}</span>}
                            {t.messageStatus === "failed" && <span className="block text-xs text-red-500">message failed</span>}
                          </td>
                          <td className="px-3 py-2 text-right text-red-600">{t.type === "credit" ? formatINR(t.amount) : ""}</td>
                          <td className="px-3 py-2 text-right text-emerald-600">{t.type === "payment" ? formatINR(t.amount) : ""}</td>
                          <td className="px-3 py-2 text-right font-medium">{formatINR(t.newBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}