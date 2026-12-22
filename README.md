# Udhaar Khata

A digital credit ledger for small shopkeepers. Record customer credit (udhaar), track outstanding balances, accept repayments, and automatically notify customers on WhatsApp or SMS.

**Live demo:** https://udhaar-khata-kappa.vercel.app
**API:** https://udhaar-khata-api.onrender.com/api/health

> The backend runs on a free hosting tier, so the first request after a period of inactivity can take up to a minute while the server wakes up.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Shopkeeper accounts** with secure signup and login (JWT, hashed passwords)
- **Customer directory** with name, phone, address and current outstanding balance; optional opening balance for dues from a paper notebook
- **Credit-only recording**: only Udhaar (credit) entries are saved. A cash sale shows a confirmation and is never stored and never messaged
- **Automatic notifications** on every credit entry, including the item, amount added, previous balance, new total and store details
- **Repayments** reduce the balance and send a payment confirmation
- **Customer ledger** with date, item, credit, payment and running balance
- **Dashboard** with total outstanding, advances, customers with dues and total customers
- **Pluggable messaging**: simulation, WhatsApp click-to-send link, Twilio SMS, or Twilio WhatsApp, switched by one environment variable
- **Data isolation**: every query is scoped to the logged-in shopkeeper, so one shop can never see another shop's data
- **Mobile-friendly** responsive UI

## Screenshots

| Billing | Ledger statement |
|---|---|
| ![Billing](docs/screenshots/billing.png) | ![Ledger](docs/screenshots/ledger.png) |

## Sample notification

```
Dear Sunita Sharma, Rs. 500 has been added to your Udhaar khata for 'Rice 5kg'.
Previous Unpaid Balance: Rs. 300
Total Outstanding Balance: Rs. 800
- Ramesh General Store. For queries, contact 9876543210.
Date: 22 Dec 2026, 4:30 pm
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Auth | JSON Web Tokens, bcrypt |
| Messaging | Twilio (SMS and WhatsApp) or WhatsApp click-to-send link |
| Hosting | Vercel (frontend), Render (API), MongoDB Atlas (database) |

## Design decisions

- **Atomic balance updates.** A customer's balance is updated with a single `$inc` operation, so two entries recorded at the same time cannot overwrite each other. The previous balance is derived from the updated value.
- **Append-only ledger.** Each transaction stores a snapshot of the previous and new balance. Transactions are not edited or deleted, so the statement always adds up. Mistakes are corrected with an opposite entry.
- **Credit-only rule enforced on the server.** The API returns before touching the database when a cash sale is submitted, so the rule cannot be bypassed from the client.
- **Notifications never block the ledger.** The entry is saved first, then the message is sent. A failed message is recorded on the transaction and shown to the user, and the entry stays saved.
- **Messaging behind one function.** `services/messenger.js` exposes a single `sendMessage` function and switches provider by `MESSAGE_MODE`, so adding a new provider means adding one case.
- **Tenant isolation.** Every query filters by the authenticated shopkeeper's id. A request for another shop's customer returns 404.

## Project structure

```
backend/
  server.js
  src/
    controllers/   auth, customer, transaction logic
    models/        User, Customer, Transaction
    routes/        auth, customer, transaction routes
    middleware/    auth.js (JWT protection)
    services/      messenger.js (SMS / WhatsApp / simulation)
    utils/         messages.js (message templates)
frontend/
  src/
    components/    Navbar, SummaryCards, AddCustomerForm, PaymentForm, ProtectRoute
    context/       AuthContext
    pages/         Login, Register, Dashboard, Billing, CustomerDetail
    utils/         format.js
```

## API overview

All routes except register, login and health require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Create a shopkeeper account |
| POST | `/api/auth/login` | Log in and receive a token |
| GET | `/api/auth/me` | Current shopkeeper |
| GET | `/api/customers` | List customers with balances (optional `?search=`) |
| POST | `/api/customers` | Add a customer (optional opening balance) |
| GET | `/api/customers/:id` | Get one customer |
| PUT | `/api/customers/:id` | Update name, phone or address |
| DELETE | `/api/customers/:id` | Delete a customer and their ledger |
| POST | `/api/transactions` | Record `credit`, `payment`, or a `cash` sale (cash is not saved) |
| GET | `/api/customers/:customerId/transactions` | Ledger statement and balance |
| GET | `/api/summary` | Dashboard totals |

Example credit entry:

```json
POST /api/transactions
{
  "customerId": "<customer id>",
  "type": "credit",
  "productName": "Rice 5kg",
  "amount": 500
}
```

## Run locally

**Requirements:** Node.js 18+, a MongoDB database (local or a free Atlas cluster)

```bash
git clone https://github.com/RoshniRautela/udhaar-khata.git
cd udhaar-khata
```

**Backend**

```bash
cd backend
npm install
```

Create `backend/.env` (see `.env.example`):

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
CLIENT_URL=http://localhost:5173
MESSAGE_MODE=simulate
DEFAULT_COUNTRY_CODE=91
```

```bash
npm run dev
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, the Vite dev server proxies `/api` to `http://localhost:5000`.

## Environment variables

**Backend**

| Variable | Description |
|---|---|
| `PORT` | Server port (default 5000) |
| `MONGO_URI` | MongoDB connection string, including the database name |
| `JWT_SECRET` | Secret used to sign tokens |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated |
| `MESSAGE_MODE` | `simulate`, `link`, `twilio-sms` or `twilio-whatsapp` |
| `DEFAULT_COUNTRY_CODE` | Country code added to 10-digit phone numbers (default 91) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Twilio credentials (Twilio modes only) |
| `TWILIO_SMS_FROM` | Twilio sender number for SMS |
| `TWILIO_WHATSAPP_FROM` | Twilio WhatsApp sender number |

**Frontend**

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API in production, for example `https://udhaar-khata-api.onrender.com/api`. Leave empty locally to use the dev proxy. |

## Messaging modes

| Mode | Behaviour |
|---|---|
| `simulate` | Prints the message in the server console. Good for development. |
| `link` | Returns a WhatsApp click-to-send link; the shopkeeper sends it from their own WhatsApp with one tap. No provider account needed. |
| `twilio-sms` | Sends an SMS through Twilio. Run `npm install twilio` in `backend`. In India, SMS also needs DLT registration. |
| `twilio-whatsapp` | Sends a WhatsApp message through Twilio. Business-initiated messages need approved templates in production. |

## Deployment

- **Database:** MongoDB Atlas (M0 free cluster, network access open to Render)
- **Backend:** Render web service, root directory `backend`, build `npm install`, start `npm start`
- **Frontend:** Vercel, root directory `frontend`, with `VITE_API_URL` set at build time and an SPA rewrite in `vercel.json`

## Roadmap

- Rate limiting and secure HTTP headers
- Automated tests for the balance logic
- PDF statements per customer
- Scheduled payment reminders
- UPI payment link or QR in reminders
- Hindi and English language toggle
- Installable offline-friendly PWA

## Author

**Roshni Rautela** · [GitHub](https://github.com/RoshniRautela)