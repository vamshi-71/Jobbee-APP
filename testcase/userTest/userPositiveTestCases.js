const { expect } = require('chai');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const path = require('path');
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

function createResponse() {
    const res = {
        status: sinon.stub(),
        json: sinon.stub(),
        cookie: sinon.stub()
    };
    res.status.returns(res);
    res.cookie.returns(res);
    return res;
}

describe('User positive scenarios', () => {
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

    it('validates a complete user and accepts both supported roles', async () => {
        expect(await getValidationErrors(testData.users.validUser())).to.deep.equal({});

        for (const role of testData.users.validRoles) {
            expect(await getValidationErrors(testData.users.validUser(role)), role).to.deep.equal({});
        }
    });

    it('defaults the role to user when it is omitted', async () => {
        const userData = testData.users.validUser();
        delete userData.role;
        const user = new UserModel(userData);

        expect(await getValidationErrors(userData)).to.deep.equal({});
        expect(user.role).to.equal(testData.users.validRoles[0]);
    });

    it('accepts a password at the minimum allowed length', async () => {
        const userData = {
            ...testData.users.validUser(),
            password: testData.users.minimumPassword
        };

        expect(await getValidationErrors(userData)).to.deep.equal({});
    });

    it('compares a supplied password against the stored password hash', async () => {
        const passwordHash = await bcrypt.hash(testData.users.validUser().password, 10);
        const user = new UserModel({
            ...testData.users.validUser(),
            password: passwordHash
        });

        expect(await user.comparePassword(testData.users.validUser().password)).to.equal(true);
    });

    it('creates a verifiable JWT containing the user id', () => {
        const originalSecret = process.env.JWT_SECRET;
        const originalExpiry = process.env.JWT_EXPIRE_TIME;
        process.env.JWT_SECRET = testData.users.jwtSecret;
        process.env.JWT_EXPIRE_TIME = testData.users.jwtExpiry;

        try {
            const user = new UserModel(testData.users.validUser());
            const token = user.getJWTToken();
            const decoded = jwt.verify(token, testData.users.jwtSecret);

            expect(decoded.id).to.equal(String(user._id));
            expect(decoded.tokenVersion).to.equal(0);
        } finally {
            if (originalSecret === undefined) delete process.env.JWT_SECRET;
            else process.env.JWT_SECRET = originalSecret;
            if (originalExpiry === undefined) delete process.env.JWT_EXPIRE_TIME;
            else process.env.JWT_EXPIRE_TIME = originalExpiry;
        }
    });

    it('generates a hashed reset token with a 30-minute expiration', () => {
        const user = new UserModel(testData.users.validUser());
        const startedAt = Date.now();

        const token = user.getResetPasswordToken();

        const expectedHash = crypto.createHash('sha256').update(token).digest('hex');
        const expirationTime = user.resetPasswordExpire.getTime();
        expect(token).to.match(new RegExp(`^[a-f0-9]{${testData.users.resetTokenLength}}$`));
        expect(user.resetPasswordToken).to.equal(expectedHash);
        expect(expirationTime).to.be.at.least(startedAt + 30 * 60 * 1000);
        expect(expirationTime).to.be.at.most(Date.now() + 30 * 60 * 1000);
    });

    it('returns user details with applied jobs and excludes sensitive fields', async () => {
        const user = { toObject: () => testData.users.userDetails() };
        const populate = sinon.stub().resolves(user);
        User.findById.returns({ populate });

        const result = await userService.getUserDetails(testData.users.userId);

        expect(User.findById.calledOnceWithExactly(testData.users.userId)).to.equal(true);
        expect(populate.calledOnceWithExactly({
            path: 'jobsApplied',
            select: 'title company location skills jobType experience salary lastDate'
        })).to.equal(true);
        expect(result).to.deep.equal({
            name: testData.users.userDetails().name,
            email: testData.users.userDetails().email
        });
        for (const field of testData.users.protectedFields) {
            expect(result).to.not.have.property(field);
        }
    });

    it('updates the password after validating the current password', async () => {
        const user = {
            comparePassword: sinon.stub().resolves(true),
            save: sinon.stub().resolves()
        };
        const select = sinon.stub().resolves(user);
        User.findById.returns({ select });

        const result = await userService.updatePassword(
            testData.users.userId,
            testData.users.currentPassword,
            testData.users.newPassword
        );

        expect(result).to.equal(user);
        expect(select.calledOnceWithExactly('+password')).to.equal(true);
        expect(user.comparePassword.calledOnceWithExactly(testData.users.currentPassword)).to.equal(true);
        expect(user.password).to.equal(testData.users.newPassword);
        expect(user.save.calledOnceWithExactly()).to.equal(true);
    });

    it('updates only name and email in a user profile', async () => {
        const update = testData.users.profileUpdateWithProtectedFields();
        const updatedUser = testData.users.updatedProfile();
        User.findByIdAndUpdate.resolves(updatedUser);

        const result = await userService.updateProfile(testData.users.userId, update);

        expect(result).to.equal(updatedUser);
        expect(User.findByIdAndUpdate.calledOnceWithExactly(testData.users.userId, {
            name: update.name,
            email: update.email
        }, {
            new: true,
            runValidators: true
        })).to.equal(true);
    });

    it('deletes employer jobs before deleting the employer account', async () => {
        const deletedUser = { _id: testData.users.userId };
        Job.deleteMany.resolves({ deletedCount: 2 });
        User.findByIdAndDelete.resolves(deletedUser);

        const result = await userService.deleteProfile(
            testData.users.userId,
            testData.users.validRoles[1]
        );

        expect(result).to.equal(deletedUser);
        expect(Job.deleteMany.calledOnceWithExactly({ user: testData.users.userId })).to.equal(true);
        sinon.assert.callOrder(Job.deleteMany, User.findByIdAndDelete);
    });

    it('removes only the current applicant from jobs and deletes their resume', async () => {
        const retainedApplications = [
            { id: testData.users.otherApplicantId, resume: testData.users.otherResume },
            { id: testData.users.userId, resume: testData.users.resume },
            { id: testData.users.anotherApplicantId, resume: testData.users.anotherResume }
        ];
        const job = {
            applicantApplied: retainedApplications,
            save: sinon.stub().resolves()
        };
        const select = sinon.stub().resolves([job]);
        Job.find.returns({ select });
        User.findByIdAndDelete.resolves({ _id: testData.users.userId });

        const result = await userService.deleteProfile(
            testData.users.userId,
            testData.users.validRoles[0]
        );

        expect(result).to.deep.equal({ _id: testData.users.userId });
        expect(Job.find.calledOnceWithExactly({
            'applicantApplied.id': testData.users.userId
        })).to.equal(true);
        expect(select.calledOnceWithExactly('+applicantApplied')).to.equal(true);
        expect(job.applicantApplied.map((application) => application.id)).to.deep.equal([
            testData.users.otherApplicantId,
            testData.users.anotherApplicantId
        ]);
        expect(job.save.calledOnceWithExactly()).to.equal(true);
        expect(unlink.calledOnceWithExactly(
            path.join(testData.users.uploadDirectory, testData.users.resume)
        )).to.equal(true);
    });

    it('returns applied jobs for the authenticated user', async () => {
        const jobs = [{ _id: testData.users.appliedJobId }];
        const JobModel = {
            find: sinon.stub().returns({
                select: sinon.stub().resolves(jobs)
            })
        };
        const service = {};
        const sendToken = sinon.stub();
        const userController = proxyquire('../../controllers/userController', {
            '../services/userService': service,
            '../models/jobModels': JobModel,
            '../utils.js/jwtToken.js': sendToken
        });
        const req = { user: { id: testData.users.userId } };
        const res = createResponse();
        sinon.stub(console, 'log');

        await userController.getAppliedJobs(req, res, sinon.stub());

        expect(JobModel.find.calledOnceWithExactly({
            'applicantApplied.id': testData.users.userId
        })).to.equal(true);
        expect(res.status.calledOnceWithExactly(200)).to.equal(true);
        expect(res.json.calledOnceWithExactly({
            success: true,
            results: jobs.length,
            data: jobs
        })).to.equal(true);
    });
});