const mongoose = require('mongoose');
const authEmails = {
    valid: 'taylor@example.com',
    unknown: 'unknown@example.com',
    invalid: 'not-an-email'
};
const authPasswords = {
    valid: 'secure-password',
    short: 'short',
    wrong: 'wrong-password',
    current: 'old-password',
    new: 'new-secure-password',
    expiredReset: 'expired-or-invalid-token',
    validReset: 'valid-reset-token'
};
const jobId = 'job-123';
const userId = 'user-123';
const validUser = (role = 'user') => ({
    name: 'Taylor Morgan',
    email: authEmails.valid,
    password: authPasswords.valid,
    role
});

module.exports = {
    auth: {
        validUser,
        validCredentials: () => ({
            email: authEmails.valid,
            password: authPasswords.valid
        }),
        missingLoginCredentials: () => [
            {},
            { password: authPasswords.valid }
        ],
        missingLoginPassword: () => ({ email: authEmails.valid }),
        requiredUserFields: ['name', 'email', 'password'],
        userId,
        appliedJobId: 'applied-job-1',
        wrongCredentials: () => ({
            email: authEmails.valid,
            password: authPasswords.wrong
        }),
        emails: authEmails,
        passwords: authPasswords,
        unsupportedRole: 'administrator',
        errors: {
            emailProviderUnavailable: 'Email provider unavailable'
        },
        resetUrls: {
            recovery: 'https://jobbee.example/reset',
            password: 'https://jobbee.example/api/v1/password/reset'
        },
        resetTokens: {
            raw: 'reset-token',
            hashed: 'hashed-token'
        },
        recoveryEmailSubject: 'Jobbee Password Recovery'
    },
    users: {
        validUser,
        validRoles: ['user', 'employeer'],
        invalidRole: 'administrator',
        requiredFields: ['name', 'email', 'password'],
        requiredStringFields: ['name', 'email', 'password'],
        emptyRequiredValue: '',
        userId,
        invalidEmail: 'not-an-email',
        minimumPassword: '12345678',
        tooShortPassword: '1234567',
        currentPassword: authPasswords.current,
        newPassword: authPasswords.new,
        incorrectCurrentPassword: 'incorrect-current-password',
        userDetails: () => ({
            name: 'Taylor Morgan',
            email: authEmails.valid,
            resetPasswordExpire: new Date(),
            resetPasswordToken: 'sensitive-reset-token',
            tokenVersion: 1
        }),
        updatedProfile: () => ({
            name: 'Taylor Updated',
            email: 'taylor.updated@example.com'
        }),
        profileUpdateWithProtectedFields: () => ({
            name: 'Taylor Updated',
            email: 'taylor.updated@example.com',
            role: 'employeer',
            password: 'attacker-chosen-password'
        }),
        resume: 'resume-user-123.pdf',
        otherResume: 'other-resume.pdf',
        anotherResume: 'another-resume.pdf',
        uploadDirectory: 'test-uploads',
        jwtSecret: 'user-test-secret',
        jwtExpiry: '1h',
        resetTokenLength: 40,
        otherApplicantId: 'other-user-456',
        anotherApplicantId: 'another-user',
        protectedFields: ['role', 'password', 'resetPasswordToken', 'resetPasswordExpire'],
    },
    jobs: {
        validJob: () => ({
            title: 'Senior Software Engineer',
            description: 'Build and maintain reliable software applications.',
            email: 'jobs@example.com',
            address: '10 Main Street, New York, NY',
            company: 'Example Technologies',
            industry: ['Information Technology'],
            jobType: 'Permanent',
            minEducation: 'Bachelors',
            experience: '2 Year - 5 Years',
            salary: 95000,
            user: new mongoose.Types.ObjectId()
        }),
        supportedEnums: {
            industry: [
                'Business',
                'Information Technology',
                'Banking',
                'Education/Training',
                'Telecommunication',
                'Others'
            ],
            jobType: ['Permanent', 'Temporary', 'Internship'],
            minEducation: ['Bachelors', 'Masters', 'PhD'],
            experience: ['No experience', '1 Year - 2 Years', '2 Year - 5 Years', '5+ years']
        },
        unsupportedEnums: {
            industry: ['Unsupported industry'],
            jobType: 'Contract',
            minEducation: 'High School',
            experience: '10 years'
        },
        validMultipleIndustries: ['Business', 'Information Technology'],
        invalidRequiredNullFields: ['salary', 'user'],
        requiredStringEmptyValue: '',
        numericStrings: {
            position: '3',
            salary: '95000'
        },
        numericValues: {
            position: 3,
            salary: 95000
        },
        validLocation: {
            type: 'Point',
            coordinates: [-73.9857, 40.7484]
        },
        requiredFields: [
            'title',
            'description',
            'address',
            'company',
            'industry',
            'jobType',
            'minEducation',
            'experience',
            'salary',
            'user'
        ],
        requiredStringFields: [
            'title',
            'description',
            'address',
            'company',
            'jobType',
            'minEducation',
            'experience'
        ],
        lengths: {
            titleMax: 150,
            descriptionMax: 1000,
            titleOverMax: 151,
            descriptionOverMax: 1001
        },
        invalidEmail: 'not-an-email',
        invalidUserId: 'not-a-valid-object-id',
        invalidNumericValues: {
            salary: 'not-a-number',
            position: 'many'
        },
        invalidDate: 'not-a-date',
        invalidLocation: {
            type: 'Line',
            coordinates: ['west', 40.7484]
        },
        validationText: {
            title: 'T',
            description: 'D'
        },
        jobId,
        missingJobId: 'missing-job',
        slug: 'senior-engineer',
        missingSlug: 'missing-slug',
        updatedTitle: 'Updated title',
        radiusMiles: 25,
        statusTopic: 'engineer',
        missingStatusTopic: 'unknown topic',
        matchingJob: { _id: jobId },
        statusResult: [{ _id: '2 YEAR - 5 YEARS', totalJobs: 1 }],
        listingQuery: () => ({
            experience: 'No experience',
            salary: { gte: 50000 },
            sort: '-salary',
            fields: 'title,company',
            q: 'software-engineer',
            page: '2',
            limit: '5'
        })
    },
    email: {
        settingNames: ['MAIL_TOKEN', 'MAILTRAP_FROM_EMAIL', 'MAILTRAP_FROM_NAME'],
        transportName: 'mailtrap',
        environment: {
            MAIL_TOKEN: 'test-api-token',
            MAILTRAP_FROM_EMAIL: 'noreply@example.com',
            MAILTRAP_FROM_NAME: 'Jobbee Test'
        },
        recipient: 'recipient@example.com',
        subject: 'Password recovery',
        message: 'Use this link to reset your password.',
        genericSubject: 'Subject',
        genericMessage: 'Message',
        result: { messageId: 'test-message-id' },
        incompleteContent: {
            email: 'recipient@example.com',
            subject: 'Subject'
        },
        errors: {
            missingToken: 'Missing email configuration: MAIL_TOKEN',
            missingSender: 'Missing email configuration: MAILTRAP_FROM_EMAIL or MAILTRAP_FROM_NAME',
            incompleteContent: 'Email recipient, subject, and message are required',
            delivery: 'Mailtrap API unavailable'
        }
    }
};
