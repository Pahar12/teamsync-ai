import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { findUserById } from '@/services/store';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const noStoreHeaders = {
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  };

  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { headers: noStoreHeaders });
    }

    let user = null;
    try {
      user = await findUserById(session.id);
    } catch (dbErr) {
      console.warn('findUserById warning during /api/auth/me, falling back to session claims:', dbErr.message);
    }

    if (!user) {
      // If JWT session cookie is valid, preserve verified session identity so UI doesn't falsely drop auth
      return NextResponse.json(
        {
          authenticated: true,
          user: {
            id: session.id,
            name: session.name || 'Student',
            email: session.email,
            role: session.role || 'STUDENT',
            avatarUrl: null,
            studentProfile: null,
            userSkills: [],
            availabilitySlots: [],
          },
        },
        { headers: noStoreHeaders }
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
          studentProfile: user.studentProfile,
          userSkills: user.userSkills,
          availabilitySlots: user.availabilitySlots,
        },
      },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    console.error('Session retrieval error:', error);
    return NextResponse.json({ error: 'Session check failed' }, { status: 500, headers: noStoreHeaders });
  }
}
