import { formatINR } from "../utils/format";

export default function SummaryCards({ summary }) {
  const cards = [
    { label: "You will get", value: formatINR(summary.totalOutstanding), color: "text-red-600" },
    { label: "Paid in advance", value: formatINR(summary.totalAdvance), color: "text-emerald-600" },
    { label: "Customers with dues", value: summary.customersWithDues, color: "text-gray-800" },
    { label: "Total customers", value: summary.totalCustomers, color: "text-gray-800" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-white rounded-xl border p-4">
          <p className="text-xs text-gray-500">{c.label}</p>
          <p className={`text-xl font-bold mt-1 ${c.color}`}>{c.value}</p>
        </div>
      ))}
    </div>
  );
}