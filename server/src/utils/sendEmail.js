// Email bhejne ka helper (Nodemailer)
const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, text }) => {
  // Agar email settings .env me nahi bhari, to chupchap skip kar do
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("Email skipped (EMAIL_USER / EMAIL_PASS not set)");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: false,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  await transporter.sendMail({
    from: `"Calibration Tracker" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
  });
};

module.exports = sendEmail;
