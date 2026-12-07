import { NextResponse } from 'next/server';
import { getAdminProjectsHistory } from '@/services/store';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const overview = await getAdminProjectsHistory();
    return NextResponse.json(overview, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Admin project history fetch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load project history' },
      { status: 500 }
    );
  }
}
