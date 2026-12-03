const { expect } = require('chai');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
const UserModel = require('../../models/usersModel');
const testData = require('../testData');

async function getValidationErrors(userData) {
    try {
        await new UserModel(userData).validate();
        return {};
    } catch (error) {
        return error.errors;
    }
}

describe('Authentication negative scenarios', () => {
    let User;
    let sendEmail;
    let authService;

    beforeEach(() => {
        User = {
            create: sinon.stub(),
            findOne: sinon.stub()
        };
        sendEmail = sinon.stub().resolves();
        authService = proxyquire('../../services/authService', {
            '../models/usersModel': User,
            '../utils.js/sendEmail.js': sendEmail
        });
    });

    afterEach(() => sinon.restore());

    it('rejects registration when name, email, or password is missing', async () => {
        for (const field of testData.auth.requiredUserFields) {
            const userData = testData.auth.validUser();
            delete userData[field];

            const errors = await getValidationErrors(userData);

            expect(errors).to.have.property(field);
        }

        const emptyErrors = await getValidationErrors({});
        for (const field of testData.auth.requiredUserFields) {
            expect(emptyErrors).to.have.property(field);
        }
    });

    it('rejects registration with an invalid email, short password, or unsupported role', async () => {
        const invalidEmailErrors = await getValidationErrors({
            ...testData.auth.validUser(),
            email: testData.auth.emails.invalid
        });
        expect(invalidEmailErrors).to.have.property('email');

        const shortPasswordErrors = await getValidationErrors({
            ...testData.auth.validUser(),
            password: testData.auth.passwords.short
        });
        expect(shortPasswordErrors).to.have.property('password');

        const invalidRoleErrors = await getValidationErrors({
            ...testData.auth.validUser(),
            role: testData.auth.unsupportedRole
        });
        expect(invalidRoleErrors).to.have.property('role');
    });

    it('rejects login when both credentials are missing or email is missing', async () => {
        for (const credentials of testData.auth.missingLoginCredentials()) {
            try {
                await authService.loginUser(credentials);
                throw new Error('Expected login to reject missing credentials');
            } catch (error) {
                expect(error.statusCode).to.equal(400);
                expect(error.message).to.equal('Please provide email and password');
            }
        }
        expect(User.findOne.notCalled).to.equal(true);
    });

    it('rejects login when password is missing', async () => {
        try {
            await authService.loginUser(testData.auth.missingLoginPassword());
            throw new Error('Expected login to reject missing password');
        } catch (error) {
            expect(error.statusCode).to.equal(400);
            expect(error.message).to.equal('Please provide email and password');
        }
        expect(User.findOne.notCalled).to.equal(true);
    });

    it('rejects login for an unknown account or incorrect password', async () => {
        User.findOne.returns({ select: sinon.stub().resolves(null) });
        try {
            await authService.loginUser({
                email: testData.auth.emails.unknown,
                password: testData.auth.passwords.valid
            });
            throw new Error('Expected login to reject an unknown email');
        } catch (error) {
            expect(error.statusCode).to.equal(401);
            expect(error.message).to.equal('Invalid Email');
        }

        const user = { comparePassword: sinon.stub().resolves(false) };
        User.findOne.returns({ select: sinon.stub().resolves(user) });
        try {
            await authService.loginUser(testData.auth.wrongCredentials());
            throw new Error('Expected login to reject an incorrect password');
        } catch (error) {
            expect(error.statusCode).to.equal(401);
            expect(error.message).to.equal('Invalid Password');
        }
    });

    it('rejects password recovery for an email that is not registered', async () => {
        User.findOne.resolves(null);

        try {
            await authService.forgotPassword(
                testData.auth.emails.unknown,
                testData.auth.resetUrls.recovery
            );
            throw new Error('Expected forgotPassword to reject an unknown email');
        } catch (error) {
            expect(error.statusCode).to.equal(404);
            expect(error.message).to.equal(`User not found with this ${testData.auth.emails.unknown}`);
        }
        expect(sendEmail.notCalled).to.equal(true);
    });

    it('clears reset-token data if recovery email delivery fails', async () => {
        const user = {
            ...testData.auth.validUser(),
            resetPasswordToken: testData.auth.resetTokens.hashed,
            resetPasswordExpire: new Date(),
            getResetPasswordToken: sinon.stub().returns(testData.auth.resetTokens.raw),
            save: sinon.stub().resolves()
        };
        User.findOne.resolves(user);
        sendEmail.rejects(new Error(testData.auth.errors.emailProviderUnavailable));

        try {
            await authService.forgotPassword(user.email, testData.auth.resetUrls.recovery);
            throw new Error('Expected forgotPassword to reject an email failure');
        } catch (error) {
            expect(error.statusCode).to.equal(500);
            expect(error.message).to.equal(testData.auth.errors.emailProviderUnavailable);
        }
        expect(user.resetPasswordToken).to.equal(undefined);
        expect(user.resetPasswordExpire).to.equal(undefined);
        expect(user.save.calledTwice).to.equal(true);
    });

    it('rejects invalid and expired password reset tokens', async () => {
        User.findOne.resolves(null);

        try {
            await authService.resetPassword(
                testData.auth.passwords.expiredReset,
                testData.auth.passwords.new
            );
            throw new Error('Expected resetPassword to reject the token');
        } catch (error) {
            expect(error.statusCode).to.equal(400);
            expect(error.message).to.equal('Invalid or expired token');
        }
        expect(User.findOne.calledOnce).to.equal(true);
    });
});