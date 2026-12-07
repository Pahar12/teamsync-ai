import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getUserDashboard } from '@/services/store';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const dashboard = await getUserDashboard(session.id);
    return NextResponse.json(dashboard);
  } catch (error) {
    console.error('Dashboard fetch error:', error);
    return NextResponse.json({ error: error.message || 'Failed to load dashboard' }, { status: 500 });
  }
}
