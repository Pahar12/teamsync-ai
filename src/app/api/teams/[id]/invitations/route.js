import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createTeamInvitation, logAudit } from '@/services/store';

export async function POST(request, { params }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in to invite contributors.' }, { status: 401 });
  }

  try {
    const { id: teamId } = await params;
    const body = await request.json();
    const { userId: inviteeId, role } = body;

    if (!inviteeId) {
      return NextResponse.json({ error: 'Candidate userId is required' }, { status: 400 });
    }

    const invitation = await createTeamInvitation({
      teamId,
      inviterId: session.id,
      inviteeId,
      role: role || 'Engineer',
    });

    await logAudit({
      userId: session.id,
      action: 'TEAM_INVITATION_SENT',
      entityType: 'Team',
      entityId: teamId,
      details: `Invited user ${inviteeId} to team as ${role || 'Engineer'}`,
    });

    return NextResponse.json({ success: true, invitation });
  } catch (error) {
    console.error('Send invitation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send invitation' }, { status: 400 });
  }
}
