const money = (n) =>
  Number(n).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const formatWhen = (d = new Date()) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

exports.creditMessage = ({ customerName, amount, productName, prevBalance, newBalance, storeName, storePhone, when }) =>
  `Dear ${customerName}, Rs. ${money(amount)} has been added to your Udhaar khata for '${productName}'.\n` +
  `Previous Unpaid Balance: Rs. ${money(prevBalance)}\n` +
  `Total Outstanding Balance: Rs. ${money(newBalance)}\n` +
  `- ${storeName}. For queries, contact ${storePhone}.\n` +
  `Date: ${formatWhen(when)}`;

exports.paymentMessage = ({ customerName, amount, newBalance, storeName, storePhone, when }) => {
  const remaining =
    newBalance < 0
      ? `You have an advance of Rs. ${money(-newBalance)}.`
      : `Remaining balance is Rs. ${money(newBalance)}.`;
  return (
    `Dear ${customerName}, Received Rs. ${money(amount)}. ${remaining}\n` +
    `- ${storeName}. For queries, contact ${storePhone}.\n` +
    `Date: ${formatWhen(when)}`
  );
};