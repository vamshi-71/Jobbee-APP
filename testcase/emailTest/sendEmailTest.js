const { expect } = require('chai');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
const testData = require('../testData');

describe('sendEmail with Mailtrap Nodemailer transport', () => {
    const { settingNames, environment, errors } = testData.email;
    const [tokenSetting, senderEmailSetting] = settingNames;
    let originalSettings;
    let MailtrapTransport;
    let createTransport;
    let sendMail;
    let sendEmail;

    beforeEach(() => {
        originalSettings = Object.fromEntries(
            settingNames.map(name => [name, process.env[name]])
        );
        Object.assign(process.env, environment);

        sendMail = sinon.stub().resolves(testData.email.result);
        const mailTransport = { name: testData.email.transportName };
        MailtrapTransport = sinon.stub().returns(mailTransport);
        createTransport = sinon.stub().returns({ sendMail });
        sendEmail = proxyquire('../../utils.js/sendEmail', {
            nodemailer: { createTransport },
            mailtrap: { MailtrapTransport }
        });
    });

    afterEach(() => {
        sinon.restore();
        for (const [name, value] of Object.entries(originalSettings)) {
            if (value === undefined) delete process.env[name];
            else process.env[name] = value;
        }
    });

    it('sends password recovery content using the configured Mailtrap transport', async () => {
        const result = await sendEmail({
            email: testData.email.recipient,
            subject: testData.email.subject,
            message: testData.email.message
        });

        expect(result).to.deep.equal(testData.email.result);
        expect(MailtrapTransport.calledOnceWithExactly({ token: environment.MAIL_TOKEN })).to.equal(true);
        expect(createTransport.calledOnceWithExactly({
            name: testData.email.transportName
        })).to.equal(true);
        expect(sendMail.calledOnceWithExactly({
            from: {
                address: environment.MAILTRAP_FROM_EMAIL,
                name: environment.MAILTRAP_FROM_NAME
            },
            to: [{ email: testData.email.recipient }],
            subject: testData.email.subject,
            text: testData.email.message
        })).to.equal(true);
    });

    it('rejects when the API token is missing', async () => {
        delete process.env[tokenSetting];

        try {
            await sendEmail({
                email: testData.email.recipient,
                subject: testData.email.genericSubject,
                message: testData.email.genericMessage
            });
            throw new Error('Expected missing token to reject');
        } catch (error) {
            expect(error.message).to.equal(errors.missingToken);
        }
        expect(MailtrapTransport.notCalled).to.equal(true);
    });

    it('rejects when sender configuration is missing', async () => {
        delete process.env[senderEmailSetting];

        try {
            await sendEmail({
                email: testData.email.recipient,
                subject: testData.email.genericSubject,
                message: testData.email.genericMessage
            });
            throw new Error('Expected missing sender to reject');
        } catch (error) {
            expect(error.message).to.equal(errors.missingSender);
        }
        expect(MailtrapTransport.notCalled).to.equal(true);
    });

    it('rejects incomplete email content', async () => {
        try {
            await sendEmail(testData.email.incompleteContent);
            throw new Error('Expected incomplete email content to reject');
        } catch (error) {
            expect(error.message).to.equal(errors.incompleteContent);
        }
        expect(MailtrapTransport.notCalled).to.equal(true);
    });

    it('propagates Mailtrap delivery failures to the caller', async () => {
        const failure = new Error(errors.delivery);
        sendMail.rejects(failure);

        try {
            await sendEmail({
                email: testData.email.recipient,
                subject: testData.email.genericSubject,
                message: testData.email.genericMessage
            });
            throw new Error('Expected Mailtrap failure to reject');
        } catch (error) {
            expect(error).to.equal(failure);
        }
    });
});
