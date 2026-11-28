const nodemailer = require("nodemailer");
const env = require("../config/env");
const logger = require("../utils/logger");

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    });
  }
  return transporter;
};

/**
 * Sends an e-mail through SMTP. Without SMTP_HOST nothing is sent:
 *  - development: the message is printed in the console (so the reset link can be used locally);
 *  - production: only a warning is logged (never the content, it may contain secret links).
 */
const sendMail = async ({ to, subject, text, html }) => {
  if (!env.SMTP_HOST) {
    if (env.isProduction) {
      logger.warn(`SMTP no está configurado: no se pudo enviar el correo a ${to}.`);
    } else {
      logger.info(`[correo simulado] Para: ${to}\nAsunto: ${subject}\n${text}`);
    }
    return { delivered: false };
  }
  await getTransporter().sendMail({ from: env.SMTP_FROM, to, subject, text, html });
  return { delivered: true };
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const sendPasswordReset = async (user, link) => {
  const text =
    `Hola ${user.fullName},\n\n` +
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta de BOOST.\n" +
    `Usa este enlace (válido por 1 hora):\n${link}\n\n` +
    "Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.";
  const html =
    `<p>Hola ${escapeHtml(user.fullName)},</p>` +
    "<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de BOOST.</p>" +
    `<p><a href="${escapeHtml(link)}">Restablecer mi contraseña</a> (el enlace es válido por 1 hora).</p>` +
    "<p>Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.</p>";
  return sendMail({ to: user.email, subject: "Restablece tu contraseña de BOOST", text, html });
};

module.exports = { sendMail, sendPasswordReset };
