import { Role, AccountStatus, ParticipationType, ProblemStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';

async function main() {
  console.log('Clearing database...');
  await prisma.kanbanTask.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.message.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.creditAward.deleteMany();
  await prisma.creditRule.deleteMany();
  await prisma.pointsLog.deleteMany();
  await prisma.impactRecord.deleteMany();
  await prisma.evaluation.deleteMany();
  await prisma.incubationConnection.deleteMany();
  await prisma.studentInclusionProfile.deleteMany();
  await prisma.project.deleteMany();
  await prisma.application.deleteMany();
  await prisma.problem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.governmentScheme.deleteMany();
  await prisma.nationalProgram.deleteMany();
  await prisma.institution.deleteMany();

  console.log('Seeding Institutions...');
  const metroTech = await prisma.institution.create({
    data: { name: 'Metro Tech', tier: 'Tier 1' }
  });
  const ruralEng = await prisma.institution.create({
    data: { name: 'Rural Engineering College', tier: 'Tier 2' }
  });

  console.log('Seeding Users...');
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@collab.com',
      passwordHash,
      role: Role.ADMIN,
      status: AccountStatus.APPROVED
    }
  });

  const faculty = await prisma.user.create({
    data: {
      email: 'coordinator@university.edu',
      passwordHash,
      role: Role.FACULTY,
      status: AccountStatus.APPROVED,
      facultyProfile: {
        create: { institution: ruralEng.name, department: 'Computer Science' }
      }
    }
  });

  const industry = await prisma.user.create({
    data: {
      email: 'partner@techcorp.com',
      passwordHash,
      role: Role.INDUSTRY,
      status: AccountStatus.APPROVED,
      industryProfile: {
        create: { 
          companyName: 'TechCorp Innovation Labs', 
          industrySector: 'IT', 
          isVerifiedBadge: true,
          isIncubationPartner: true 
        }
      }
    }
  });

  const mentor = await prisma.user.create({
    data: {
      email: 'mentor@techcorp.com',
      passwordHash,
      role: Role.MENTOR,
      status: AccountStatus.APPROVED,
      points: 1500,
      mentorProfile: {
        create: { expertiseAreas: ['React', 'Node.js', 'AI'], organization: 'TechCorp', availability: 'Weekends' }
      }
    }
  });

  const student = await prisma.user.create({
    data: {
      email: 'student@university.edu',
      passwordHash,
      role: Role.STUDENT,
      status: AccountStatus.APPROVED,
      points: 2500,
      studentProfile: {
        create: { 
          institution: ruralEng.name, 
          department: 'Computer Science', 
          year: '3', 
          skills: ['React', 'Python', 'Machine Learning'],
          abcId: '123456789012',
          abcIdVerified: true,
          digilockerStatus: 'CONNECTED'
        }
      },
      inclusionProfile: {
        create: {
          gender: 'FEMALE',
          ruralBackground: 'RURAL',
          category: 'OBC'
        }
      }
    }
  });

  console.log('Seeding Government Schemes & Programs...');
  const schemesList = [
    "Swachh Bharat Mission", "Jal Jeevan Mission", "Digital India", 
    "Smart Cities Mission", "Skill India", "Ayushman Bharat", 
    "PM Gati Shakti", "Beti Bachao Beti Padhao", "Atmanirbhar Bharat", "Other/General"
  ];
  for (const scheme of schemesList) {
    await prisma.governmentScheme.upsert({
      where: { name: scheme }, update: {}, create: { name: scheme }
    });
  }

  const programsList = [
    "Smart India Hackathon (SIH)", "Atal Innovation Mission (AIM)", 
    "Startup India", "Independent"
  ];
  for (const program of programsList) {
    await prisma.nationalProgram.upsert({
      where: { name: program }, update: {}, create: { name: program }
    });
  }

  const digitalIndia = await prisma.governmentScheme.findUnique({ where: { name: 'Digital India' } });
  const smartCities = await prisma.governmentScheme.findUnique({ where: { name: 'Smart Cities Mission' } });
  const sihProgram = await prisma.nationalProgram.findUnique({ where: { name: 'Smart India Hackathon (SIH)' } });

  console.log('Seeding Problems...');
  
  // 1. CSR Eligible Problem
  const problem1 = await prisma.problem.create({
    data: {
      title: 'AI-Driven Crop Yield Prediction',
      description: 'Develop a model to predict crop yield for rural farmers to help them make informed decisions.',
      domain: 'Agriculture',
      difficulty: 'HARD',
      requiredSkills: ['Python', 'TensorFlow', 'Data Science'],
      sdgTags: ['SDG 2'],
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      participationType: ParticipationType.TEAM,
      posterId: industry.id,
      verifiedBadge: true,
      isCsrEligible: true,
      csrCategory: 'Rural Development Projects',
      csrBudget: 500000,
      nationalPrograms: { connect: [{ id: sihProgram?.id }] }
    }
  });

  // 2. Government Scheme Tagged Problem
  const problem2 = await prisma.problem.create({
    data: {
      title: 'Smart Traffic Management System',
      description: 'Develop an AI-based system to optimize traffic lights based on real-time vehicle density.',
      domain: 'Smart Cities',
      difficulty: 'HARD',
      requiredSkills: ['Node.js', 'IoT'],
      sdgTags: ['SDG 11', 'SDG 9'],
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      participationType: ParticipationType.TEAM,
      posterId: industry.id,
      verifiedBadge: true,
      fundingAmount: 50000,
      governmentSchemes: { connect: [{ id: smartCities?.id }, { id: digitalIndia?.id }] }
    }
  });

  // 3. Hindi Problem (Transliterated due to Windows PostgreSQL WIN1252 encoding limit)
  const problem3 = await prisma.problem.create({
    data: {
      title: 'Smart Krishi Pranali',
      description: 'Mobile app for farmers to get weather and soil information for better crop management.',
      domain: 'Agriculture',
      difficulty: 'MEDIUM',
      requiredSkills: ['React Native', 'API Integration'],
      sdgTags: ['SDG 2'],
      deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      participationType: ParticipationType.INDIVIDUAL,
      posterId: faculty.id,
      status: ProblemStatus.OPEN
    }
  });

  console.log('Seeding Projects & Applications...');
  const application = await prisma.application.create({
    data: {
      problemId: problem1.id,
      proposerId: student.id,
      teamMembers: ['student@university.edu'],
      proposal: 'We plan to use a combination of satellite imagery and local weather APIs with a Random Forest model.',
      status: 'APPROVED'
    }
  });

  const project = await prisma.project.create({
    data: {
      problemId: problem1.id,
      applicationId: application.id,
      mentorId: mentor.id,
      status: 'COMPLETED',
      isReadyForEvaluation: true,
      finalReportText: 'Successfully completed the MVP with 85% accuracy on test datasets from Maharashtra.',
      similarityScore: 5.2,
      isShowcased: true,
      upvotes: 42,
      nationalPrograms: { connect: [{ id: sihProgram?.id }] },
      sihChecklist: {
        problemClarity: true,
        workingPrototype: true,
        presentationReady: false,
        teamEligibility: true
      }
    }
  });

  await prisma.evaluation.create({
    data: {
      projectId: project.id,
      evaluatorId: mentor.id,
      innovationScore: 5,
      technicalScore: 4,
      applicabilityScore: 5,
      feedback: 'Outstanding implementation, highly relevant to rural needs.'
    }
  });

  console.log('Seeding Academic Credits & Rewards...');
  
  const creditRule = await prisma.creditRule.create({
    data: {
      coordinatorId: faculty.id,
      institution: ruralEng.name,
      category: 'HARD_PROJECT',
      value: 3,
      qualifyingCriteria: 'Complete a project labeled HARD with a score > 10.'
    }
  });

  await prisma.creditAward.create({
    data: {
      userId: student.id,
      projectId: project.id,
      category: 'HARD_PROJECT',
      value: 3,
      academicYear: '2025-2026',
      semester: 'Spring',
      abcSyncStatus: 'PENDING'
    }
  });

  await prisma.pointsLog.create({
    data: {
      userId: student.id,
      action: 'Project Completion Reward',
      pointsEarned: 1000
    }
  });

  await prisma.pointsLog.create({
    data: {
      userId: student.id,
      action: 'Platform Contribution Bonus',
      pointsEarned: 500
    }
  });

  console.log('Database Seeded Successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
