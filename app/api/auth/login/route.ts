import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { verifyPassword, createToken, setAuthCookie } from '@/lib/auth';

export async function POST(req: Request) {
    try {
        const { email, password } = await req.json();

        const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

        if (!user || !(await verifyPassword(password, user.password))) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        const token = await createToken({ userId: user.id, email: user.email });
        await setAuthCookie(token);

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
