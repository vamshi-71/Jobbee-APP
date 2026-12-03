const { expect } = require('chai');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();
const JobModel = require('../../models/jobModels');
const testData = require('../testData');

async function getValidationErrors(jobData) {
    try {
        await new JobModel(jobData).validate();
        return {};
    } catch (error) {
        return error.errors;
    }
}

describe('Job negative scenarios', () => {
    let Job;
    let jobsService;

    beforeEach(() => {
        Job = {
            create: sinon.stub(),
            find: sinon.stub(),
            findById: sinon.stub(),
            findByIdAndUpdate: sinon.stub(),
            findByIdAndDelete: sinon.stub(),
            aggregate: sinon.stub()
        };
        jobsService = proxyquire('../../services/jobsService', {
            '../models/jobModels': Job
        });
    });

    afterEach(() => sinon.restore());

    it('rejects a job when any required field is missing', async () => {
        for (const field of testData.jobs.requiredFields) {
            const jobData = testData.jobs.validJob();
            delete jobData[field];

            const errors = await getValidationErrors(jobData);
            expect(errors, `missing ${field}`).to.have.property(field);
        }

        const errors = await getValidationErrors({});
        for (const field of testData.jobs.requiredFields) {
            expect(errors, `empty job missing ${field}`).to.have.property(field);
        }
    });

    it('rejects empty required values and empty industry selections', async () => {
        for (const field of testData.jobs.requiredStringFields) {
            const jobData = testData.jobs.validJob();
            jobData[field] = testData.jobs.requiredStringEmptyValue;
            const errors = await getValidationErrors(jobData);
            expect(errors, `empty ${field}`).to.have.property(field);
        }

        const emptyIndustryErrors = await getValidationErrors({
            ...testData.jobs.validJob(),
            industry: []
        });
        expect(
            Object.keys(emptyIndustryErrors).some(
                (errorPath) => errorPath === 'industry' || errorPath.startsWith('industry.')
            )
        ).to.equal(true);

        for (const field of testData.jobs.invalidRequiredNullFields) {
            const jobData = testData.jobs.validJob();
            jobData[field] = null;
            const errors = await getValidationErrors(jobData);
            expect(errors, `null ${field}`).to.have.property(field);
        }
    });

    it('rejects values outside each supported enum', async () => {
        for (const [field, value] of Object.entries(testData.jobs.unsupportedEnums)) {
            const jobData = testData.jobs.validJob();
            jobData[field] = value;

            const errors = await getValidationErrors(jobData);
            const hasFieldError = Object.keys(errors).some(
                (errorPath) => errorPath === field || errorPath.startsWith(`${field}.`)
            );
            expect(hasFieldError, `invalid ${field}`).to.equal(true);
        }
    });

    it('rejects invalid email addresses', async () => {
        const jobData = testData.jobs.validJob();
        jobData.email = testData.jobs.invalidEmail;

        const errors = await getValidationErrors(jobData);

        expect(errors).to.have.property('email');
    });

    it('rejects titles and descriptions longer than their maximum lengths', async () => {
        const longTitleErrors = await getValidationErrors({
            ...testData.jobs.validJob(),
            title: testData.jobs.validationText.title.repeat(testData.jobs.lengths.titleOverMax)
        });
        const longDescriptionErrors = await getValidationErrors({
            ...testData.jobs.validJob(),
            description: testData.jobs.validationText.description
                .repeat(testData.jobs.lengths.descriptionOverMax)
        });

        expect(longTitleErrors).to.have.property('title');
        expect(longDescriptionErrors).to.have.property('description');
    });

    it('rejects a malformed employer id', async () => {
        const errors = await getValidationErrors({
            ...testData.jobs.validJob(),
            user: testData.jobs.invalidUserId
        });

        expect(errors).to.have.property('user');
    });

    it('rejects invalid numeric, date, and location values', async () => {
        const invalidFields = [
            ...Object.entries(testData.jobs.invalidNumericValues),
            ['postingDate', testData.jobs.invalidDate],
            ['lastDate', testData.jobs.invalidDate]
        ];

        for (const [field, value] of invalidFields) {
            const errors = await getValidationErrors({
                ...testData.jobs.validJob(),
                [field]: value
            });
            expect(errors, `invalid ${field}`).to.have.property(field);
        }

        const locationErrors = await getValidationErrors({
            ...testData.jobs.validJob(),
            location: testData.jobs.invalidLocation
        });
        expect(locationErrors).to.have.property('location.type');
        expect(locationErrors).to.have.property('location.coordinates.0');
    });

    it('returns not-found errors for missing jobs in lookup, update, and delete scenarios', async () => {
        const query = {
            where: sinon.stub().returnsThis(),
            equals: sinon.stub().resolves(null)
        };
        Job.findById.onFirstCall().returns(query);
        Job.findById.onSecondCall().resolves(null);
        Job.findById.onThirdCall().resolves(null);

        for (const operation of [
            () => jobsService.getSingleJob(testData.jobs.missingJobId, testData.jobs.missingSlug),
            () => jobsService.updateJob(testData.jobs.missingJobId, {
                title: testData.jobs.updatedTitle
            }),
            () => jobsService.deleteJob(testData.jobs.missingJobId)
        ]) {
            try {
                await operation();
                throw new Error('Expected missing-job operation to reject');
            } catch (error) {
                expect(error.statusCode).to.equal(404);
                expect(error.message).to.equal('Job not found');
            }
        }

        expect(Job.findById.callCount).to.equal(3);
        expect(Job.findByIdAndUpdate.notCalled).to.equal(true);
        expect(Job.findByIdAndDelete.notCalled).to.equal(true);
    });

    it('reports when no jobs match a status search', async () => {
        Job.aggregate.resolves([]);

        try {
            await jobsService.getJobStatus(testData.jobs.missingStatusTopic);
            throw new Error('Expected empty status search to reject');
        } catch (error) {
            expect(error.statusCode).to.equal(200);
            expect(error.message).to.equal(`No status found for ${testData.jobs.missingStatusTopic}`);
        }
    });
});