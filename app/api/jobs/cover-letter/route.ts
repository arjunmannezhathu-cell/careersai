import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import db from '@/lib/db';
import { callGroq } from '@/lib/ai-service';

export async function POST(req: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { jobId, jobTitle, company, description } = await req.json();

    const profile: any = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(session.userId);

    const prompt = `Write a professional, highly customized cover letter for:
    Role: ${jobTitle}
    Company: ${company}
    Job Description: ${description}
    
    My Profile:
    Name: ${profile.full_name}
    Bio: ${profile.bio}
    Skills: ${profile.skills}
    Experience: ${profile.experience}
    
    The cover letter should be modern, punchy, and highlight exactly why my skills match the role.`;

    try {
        const coverLetter = await callGroq([{ role: 'user', content: prompt }]);
        return NextResponse.json({ coverLetter });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
