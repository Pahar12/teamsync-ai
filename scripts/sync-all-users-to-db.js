const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function syncAllUsers() {
  console.log('🚀 Syncing all 22 users from JSON to Supabase database...');
  const jsonPath = path.join(__dirname, '..', 'data', 'teamsync-data.json');
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

  for (const u of data.users) {
    const profile = (data.profiles || []).find(sp => sp.userId === u.id) || {};
    const uSkills = data.userSkills.filter(us => us.userId === u.id);
    const uSlots = data.availabilitySlots.filter(as => as.userId === u.id);

    // Upsert User
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role || 'STUDENT',
        avatarUrl: u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      },
      create: {
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role || 'STUDENT',
        avatarUrl: u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        passwordHash: u.passwordHash,
      },
    });

    // Upsert Profile
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {
        department: profile.department || 'Computer Science',
        academicYear: profile.academicYear || 3,
        interests: JSON.stringify(profile.areasOfInterest || ['Web Development']),
        preferredRoles: JSON.stringify(profile.preferredRoles || ['Full-Stack Developer']),
        weeklyAvailabilityHours: profile.weeklyAvailabilityHours || 15,
        workloadCapacity: (profile.weeklyAvailabilityHours || 15) + 5,
        bio: profile.bio || `${u.name} is a student in ${profile.department || 'Computer Science'}.`,
      },
      create: {
        userId: user.id,
        department: profile.department || 'Computer Science',
        academicYear: profile.academicYear || 3,
        interests: JSON.stringify(profile.areasOfInterest || ['Web Development']),
        preferredRoles: JSON.stringify(profile.preferredRoles || ['Full-Stack Developer']),
        weeklyAvailabilityHours: profile.weeklyAvailabilityHours || 15,
        workloadCapacity: (profile.weeklyAvailabilityHours || 15) + 5,
        bio: profile.bio || `${u.name} is a student in ${profile.department || 'Computer Science'}.`,
      },
    });

    // Upsert Skills
    for (const sk of uSkills) {
      await prisma.userSkill.upsert({
        where: {
          userId_skillId: { userId: user.id, skillId: sk.skillId },
        },
        update: { proficiencyLevel: sk.proficiencyLevel },
        create: {
          userId: user.id,
          skillId: sk.skillId,
          proficiencyLevel: sk.proficiencyLevel,
          verified: sk.verified !== undefined ? sk.verified : true,
        },
      });
    }

    // Upsert Availability
    await prisma.availabilitySlot.deleteMany({ where: { userId: user.id } });
    if (uSlots.length > 0) {
      await prisma.availabilitySlot.createMany({
        data: uSlots.map(s => ({
          userId: user.id,
          dayOfWeek: s.dayOfWeek,
          startHour: s.startHour,
          endHour: s.endHour,
        })),
      });
    }
  }

  const count = await prisma.user.count();
  console.log(`✅ Successfully synced all ${count} users into Supabase!`);
}

syncAllUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
