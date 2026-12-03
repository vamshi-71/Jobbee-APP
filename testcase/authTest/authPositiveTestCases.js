const { expect } = require('chai');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
const testData = require('../testData');

describe('Authentication positive scenarios', () => {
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

    it('registers a user when all required fields are provided', async () => {
        const userData = testData.auth.validUser();
        const createdUser = { _id: testData.auth.userId, ...userData };
        User.create.resolves(createdUser);

        const result = await authService.registerUser(userData);

        expect(result).to.equal(createdUser);
        expect(User.create.calledOnceWithExactly(userData)).to.equal(true);
    });

    it('logs in an existing user with the correct email and password', async () => {
        const user = { comparePassword: sinon.stub().resolves(true) };
        const select = sinon.stub().resolves(user);
        User.findOne.returns({ select });

        const credentials = testData.auth.validCredentials();
        const result = await authService.loginUser(credentials);

        expect(result).to.equal(user);
        expect(User.findOne.calledOnceWithExactly({ email: testData.auth.emails.valid })).to.equal(true);
        expect(select.calledOnceWithExactly('+password')).to.equal(true);
        expect(user.comparePassword.calledOnceWithExactly(testData.auth.passwords.valid)).to.equal(true);
    });

    it('sends a reset email to a registered user', async () => {
        const user = {
            email: testData.auth.emails.valid,
            getResetPasswordToken: sinon.stub().returns(testData.auth.resetTokens.raw),
            save: sinon.stub().resolves()
        };
        User.findOne.resolves(user);

        const result = await authService.forgotPassword(
            user.email,
            testData.auth.resetUrls.password
        );

        expect(result).to.equal(user);
        expect(user.save.calledOnceWithExactly({ validateBeforeSave: false })).to.equal(true);
        expect(sendEmail.calledOnce).to.equal(true);
        expect(sendEmail.firstCall.args[0]).to.include({
            email: user.email,
            subject: testData.auth.recoveryEmailSubject
        });
        expect(sendEmail.firstCall.args[0].message).to.include(
            `${testData.auth.resetUrls.password}/${testData.auth.resetTokens.raw}`
        );
    });

    it('resets the password for a valid reset token', async () => {
        const user = {
            password: testData.auth.passwords.current,
            save: sinon.stub().resolves()
        };
        User.findOne.resolves(user);

        const result = await authService.resetPassword(
            testData.auth.passwords.validReset,
            testData.auth.passwords.new
        );

        expect(result).to.equal(user);
        expect(user.password).to.equal(testData.auth.passwords.new);
        expect(user.resetPasswordToken).to.equal(undefined);
        expect(user.resetPasswordExpire).to.equal(undefined);
        expect(user.save.calledOnceWithExactly()).to.equal(true);
        expect(User.findOne.firstCall.args[0].resetPasswordToken).to.match(/^[a-f0-9]{64}$/);
        expect(User.findOne.firstCall.args[0].resetPasswordExpire.$gt).to.be.a('number');
    });
});