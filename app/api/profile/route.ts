import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import db from '@/lib/db';

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile: any = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(session.userId);
    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    return NextResponse.json(profile);
}

export async function PUT(req: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();

    try {
        db.prepare(`
            UPDATE profiles 
            SET full_name = ?, 
                bio = ?, 
                skills = ?, 
                experience = ?, 
                education = ?, 
                preferred_location = ?, 
                job_type_preference = ?, 
                target_industries = ?, 
                experience_level = ?
            WHERE user_id = ?
        `).run(
            body.full_name || null,
            body.bio || null,
            typeof body.skills === 'string' ? body.skills : JSON.stringify(body.skills) || null,
            body.experience || null,
            body.education || null,
            body.preferred_location || null,
            body.job_type_preference || null,
            body.target_industries || null,
            body.experience_level || null,
            session.userId
        );

        return NextResponse.json({ success: true });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
