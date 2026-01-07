import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { hashPassword, createToken, setAuthCookie } from '@/lib/auth';

export async function POST(req: Request) {
    try {
        const { email, password } = await req.json();

        if (!email || !password) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        const hashedPassword = await hashPassword(password);

        const stmt = db.prepare('INSERT INTO users (email, password) VALUES (?, ?)');
        const result = stmt.run(email, hashedPassword);
        const userId = result.lastInsertRowid;

        // Create empty profile
        db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(userId);

        const token = await createToken({ userId, email });
        await setAuthCookie(token);

        return NextResponse.json({ success: true });
    } catch (error: any) {
        if (error.message.includes('UNIQUE constraint failed')) {
            return NextResponse.json({ error: 'User already exists' }, { status: 400 });
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
