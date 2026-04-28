export interface UserProfile {
  // Personal
  firstName: string
  lastName: string
  fullName: string
  email: string
  phone: string
  dateOfBirth: string
  gender: string
  nationality: string

  // Address
  address: string
  addressLine2: string
  city: string
  county: string
  country: string
  countryCode: string
  postcode: string

  // Professional
  currentTitle: string
  currentEmployer: string
  yearsExperience: string
  salaryExpected: string
  noticePeriod: string
  availableFrom: string
  workAuthorized: string
  requireSponsorship: string

  // Online presence
  linkedin: string
  github: string
  website: string

  // Education
  university: string
  degree: string
  degreeField: string
  graduationYear: string
  gpa: string

  // Content fields
  skills: string
  summary: string
  coverLetter: string

  // EEO / voluntary disclosures
  ethnicity: string
  veteranStatus: string
  disability: string
}

export const johnDoe: UserProfile = {
  // ── Personal ────────────────────────────────────────────────────────────────
  firstName: 'John',
  lastName: 'Doe',
  fullName: 'John Doe',
  email: 'john.doe@atlassian.com',
  phone: '+44 7700 900123',
  dateOfBirth: '1995-06-15',
  gender: 'Male',
  nationality: 'British',

  // ── Address ─────────────────────────────────────────────────────────────────
  address: '42 Innovation Street',
  addressLine2: 'Apt 3B',
  city: 'London',
  county: 'Greater London',
  country: 'United Kingdom',
  countryCode: 'GB',
  postcode: 'EC1A 1BB',

  // ── Professional ────────────────────────────────────────────────────────────
  currentTitle: 'Senior Software Engineer, Jira Platform',
  currentEmployer: 'Atlassian',
  yearsExperience: '5',
  salaryExpected: '75000',
  noticePeriod: '1 month',
  availableFrom: '2026-06-01',
  workAuthorized: 'Yes',
  requireSponsorship: 'No',

  // ── Online presence ─────────────────────────────────────────────────────────
  linkedin: 'https://linkedin.com/in/johndoe',
  github: 'https://github.com/johndoe',
  website: 'https://marketplace.atlassian.com/vendors/johndoe',

  // ── Education ───────────────────────────────────────────────────────────────
  university: 'University of London',
  degree: "Bachelor's",
  degreeField: 'Computer Science',
  graduationYear: '2017',
  gpa: '3.8',

  // ── Content fields ──────────────────────────────────────────────────────────
  skills:
    'Jira Software, Jira Service Management, Atlassian Forge, Jira REST API, Confluence, Bitbucket, Java, Kotlin, TypeScript, React, PostgreSQL, Docker, Git, ScriptRunner, Groovy',

  summary:
    'Senior Software Engineer with 5+ years of experience specialising in the Atlassian ecosystem. Deep expertise in Jira Software, Jira Service Management, and Confluence — spanning platform engineering, Forge app development, REST API integration, and enterprise workflow automation. Proven track record of designing scalable Jira configurations and custom apps used by teams of 500+ across multiple organisations.',

  coverLetter: `Dear Hiring Manager,

I am writing to apply for this position. With 5+ years working deeply within the Atlassian ecosystem — including Jira Software, Jira Service Management, and Confluence — I bring both the technical depth and the real-world delivery experience to make an immediate impact.

At Atlassian, I have led the design and development of Forge-based apps now active across dozens of enterprise tenants, built complex automation rules and ScriptRunner workflows that reduced manual project overhead by 60%, and driven migrations of legacy Jira Server instances to Jira Cloud for organisations with thousands of users.

My engineering background (TypeScript, React, Java, Kotlin, REST APIs) means I am equally comfortable building user-facing app UIs as I am writing backend services that interact with the Jira and Confluence REST APIs at scale. I care deeply about developer experience and write clear, maintainable code that teams can evolve confidently.

I am excited by the opportunity to bring this Jira-focused expertise to your team and help drive meaningful improvements in how your organisation plans, tracks, and ships work.

Thank you very much for considering my application.

Yours sincerely,
John Doe`,

  // ── EEO / voluntary disclosures ─────────────────────────────────────────────
  ethnicity: 'Prefer not to say',
  veteranStatus: 'Not a veteran',
  disability: 'No',
}
