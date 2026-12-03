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

describe('Job positive scenarios', () => {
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

    it('validates a complete job listing with all fields provided', async () => {
        expect(await getValidationErrors(testData.jobs.validJob())).to.deep.equal({});
    });

    it('accepts each supported industry, job type, education, and experience value', async () => {
        for (const [field, values] of Object.entries(testData.jobs.supportedEnums)) {
            for (const value of values) {
                const jobData = testData.jobs.validJob();
                jobData[field] = field === 'industry' ? [value] : value;
                expect(await getValidationErrors(jobData), `${field}: ${value}`).to.deep.equal({});
            }
        }
    });

    it('accepts title and description at their maximum lengths and trims the title', async () => {
        const jobData = testData.jobs.validJob();
        jobData.title = ` ${testData.jobs.validationText.title.repeat(testData.jobs.lengths.titleMax)} `;
        jobData.description = testData.jobs.validationText.description
            .repeat(testData.jobs.lengths.descriptionMax);
        const job = new JobModel(jobData);

        expect(await getValidationErrors(jobData)).to.deep.equal({});
        expect(job.title).to.equal(
            testData.jobs.validationText.title.repeat(testData.jobs.lengths.titleMax)
        );
    });

    it('allows the optional email to be omitted and applies schema defaults', async () => {
        const jobData = testData.jobs.validJob();
        delete jobData.email;
        const job = new JobModel(jobData);

        expect(await getValidationErrors(jobData)).to.deep.equal({});
        expect(job.position).to.equal(1);
        expect(job.postingDate).to.be.instanceOf(Date);
        expect(job.lastDate).to.be.instanceOf(Date);
    });

    it('casts numeric strings and accepts a valid location and multiple industries', async () => {
        const jobData = {
            ...testData.jobs.validJob(),
            industry: testData.jobs.validMultipleIndustries,
            position: testData.jobs.numericStrings.position,
            salary: testData.jobs.numericStrings.salary,
            location: testData.jobs.validLocation
        };
        const job = new JobModel(jobData);

        expect(await getValidationErrors(jobData)).to.deep.equal({});
        expect(job.position).to.equal(testData.jobs.numericValues.position);
        expect(job.salary).to.equal(testData.jobs.numericValues.salary);
        expect(job.location.type).to.equal('Point');
    });

    it('creates a job using the submitted job data', async () => {
        const jobData = testData.jobs.validJob();
        const createdJob = { _id: testData.jobs.jobId, ...jobData };
        Job.create.resolves(createdJob);

        const result = await jobsService.newJob(jobData);

        expect(result).to.equal(createdJob);
        expect(Job.create.calledOnceWithExactly(jobData)).to.equal(true);
    });

    it('retrieves a job by id and slug', async () => {
        const job = { _id: testData.jobs.jobId, slug: testData.jobs.slug };
        const query = {
            where: sinon.stub().returnsThis(),
            equals: sinon.stub().resolves(job)
        };
        Job.findById.returns(query);

        const result = await jobsService.getSingleJob(testData.jobs.jobId, testData.jobs.slug);

        expect(result).to.equal(job);
        expect(Job.findById.calledOnceWithExactly(testData.jobs.jobId)).to.equal(true);
        expect(query.where.calledOnceWithExactly('slug')).to.equal(true);
        expect(query.equals.calledOnceWithExactly(testData.jobs.slug)).to.equal(true);
    });

    it('updates an existing job with validators enabled', async () => {
        const updatedJob = { _id: testData.jobs.jobId, title: testData.jobs.updatedTitle };
        const update = { title: testData.jobs.updatedTitle };
        Job.findById.resolves({ _id: testData.jobs.jobId });
        Job.findByIdAndUpdate.resolves(updatedJob);

        const result = await jobsService.updateJob(testData.jobs.jobId, update);

        expect(result).to.equal(updatedJob);
        expect(Job.findByIdAndUpdate.calledOnceWithExactly(testData.jobs.jobId, update, {
            new: true,
            runValidators: true
        })).to.equal(true);
    });

    it('deletes an existing job', async () => {
        const deletedJob = { _id: testData.jobs.jobId };
        Job.findById.resolves(deletedJob);
        Job.findByIdAndDelete.resolves(deletedJob);

        const result = await jobsService.deleteJob(testData.jobs.jobId);

        expect(result).to.equal(deletedJob);
        expect(Job.findByIdAndDelete.calledOnceWithExactly(testData.jobs.jobId)).to.equal(true);
    });

    it('finds jobs within a radius and returns aggregated status results', async () => {
        const matchingJobs = [testData.jobs.matchingJob];
        const status = testData.jobs.statusResult;
        Job.find.resolves(matchingJobs);
        Job.aggregate.resolves(status);

        expect(await jobsService.getJobsInRadius(testData.jobs.radiusMiles)).to.equal(matchingJobs);
        expect(Job.find.firstCall.args[0].location.$geoWithin.$centerSphere[1])
            .to.equal(testData.jobs.radiusMiles / 3963);
        expect(await jobsService.getJobStatus(testData.jobs.statusTopic)).to.equal(status);
        expect(Job.aggregate.calledOnce).to.equal(true);
    });

    it('searches and paginates a job listing from combined query parameters', async () => {
        const matchingJobs = [testData.jobs.matchingJob];
        const queryParams = testData.jobs.listingQuery();
        const query = {
            find: sinon.stub().returnsThis(),
            sort: sinon.stub().returnsThis(),
            select: sinon.stub().returnsThis(),
            skip: sinon.stub().returnsThis(),
            limit: sinon.stub().resolves(matchingJobs)
        };
        Job.find.returns(query);

        const result = await jobsService.getJobs(queryParams);

        expect(result).to.equal(matchingJobs);
        expect(query.find.firstCall.args[0]).to.deep.equal({
            experience: queryParams.experience,
            salary: { $gte: queryParams.salary.gte }
        });
        expect(query.sort.calledOnceWithExactly(queryParams.sort)).to.equal(true);
        expect(query.select.calledOnceWithExactly(queryParams.fields.replace(',', ' '))).to.equal(true);
        expect(query.find.secondCall.args[0]).to.deep.equal({
            $text: { $search: `"${queryParams.q.replace('-', ' ')}"` }
        });
        expect(query.skip.calledOnceWithExactly((Number(queryParams.page) - 1) * Number(queryParams.limit)))
            .to.equal(true);
        expect(query.limit.calledOnceWithExactly(Number(queryParams.limit))).to.equal(true);
    });
});