import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { purchaseShopItem } from '@/lib/shop-service';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const itemId =
      body && typeof body === 'object' && 'itemId' in body
        ? (body as { itemId: unknown }).itemId
        : undefined;

    const result = await purchaseShopItem(db, student.studentId, itemId);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/student/shop/buy failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
