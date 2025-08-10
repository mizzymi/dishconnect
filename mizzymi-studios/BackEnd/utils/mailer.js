const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter;
}

async function sendMailOrLog({ to, subject, text, html }) {
  const tx = getTransporter();
  if (!tx) {
    console.log('[mailer] No SMTP configured. Would send mail to %s: %s', to, subject);
    return;
  }
  await tx.sendMail({ from: process.env.SMTP_FROM || SMTP_USER, to, subject, text, html });
}

module.exports = { sendMailOrLog };
