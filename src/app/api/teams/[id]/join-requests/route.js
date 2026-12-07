import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  createJoinRequest,
  getUserJoinRequestForTeam,
  getTeamById,
} from '@/services/store';

export async function GET(request, { params }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: teamId } = await params;
    const team = await getTeamById(teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const isMember = (team.members || []).some(m => m.userId === session.id);
    const existingRequest = await getUserJoinRequestForTeam(teamId, session.id);

    return NextResponse.json({
      isMember,
      existingRequest,
      teamCapacity: team.project?.expectedTeamSize || 5,
      currentMembersCount: (team.members || []).length,
    });
  } catch (error) {
    console.error('Get team join request status error:', error);
    return NextResponse.json({ error: error.message || 'Failed to check join status' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in to request to join.' }, { status: 401 });
  }

  try {
    const { id: teamId } = await params;
    const body = await request.json().catch(() => ({}));
    const { message } = body;

    const result = await createJoinRequest({
      teamId,
      userId: session.id,
      message,
    });

    return NextResponse.json({
      success: true,
      message: 'Join request sent successfully! The team leadership has been notified.',
      request: result,
    });
  } catch (error) {
    console.error('Submit join request error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit join request' }, { status: 400 });
  }
}
