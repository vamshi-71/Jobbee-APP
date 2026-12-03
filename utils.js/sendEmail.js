const Nodemailer = require("nodemailer");
const { MailtrapTransport } = require("mailtrap");
const CONSTANTS = require('../constants');

const sendEmail = async (options) => {
    const TOKEN = process.env.MAIL_TOKEN;
    if (!TOKEN) {
        throw new Error(CONSTANTS.MESSAGES.EMAIL.MISSING_TOKEN);
    }

    if (!options || !options.email || !options.subject || !options.message) {
        throw new Error(CONSTANTS.MESSAGES.EMAIL.INCOMPLETE_CONTENT);
    }

    const sender = {
        address: process.env.MAILTRAP_FROM_EMAIL,
        name: process.env.MAILTRAP_FROM_NAME
    };
    if (!sender.address || !sender.name) {
        throw new Error(CONSTANTS.MESSAGES.EMAIL.MISSING_SENDER);
    }

    const transport = Nodemailer.createTransport(
        MailtrapTransport({ token: TOKEN })
    );
    const recipients = [
        {
            email: options.email
        }
    ];
    return transport.sendMail({
        from: sender,
        to: recipients,
        subject: options.subject,
        text: options.message
    });
};

module.exports = sendEmail;
