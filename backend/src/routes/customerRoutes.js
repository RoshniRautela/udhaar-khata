const router = require("express").Router();
const {
  createCustomer, getCustomers, getCustomer, updateCustomer, deleteCustomer,
} = require("../controllers/customerController");
const { protect } = require("../middleware/auth");

router.use(protect); // every customer route requires login

router.route("/").get(getCustomers).post(createCustomer);
router.route("/:id").get(getCustomer).put(updateCustomer).delete(deleteCustomer);

module.exports = router;