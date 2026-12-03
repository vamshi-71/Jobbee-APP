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

describe('User negative scenarios', () => {
    let User;
    let Job;
    let unlink;
    let userService;
    let originalUploadPath;

    beforeEach(() => {
        originalUploadPath = process.env.UPLOAD_PATH;
        process.env.UPLOAD_PATH = testData.users.uploadDirectory;

        User = {
            findById: sinon.stub(),
            findByIdAndUpdate: sinon.stub(),
            findByIdAndDelete: sinon.stub()
        };
        Job = {
            deleteMany: sinon.stub(),
            find: sinon.stub()
        };
        unlink = sinon.stub().resolves();
        userService = proxyquire('../../services/userService', {
            '../models/usersModel': User,
            '../models/jobModels': Job,
            fs: { promises: { unlink } }
        });
    });

    afterEach(() => {
        sinon.restore();
        if (originalUploadPath === undefined) delete process.env.UPLOAD_PATH;
        else process.env.UPLOAD_PATH = originalUploadPath;
    });

    it('rejects a user when any required field is missing', async () => {
        for (const field of testData.users.requiredFields) {
            const userData = testData.users.validUser();
            delete userData[field];

            const errors = await getValidationErrors(userData);
            expect(errors, `missing ${field}`).to.have.property(field);
        }

        const errors = await getValidationErrors({});
        for (const field of testData.users.requiredFields) {
            expect(errors, `empty user missing ${field}`).to.have.property(field);
        }
    });

    it('rejects empty required fields', async () => {
        for (const field of testData.users.requiredStringFields) {
            const userData = testData.users.validUser();
            userData[field] = testData.users.emptyRequiredValue;

            const errors = await getValidationErrors(userData);
            expect(errors, `empty ${field}`).to.have.property(field);
        }
    });

    it('rejects invalid email addresses, short passwords, and unsupported roles', async () => {
        const invalidEmailErrors = await getValidationErrors({
            ...testData.users.validUser(),
            email: testData.users.invalidEmail
        });
        const shortPasswordErrors = await getValidationErrors({
            ...testData.users.validUser(),
            password: testData.users.tooShortPassword
        });
        const invalidRoleErrors = await getValidationErrors({
            ...testData.users.validUser(),
            role: testData.users.invalidRole
        });

        expect(invalidEmailErrors).to.have.property('email');
        expect(shortPasswordErrors).to.have.property('password');
        expect(invalidRoleErrors).to.have.property('role');
    });

    it('rejects password updates when the current password is incorrect', async () => {
        const user = {
            comparePassword: sinon.stub().resolves(false),
            save: sinon.stub().resolves()
        };
        const select = sinon.stub().resolves(user);
        User.findById.returns({ select });

        try {
            await userService.updatePassword(
                testData.users.userId,
                testData.users.incorrectCurrentPassword,
                testData.users.newPassword
            );
            throw new Error('Expected password update to reject an incorrect current password');
        } catch (error) {
            expect(error.statusCode).to.equal(401);
            expect(error.message).to.equal('Current password is incorrect');
        }

        expect(user.save.notCalled).to.equal(true);
    });

    it('rejects a new password that is the same as the current password', async () => {
        const user = {
            comparePassword: sinon.stub().resolves(true),
            save: sinon.stub().resolves()
        };
        const select = sinon.stub().resolves(user);
        User.findById.returns({ select });

        try {
            await userService.updatePassword(
                testData.users.userId,
                testData.users.currentPassword,
                testData.users.currentPassword
            );
            throw new Error('Expected identical passwords to be rejected');
        } catch (error) {
            expect(error.statusCode).to.equal(400);
            expect(error.message).to.equal('New password cannot be the same as the current password');
        }

        expect(user.save.notCalled).to.equal(true);
    });

    it('propagates profile validation errors from the database update', async () => {
        const validationError = new Error('Email already exists');
        User.findByIdAndUpdate.rejects(validationError);

        try {
            await userService.updateProfile(
                testData.users.userId,
                testData.users.updatedProfile()
            );
            throw new Error('Expected profile update to reject');
        } catch (error) {
            expect(error).to.equal(validationError);
        }
    });

    it('does not delete an employer account if deleting their jobs fails', async () => {
        const cleanupError = new Error('Could not delete employer jobs');
        Job.deleteMany.rejects(cleanupError);

        try {
            await userService.deleteProfile(
                testData.users.userId,
                testData.users.validRoles[1]
            );
            throw new Error('Expected account deletion to reject');
        } catch (error) {
            expect(error).to.equal(cleanupError);
        }

        expect(User.findByIdAndDelete.notCalled).to.equal(true);
    });

    it('does not delete an applicant account if resume cleanup fails', async () => {
        const cleanupError = new Error('Could not delete resume');
        const job = {
            applicantApplied: [{
                id: testData.users.userId,
                resume: testData.users.resume
            }],
            save: sinon.stub().resolves()
        };
        const select = sinon.stub().resolves([job]);
        Job.find.returns({ select });
        unlink.rejects(cleanupError);

        try {
            await userService.deleteProfile(
                testData.users.userId,
                testData.users.validRoles[0]
            );
            throw new Error('Expected account deletion to reject');
        } catch (error) {
            expect(error).to.equal(cleanupError);
        }

        expect(job.save.calledOnceWithExactly()).to.equal(true);
        expect(User.findByIdAndDelete.notCalled).to.equal(true);
    });

    it('propagates user lookup failures', async () => {
        const lookupError = new Error('User database unavailable');
        const populate = sinon.stub().rejects(lookupError);
        User.findById.returns({ populate });

        try {
            await userService.getUserDetails(testData.users.userId);
            throw new Error('Expected user lookup to reject');
        } catch (error) {
            expect(error).to.equal(lookupError);
        }
    });

    it('passes applied-job lookup failures to Express error handling', async () => {
        const lookupError = new Error('Applied jobs unavailable');
        const JobModel = {
            find: sinon.stub().returns({
                select: sinon.stub().rejects(lookupError)
            })
        };
        const userController = proxyquire('../../controllers/userController', {
            '../services/userService': {},
            '../models/jobModels': JobModel,
            '../utils.js/jwtToken.js': sinon.stub()
        });
        const next = sinon.stub();
        sinon.stub(console, 'log');

        await userController.getAppliedJobs(
            { user: { id: testData.users.userId } },
            {},
            next
        );

        expect(next.calledOnceWithExactly(lookupError)).to.equal(true);
    });
});