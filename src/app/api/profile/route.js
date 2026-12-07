import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { findUserById, updateUserProfile, logAudit } from '@/services/store';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await findUserById(session.id);
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PUT(request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body.avatarUrl !== undefined && body.avatarUrl !== null && body.avatarUrl !== '') {
      if (typeof body.avatarUrl !== 'string') {
        return NextResponse.json({ error: 'Invalid avatar format' }, { status: 400 });
      }
      const isHttp = body.avatarUrl.startsWith('http://') || body.avatarUrl.startsWith('https://');
      const isDataImg = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(body.avatarUrl);
      if (!isHttp && !isDataImg) {
        return NextResponse.json({ error: 'Avatar must be a valid image upload or http(s) URL' }, { status: 400 });
      }
      if (body.avatarUrl.length > 750000) {
        return NextResponse.json({ error: 'Image is too large. Please upload a smaller image.' }, { status: 400 });
      }
    }

    const updatedUser = await updateUserProfile(session.id, body);

    await logAudit({
      userId: session.id,
      action: 'PROFILE_UPDATED',
      entityType: 'StudentProfile',
      entityId: session.id,
      details: 'Updated profile, skills, and availability',
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: error.message || 'Update failed' }, { status: 400 });
  }
}
