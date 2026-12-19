const MODE = (process.env.MESSAGE_MODE || "simulate").toLowerCase();
const CC = process.env.DEFAULT_COUNTRY_CODE || "91";

// Returns +<countrycode><number>, or null if the number looks invalid
const toE164 = (phone) => {
  const raw = String(phone || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+${CC}${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+${CC}${digits.slice(1)}`;
  if (digits.length === CC.length + 10 && digits.startsWith(CC)) return `+${digits}`;
  if (raw.startsWith("+") && digits.length >= 11) return `+${digits}`;
  return null;
};

let twilioClient;
const getTwilio = () => {
  if (!twilioClient) {
    twilioClient = require("twilio")(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return twilioClient;
};

// Never throws. Always resolves to { status, mode, error?, link? }
exports.sendMessage = async ({ to, body }) => {
  const phone = toE164(to);
  if (!phone) return { status: "failed", mode: MODE, error: "Customer phone number is missing or invalid" };

  try {
    switch (MODE) {
      case "twilio-sms": {
        await getTwilio().messages.create({ from: process.env.TWILIO_SMS_FROM, to: phone, body });
        return { status: "sent", mode: MODE };
      }
      case "twilio-whatsapp": {
        await getTwilio().messages.create({
          from: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
          to: `whatsapp:${phone}`,
          body,
        });
        return { status: "sent", mode: MODE };
      }
      case "link":
        return {
          status: "link",
          mode: MODE,
          link: `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(body)}`,
        };
      default:
        console.log(`\n[SIMULATED MESSAGE to ${phone}]\n${body}\n`);
        return { status: "simulated", mode: "simulate" };
    }
  } catch (err) {
    return { status: "failed", mode: MODE, error: err.message };
  }
};