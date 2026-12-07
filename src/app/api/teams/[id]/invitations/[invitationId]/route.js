import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { respondToTeamInvitation, logAudit } from '@/services/store';

export async function POST(request, { params }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in to respond to project invitations.' }, { status: 401 });
  }

  try {
    const { id: teamId, invitationId } = await params;
    const body = await request.json();
    const { decision } = body;

    if (!decision || (decision !== 'ACCEPT' && decision !== 'REJECT')) {
      return NextResponse.json({ error: 'Valid decision ("ACCEPT" or "REJECT") is required' }, { status: 400 });
    }

    const result = await respondToTeamInvitation({
      invitationId,
      userId: session.id,
      decision,
    });

    await logAudit({
      userId: session.id,
      action: decision === 'ACCEPT' ? 'TEAM_INVITATION_ACCEPTED' : 'TEAM_INVITATION_DECLINED',
      entityType: 'Team',
      entityId: teamId,
      details: `User ${session.id} ${decision.toLowerCase()}ed invitation ${invitationId}`,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Respond to invitation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process invitation response' }, { status: 400 });
  }
}
