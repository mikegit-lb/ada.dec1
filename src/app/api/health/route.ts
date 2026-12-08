import { NextResponse } from 'next/server';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      ok: true,
      service: 'luna-v3',
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
