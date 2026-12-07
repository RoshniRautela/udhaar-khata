const router = require("express").Router();
const {
  addTransaction, getCustomerTransactions, deleteTransaction, getSummary,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/auth");

router.route("/customers/:customerId/transactions")
  .get(protect, getCustomerTransactions)
  .post(protect, addTransaction);

router.delete("/transactions/:id", protect, deleteTransaction);
router.get("/summary", protect, getSummary);

module.exports = router;