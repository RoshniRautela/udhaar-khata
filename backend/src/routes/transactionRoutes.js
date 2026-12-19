const router = require("express").Router();
const { createTransaction, getCustomerTransactions, getSummary } = require("../controllers/transactionController");
const { protect } = require("../middleware/auth");

router.post("/transactions", protect, createTransaction);
router.get("/customers/:customerId/transactions", protect, getCustomerTransactions);
router.get("/summary", protect, getSummary);

module.exports = router;