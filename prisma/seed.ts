/**
 * Demo seed data for the MahaDBT-style scholarship portal.
 * Everything here is fictitious: names, mobile numbers, bank details and
 * document paths are dummy values used only to demonstrate the API.
 */
import bcrypt from 'bcryptjs';
import {
  ApplicationStatus,
  Category,
  DocumentType,
  Gender,
  PrismaClient,
  Religion,
  Role,
} from '@prisma/client';

const prisma = new PrismaClient();

const ACADEMIC_YEAR = '2025-26';
const CITIZEN_PASSWORD = 'Citizen@123';
const ADMIN_PASSWORD = 'Admin@123';

const COMMON_DOCS: DocumentType[] = [
  DocumentType.PHOTO,
  DocumentType.AADHAAR_DEMO,
  DocumentType.DOMICILE_CERTIFICATE,
  DocumentType.INCOME_CERTIFICATE,
  DocumentType.MARKSHEET_PREVIOUS,
  DocumentType.BONAFIDE_CERTIFICATE,
];

function ref(prefix: string, n: number) {
  return `${prefix}-2025-${String(100000 + n)}`;
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

const SCHEMES = [
  {
    code: 'SJSA-PMS-SC',
    name: 'Post Matric Scholarship to SC Students',
    department: 'Social Justice and Special Assistance Department',
    description:
      'Maintenance allowance and fee reimbursement for Scheduled Caste students pursuing post-matriculation courses in Maharashtra.',
    eligibilityCriteria:
      'SC category, Maharashtra domicile, annual family income up to Rs. 2,50,000, enrolled in a recognised post-matric course.',
    incomeLimit: 250000,
    categories: [Category.SC],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [...COMMON_DOCS, DocumentType.CASTE_CERTIFICATE],
    benefitAmount: 42000,
  },
  {
    code: 'VJNT-PMS-OBC',
    name: 'Post Matric Scholarship for VJNT, OBC and SBC Students',
    department: 'VJNT, OBC and SBC Welfare Department',
    description:
      'Scholarship covering tuition, exam fees and maintenance for VJNT, OBC and SBC students in professional and non-professional courses.',
    eligibilityCriteria:
      'OBC / VJNT / SBC category, Maharashtra domicile, annual family income up to Rs. 1,50,000.',
    incomeLimit: 150000,
    categories: [Category.OBC, Category.VJNT, Category.SBC],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [...COMMON_DOCS, DocumentType.CASTE_CERTIFICATE],
    benefitAmount: 36000,
  },
  {
    code: 'HED-EBC-SHAHU',
    name: 'Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti (EBC)',
    department: 'Higher Education Department',
    description:
      'Fifty percent tuition and exam fee concession for economically backward class students in professional courses.',
    eligibilityCriteria:
      'Open / EWS category, Maharashtra domicile, annual family income up to Rs. 8,00,000.',
    incomeLimit: 800000,
    categories: [Category.OPEN, Category.EWS],
    minPercentage: 60,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 4,
    requiredDocuments: [...COMMON_DOCS, DocumentType.FEE_RECEIPT],
    benefitAmount: 55000,
  },
  {
    code: 'HED-PDVN-HOSTEL',
    name: 'Dr. Panjabrao Deshmukh Vasatigruh Nirvah Bhatta',
    department: 'Higher Education Department',
    description:
      'Hostel maintenance allowance for students of registered labourers and marginal land holders studying away from home.',
    eligibilityCriteria:
      'Maharashtra domicile, hostel resident, annual family income up to Rs. 8,00,000, minimum 50 percent in previous examination.',
    incomeLimit: 800000,
    categories: [],
    minPercentage: 50,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [...COMMON_DOCS, DocumentType.BANK_PASSBOOK_DEMO],
    benefitAmount: 30000,
  },
  {
    code: 'MIN-SCH-HED',
    name: 'Scholarship for Minority Community Students',
    department: 'Minority Development Department',
    description:
      'Educational assistance for students belonging to notified minority communities pursuing higher education in Maharashtra.',
    eligibilityCriteria:
      'Minority community, Maharashtra domicile, annual family income up to Rs. 2,50,000.',
    incomeLimit: 250000,
    categories: [Category.MINORITY, Category.OPEN, Category.OBC],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [...COMMON_DOCS],
    benefitAmount: 25000,
  },
  {
    code: 'TDD-PMS-ST',
    name: 'Post Matric Scholarship for Scheduled Tribe Students',
    department: 'Tribal Development Department',
    description:
      'Maintenance allowance, tuition and exam fee reimbursement for Scheduled Tribe students in post-matric courses.',
    eligibilityCriteria:
      'ST category, Maharashtra domicile, annual family income up to Rs. 2,50,000.',
    incomeLimit: 250000,
    categories: [Category.ST],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [...COMMON_DOCS, DocumentType.CASTE_CERTIFICATE],
    benefitAmount: 45000,
  },
  {
    code: 'HED-EKLAVYA-MERIT',
    name: 'Eklavya Merit Scholarship',
    department: 'Higher Education Department',
    description:
      'Merit scholarship for meritorious students of Maharashtra pursuing post graduate and professional degree courses.',
    eligibilityCriteria:
      'Minimum 60 percent in the previous examination, Maharashtra domicile, annual family income up to Rs. 2,00,000.',
    incomeLimit: 200000,
    categories: [],
    minPercentage: 60,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 2,
    maxCourseYear: 5,
    requiredDocuments: [DocumentType.PHOTO, DocumentType.MARKSHEET_PREVIOUS, DocumentType.INCOME_CERTIFICATE],
    benefitAmount: 20000,
  },
  {
    code: 'WCD-GIRL-EDU',
    name: 'Savitribai Phule Scholarship for Girl Students',
    department: 'Women and Child Development Department',
    description:
      'Encouragement scholarship for girl students of Maharashtra continuing higher education after class twelve.',
    eligibilityCriteria:
      'Female applicant, Maharashtra domicile, annual family income up to Rs. 8,00,000, minimum 50 percent in previous examination.',
    incomeLimit: 800000,
    categories: [],
    minPercentage: 50,
    genderRestriction: Gender.FEMALE,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 5,
    requiredDocuments: [DocumentType.PHOTO, DocumentType.DOMICILE_CERTIFICATE, DocumentType.MARKSHEET_PREVIOUS],
    benefitAmount: 18000,
  },
  {
    code: 'SJSA-DIV-YANG',
    name: 'Scholarship for Students with Disability',
    department: 'Social Justice and Special Assistance Department',
    description:
      'Financial assistance, reader allowance and escort allowance for students with a certified disability of forty percent or more.',
    eligibilityCriteria:
      'Certified disability, Maharashtra domicile, annual family income up to Rs. 3,00,000.',
    incomeLimit: 300000,
    categories: [],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: true,
    minCourseYear: 1,
    maxCourseYear: 6,
    requiredDocuments: [...COMMON_DOCS],
    benefitAmount: 28000,
  },
  {
    code: 'VJNT-TUITION-FEE',
    name: 'Tuition Fee and Examination Fee Reimbursement (VJNT and SBC)',
    department: 'VJNT, OBC and SBC Welfare Department',
    description:
      'Full reimbursement of tuition and examination fees for VJNT and SBC students in government and aided institutes.',
    eligibilityCriteria:
      'VJNT / SBC category, Maharashtra domicile, annual family income up to Rs. 1,00,000.',
    incomeLimit: 100000,
    categories: [Category.VJNT, Category.SBC],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: 1,
    maxCourseYear: 4,
    requiredDocuments: [...COMMON_DOCS, DocumentType.FEE_RECEIPT, DocumentType.CASTE_CERTIFICATE],
    benefitAmount: 32000,
  },
  {
    code: 'SJSA-CLOSED-2024',
    name: 'Vocational Training Stipend (closed for 2025-26)',
    department: 'Skill Development Department',
    description:
      'Stipend for short term vocational training. Retained in the demo data as an inactive scheme.',
    eligibilityCriteria: 'Scheme window closed. Kept to demonstrate inactive scheme filtering.',
    incomeLimit: 200000,
    categories: [],
    minPercentage: null,
    genderRestriction: null,
    requiresDomicile: true,
    requiresDisability: false,
    minCourseYear: null,
    maxCourseYear: null,
    requiredDocuments: [DocumentType.PHOTO, DocumentType.INCOME_CERTIFICATE],
    benefitAmount: 12000,
    isActive: false,
  },


];

const CITIZENS = [
  {
    fullName: 'Rahul Anil Jadhav',
    email: 'rahul.jadhav@example.com',
    mobile: '9822011001',
    profile: {
      firstName: 'Rahul',
      middleName: 'Anil',
      lastName: 'Jadhav',
      dateOfBirth: new Date('2004-06-12'),
      gender: Gender.MALE,
      fatherName: 'Anil Jadhav',
      motherName: 'Sunita Jadhav',
      addressLine: 'Plot 14, Shivneri Colony',
      district: 'Pune',
      taluka: 'Haveli',
      village: 'Wagholi',
      pincode: '412207',
      category: Category.SC,
      religion: Religion.BUDDHIST,
      annualFamilyIncome: 180000,
      isMaharashtraDomicile: true,
      isDisabled: false,
      instituteName: 'College of Engineering, Pune',
      instituteDistrict: 'Pune',
      courseName: 'B.E. Mechanical Engineering',
      courseYear: 3,
      admissionYear: 2023,
      previousPercentage: 78.4,
      hostelResident: true,
      bankName: 'Bank of Maharashtra (demo)',
      bankAccountNumber: '600112233445',
      bankIfsc: 'MAHB0001234',
    },
  },
  {
    fullName: 'Sneha Ramesh Patil',
    email: 'sneha.patil@example.com',
    mobile: '9822011002',
    profile: {
      firstName: 'Sneha',
      middleName: 'Ramesh',
      lastName: 'Patil',
      dateOfBirth: new Date('2005-02-25'),
      gender: Gender.FEMALE,
      fatherName: 'Ramesh Patil',
      motherName: 'Vaishali Patil',
      addressLine: 'Near Kalika Mandir, Old Agra Road',
      district: 'Nashik',
      taluka: 'Nashik',
      village: 'Panchavati',
      pincode: '422003',
      category: Category.OBC,
      religion: Religion.HINDU,
      annualFamilyIncome: 120000,
      isMaharashtraDomicile: true,
      isDisabled: false,
      instituteName: 'K. K. Wagh Institute of Engineering Education and Research',
      instituteDistrict: 'Nashik',
      courseName: 'B.Tech Computer Engineering',
      courseYear: 2,
      admissionYear: 2024,
      previousPercentage: 82.1,
      hostelResident: false,
      bankName: 'State Bank of India (demo)',
      bankAccountNumber: '300998877665',
      bankIfsc: 'SBIN0004321',
    },
  },
  {
    fullName: 'Imran Yusuf Shaikh',
    email: 'imran.shaikh@example.com',
    mobile: '9822011003',
    profile: {
      firstName: 'Imran',
      middleName: 'Yusuf',
      lastName: 'Shaikh',
      dateOfBirth: new Date('2003-11-08'),
      gender: Gender.MALE,
      fatherName: 'Yusuf Shaikh',
      motherName: 'Nasreen Shaikh',
      addressLine: 'Roshan Gate Road',
      district: 'Chhatrapati Sambhajinagar',
      taluka: 'Aurangabad',
      village: 'Kranti Chowk',
      pincode: '431001',
      category: Category.MINORITY,
      religion: Religion.MUSLIM,
      annualFamilyIncome: 210000,
      isMaharashtraDomicile: true,
      isDisabled: false,
      instituteName: 'Government College of Pharmacy, Chhatrapati Sambhajinagar',
      instituteDistrict: 'Chhatrapati Sambhajinagar',
      courseName: 'B.Pharm',
      courseYear: 3,
      admissionYear: 2023,
      previousPercentage: 68.9,
      hostelResident: true,
      bankName: 'Bank of Baroda (demo)',
      bankAccountNumber: '450077665544',
      bankIfsc: 'BARB0AURANG',
    },
  },
  {
    fullName: 'Pooja Sanjay Deshmukh',
    email: 'pooja.deshmukh@example.com',
    mobile: '9822011004',
    profile: {
      firstName: 'Pooja',
      middleName: 'Sanjay',
      lastName: 'Deshmukh',
      dateOfBirth: new Date('2004-09-19'),
      gender: Gender.FEMALE,
      fatherName: 'Sanjay Deshmukh',
      motherName: 'Manisha Deshmukh',
      addressLine: 'Flat 302, Ram Nagar',
      district: 'Nagpur',
      taluka: 'Nagpur Urban',
      village: 'Dharampeth',
      pincode: '440010',
      category: Category.EWS,
      religion: Religion.HINDU,
      annualFamilyIncome: 460000,
      isMaharashtraDomicile: true,
      isDisabled: false,
      instituteName: 'Visvesvaraya National Institute of Technology, Nagpur',
      instituteDistrict: 'Nagpur',
      courseName: 'B.Tech Electronics and Communication',
      courseYear: 2,
      admissionYear: 2024,
      previousPercentage: 74.6,
      hostelResident: true,
      bankName: 'HDFC Bank (demo)',
      bankAccountNumber: '210044556677',
      bankIfsc: 'HDFC0000123',
    },
  },
  {
    fullName: 'Akash Bhaskar Gaikwad',
    email: 'akash.gaikwad@example.com',
    mobile: '9822011005',
    profile: {
      firstName: 'Akash',
      middleName: 'Bhaskar',
      lastName: 'Gaikwad',
      dateOfBirth: new Date('2002-04-03'),
      gender: Gender.MALE,
      fatherName: 'Bhaskar Gaikwad',
      motherName: 'Mangala Gaikwad',
      addressLine: 'Adivasi Wasti, Post Dhadgaon',
      district: 'Nandurbar',
      taluka: 'Akkalkuwa',
      village: 'Dhadgaon',
      pincode: '425414',
      category: Category.ST,
      religion: Religion.HINDU,
      annualFamilyIncome: 90000,
      isMaharashtraDomicile: true,
      isDisabled: true,
      instituteName: 'Government Polytechnic, Nandurbar',
      instituteDistrict: 'Nandurbar',
      courseName: 'Diploma in Civil Engineering',
      courseYear: 3,
      admissionYear: 2022,
      previousPercentage: 61.2,
      hostelResident: true,
      bankName: 'Central Bank of India (demo)',
      bankAccountNumber: '780033221100',
      bankIfsc: 'CBIN0281234',
    },
  },

];

/** Happy-path workflow order used to build a realistic timeline. */
const STATUS_PATH: ApplicationStatus[] = [
  ApplicationStatus.DRAFT,
  ApplicationStatus.SUBMITTED,
  ApplicationStatus.UNDER_SCRUTINY,
  ApplicationStatus.INSTITUTE_VERIFICATION,
  ApplicationStatus.DEPARTMENT_VERIFICATION,
  ApplicationStatus.APPROVED,
  ApplicationStatus.PAYMENT_PENDING,
  ApplicationStatus.PAID,
];

const STATUS_REMARKS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft created by applicant',
  SUBMITTED: 'Application submitted by applicant',
  UNDER_SCRUTINY: 'Application taken up for scrutiny at district office',
  INSTITUTE_VERIFICATION: 'Forwarded to institute for verification of admission and fees',
  DEPARTMENT_VERIFICATION: 'Institute verification complete, forwarded to department',
  APPROVED: 'Sanctioned by competent authority',
  REJECTED: 'Application rejected after scrutiny',
  PAYMENT_PENDING: 'Sanction letter generated, payment advice under process',
  PAID: 'Amount credited to the demo bank account',
};

const APPLICATIONS = [
  { citizen: 0, scheme: 'SJSA-PMS-SC', target: ApplicationStatus.PAID, type: 'FRESH' as const },
  { citizen: 0, scheme: 'HED-PDVN-HOSTEL', target: ApplicationStatus.PAYMENT_PENDING, type: 'FRESH' as const },
  { citizen: 1, scheme: 'VJNT-PMS-OBC', target: ApplicationStatus.APPROVED, type: 'RENEWAL' as const },
  { citizen: 1, scheme: 'WCD-GIRL-EDU', target: ApplicationStatus.SUBMITTED, type: 'FRESH' as const },
  { citizen: 2, scheme: 'MIN-SCH-HED', target: ApplicationStatus.UNDER_SCRUTINY, type: 'FRESH' as const },
  { citizen: 3, scheme: 'HED-EBC-SHAHU', target: ApplicationStatus.INSTITUTE_VERIFICATION, type: 'FRESH' as const },
  { citizen: 3, scheme: 'WCD-GIRL-EDU', target: ApplicationStatus.DRAFT, type: 'FRESH' as const },
  { citizen: 4, scheme: 'TDD-PMS-ST', target: ApplicationStatus.DEPARTMENT_VERIFICATION, type: 'RENEWAL' as const },
  {
    citizen: 4,
    scheme: 'SJSA-DIV-YANG',
    target: ApplicationStatus.REJECTED,
    type: 'FRESH' as const,
    rejectionReason: 'Disability certificate issued outside Maharashtra, fresh certificate required',
  },
];

const GRIEVANCES = [
  {
    citizen: 0,
    category: 'Payment',
    subject: 'Scholarship amount credited is lower than sanctioned',
    description:
      'The sanction letter mentions Rs. 42000 but the demo bank account shows a lower credit. Request verification of the payment advice.',
    status: 'RESOLVED' as const,
    response: 'Amount was released in two instalments. Second instalment reflects in the demo ledger.',
  },
  {
    citizen: 2,
    category: 'Verification delay',
    subject: 'Application pending at scrutiny stage for a long time',
    description:
      'My application is still under scrutiny at the district office. Requesting an update on the expected timeline.',
    status: 'IN_PROGRESS' as const,
    response: 'Scrutiny is in progress at the district office. Expected completion within seven working days.',
  },
  {
    citizen: 4,
    category: 'Rejection',
    subject: 'Request to reconsider rejected application',
    description:
      'My application was rejected due to the disability certificate. I have applied for a fresh certificate and request reconsideration.',
    status: 'OPEN' as const,
    response: null,
  },
  {
    citizen: 3,
    category: 'Profile',
    subject: 'Unable to update institute name in profile',
    description: 'The institute name in my profile needs correction before I submit the application.',
    status: 'CLOSED' as const,
    response: 'Profile is editable from the profile section. Correction completed.',
  },
];

function timelineFor(target: ApplicationStatus): ApplicationStatus[] {
  if (target === ApplicationStatus.REJECTED) {
    return [ApplicationStatus.DRAFT, ApplicationStatus.SUBMITTED, ApplicationStatus.UNDER_SCRUTINY, ApplicationStatus.REJECTED];
  }
  return STATUS_PATH.slice(0, STATUS_PATH.indexOf(target) + 1);
}

async function main() {
  console.log('Clearing existing demo data...');
  await prisma.applicationStatusHistory.deleteMany();
  await prisma.document.deleteMany();
  await prisma.application.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.grievance.deleteMany();
  await prisma.applicantProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.scheme.deleteMany();

  const [citizenHash, adminHash] = await Promise.all([
    bcrypt.hash(CITIZEN_PASSWORD, 10),
    bcrypt.hash(ADMIN_PASSWORD, 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      fullName: 'Demo Scholarship Administrator',
      email: 'admin@mahadbt-demo.gov.in',
      mobile: '9820000000',
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  console.log('Creating schemes...');
  const schemes = await Promise.all(
    SCHEMES.map((scheme) =>
      prisma.scheme.create({
        data: {
          ...scheme,
          academicYear: ACADEMIC_YEAR,
          isActive: 'isActive' in scheme ? Boolean(scheme.isActive) : true,
        },
      }),
    ),
  );
  const schemeByCode = new Map(schemes.map((scheme) => [scheme.code, scheme]));

  console.log('Creating citizens and profiles...');
  const citizens = [];
  for (const citizen of CITIZENS) {
    const user = await prisma.user.create({
      data: {
        fullName: citizen.fullName,
        email: citizen.email,
        mobile: citizen.mobile,
        passwordHash: citizenHash,
        role: Role.CITIZEN,
        profile: { create: { ...citizen.profile, profileCompleteness: 100 } },
      },
    });
    citizens.push(user);
  }

  console.log('Creating applications, timelines and documents...');
  let counter = 1;
  for (const spec of APPLICATIONS) {
    const user = citizens[spec.citizen];
    const scheme = schemeByCode.get(spec.scheme)!;
    const profile = CITIZENS[spec.citizen].profile;
    const stages = timelineFor(spec.target);
    const baseDaysAgo = 60;
    const isFinalPaid = spec.target === ApplicationStatus.PAID;

    const application = await prisma.application.create({
      data: {
        applicationNo: ref('MDBT', counter++),
        userId: user.id,
        schemeId: scheme.id,
        academicYear: ACADEMIC_YEAR,
        type: spec.type,
        status: spec.target,
        instituteName: profile.instituteName,
        courseName: profile.courseName,
        courseYear: profile.courseYear,
        requestedAmount: scheme.benefitAmount,
        remarks: STATUS_REMARKS[spec.target],
        rejectionReason: 'rejectionReason' in spec ? spec.rejectionReason : null,
        createdAt: daysAgo(baseDaysAgo),
        submittedAt: stages.length > 1 ? daysAgo(baseDaysAgo - 3) : null,
        approvedAt: stages.includes(ApplicationStatus.APPROVED) ? daysAgo(baseDaysAgo - 30) : null,
        paidAt: isFinalPaid ? daysAgo(baseDaysAgo - 45) : null,
        disbursedAmount: isFinalPaid ? scheme.benefitAmount : null,
        statusHistory: {
          create: stages.map((status, index) => ({
            fromStatus: index === 0 ? null : stages[index - 1],
            toStatus: status,
            remarks: status === ApplicationStatus.REJECTED && 'rejectionReason' in spec
              ? String(spec.rejectionReason)
              : STATUS_REMARKS[status],
            changedById: index === 0 || status === ApplicationStatus.SUBMITTED ? user.id : admin.id,
            createdAt: daysAgo(baseDaysAgo - index * 6),
          })),
        },
      },
    });

    const docsVerified = stages.length > 3;
    await prisma.document.createMany({
      data: scheme.requiredDocuments.map((type) => ({
        applicationId: application.id,
        type,
        fileName: `${type.toLowerCase()}_${application.applicationNo}.pdf`,
        filePath: `uploads/${application.id}/${type.toLowerCase()}.pdf`,
        mimeType: 'application/pdf',
        sizeInBytes: 120000 + Math.floor(Math.random() * 400000),
        verificationStatus: spec.target === ApplicationStatus.REJECTED
          ? 'REJECTED'
          : docsVerified
            ? 'VERIFIED'
            : 'PENDING',
        verificationRemarks: docsVerified ? 'Verified against uploaded copy (demo)' : null,
      })),
    });

    // notification trail for this application
    if (stages.length > 1) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: 'APPLICATION_SUBMITTED',
          title: 'Application submitted',
          message: `Your application ${application.applicationNo} for ${scheme.name} has been submitted.`,
          isRead: true,
          createdAt: daysAgo(baseDaysAgo - 3),
        },
      });
    }
    if (spec.target !== ApplicationStatus.DRAFT && spec.target !== ApplicationStatus.SUBMITTED) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type:
            spec.target === ApplicationStatus.APPROVED
              ? 'APPLICATION_APPROVED'
              : spec.target === ApplicationStatus.REJECTED
                ? 'APPLICATION_REJECTED'
                : 'STATUS_CHANGED',
          title: `Application ${application.applicationNo}: ${spec.target}`,
          message: STATUS_REMARKS[spec.target],
          isRead: false,
          createdAt: daysAgo(5),
        },
      });
    }
  }

  console.log('Creating grievances...');
  let grievanceCounter = 1;
  for (const grievance of GRIEVANCES) {
    const user = citizens[grievance.citizen];
    const created = await prisma.grievance.create({
      data: {
        ticketNo: ref('GRV', grievanceCounter++),
        userId: user.id,
        category: grievance.category,
        subject: grievance.subject,
        description: grievance.description,
        status: grievance.status,
        response: grievance.response,
        respondedAt: grievance.response ? daysAgo(4) : null,
        createdAt: daysAgo(12),
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'GRIEVANCE_UPDATED',
        title: `Grievance ${created.ticketNo}: ${created.status}`,
        message: created.response ?? 'Your grievance has been registered and is awaiting action.',
        isRead: created.status === 'CLOSED',
        createdAt: daysAgo(4),
      },
    });
  }

  console.log('Adding general notifications...');
  await prisma.notification.createMany({
    data: citizens.map((user) => ({
      userId: user.id,
      type: 'GENERAL' as const,
      title: `Scholarship window open for ${ACADEMIC_YEAR}`,
      message: `Applications for the academic year ${ACADEMIC_YEAR} are open. Check your eligible schemes on the dashboard.`,
      isRead: false,
      createdAt: daysAgo(20),
    })),
  });

  const counts = {
    users: await prisma.user.count(),
    schemes: await prisma.scheme.count(),
    applications: await prisma.application.count(),
    statusHistory: await prisma.applicationStatusHistory.count(),
    documents: await prisma.document.count(),
    grievances: await prisma.grievance.count(),
    notifications: await prisma.notification.count(),
  };

  console.log('\nSeed complete:', counts);
  console.log(`\nCitizen logins (password: ${CITIZEN_PASSWORD})`);
  CITIZENS.forEach((citizen) => console.log(`  ${citizen.email}`));
  console.log(`\nAdmin login: admin@mahadbt-demo.gov.in (password: ${ADMIN_PASSWORD})`);


}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Seed failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });




