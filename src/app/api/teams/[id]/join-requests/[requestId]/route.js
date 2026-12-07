import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { respondToJoinRequest } from '@/services/store';

export async function POST(request, { params }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  try {
    const { id: teamId, requestId } = await params;
    const body = await request.json().catch(() => ({}));
    const { decision } = body; // 'ACCEPT' or 'REJECT'

    if (!decision || (decision !== 'ACCEPT' && decision !== 'REJECT')) {
      return NextResponse.json({ error: 'Decision must be either ACCEPT or REJECT' }, { status: 400 });
    }

    const result = await respondToJoinRequest({
      requestId,
      approverId: session.id,
      decision,
    });

    return NextResponse.json({
      success: true,
      message: decision === 'ACCEPT' ? 'Join request approved! Member has been added.' : 'Join request declined.',
      ...result,
    });
  } catch (error) {
    console.error('Respond to join request error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process request decision' }, { status: 400 });
  }
}
