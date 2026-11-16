import { NextRequest, NextResponse } from 'next/server';
import { validateEmail } from '@/lib/timeline-math';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!validateEmail(email)) {
      return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }

    return NextResponse.json({ ok: true, email });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
}
