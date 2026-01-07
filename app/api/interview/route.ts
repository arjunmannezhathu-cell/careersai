import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import db from '@/lib/db';
import { callGroq } from '@/lib/ai-service';

export const dynamic = 'force-dynamic';

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile: any = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(session.userId);
    const interviewData = profile.raw_interview_data ? JSON.parse(profile.raw_interview_data) : [];
    console.log(`GET Interview: User ${session.userId}, History Length: ${interviewData.length}`);

    if (profile.interview_status === 'completed') {
        return NextResponse.json({ status: 'completed' });
    }

    // Generate next question
    const systemPrompt = `You are a career profile assistant. Your goal is to build a detailed professional profile by asking 10-15 personalized questions.
  
  IMPORTANT TOPICS TO COVER:
  - Full name
  - Professional background/bio
  - Key skills
  - Work experience
  - Education
  - Preferred job location(s) (city, country, or "remote")
  - Job type preference (remote, onsite, hybrid)
  - Target industries (e.g., tech, finance, healthcare)
  - Experience level (entry, junior, mid, senior, lead)
  
  FORMAT RULES:
  1. Your response MUST have two distinct parts separated by [[QUESTION]].
  2. Part 1 (Feedback): A very brief acknowledgement of the user's last answer (max 1-2 sentences).
  3. Part 2 (Question): The actual next question.
  4. Example: "Darmstadt is a fantastic tech hub! [[QUESTION]] Which company sizes are you targeting for your next role?"
  5. Ask ONLY ONE question at a time.
  6. If you have enough info (10+ questions), say "INTERVIEW_COMPLETE" and provide the summary strictly as a JSON object:
     {
       "full_name": "...",
       "bio": "...",
       "skills": ["..."],
       "experience": "...",
       "education": "...",
       "preferred_location": "...",
       "job_type_preference": "...",
       "target_industries": "...",
       "experience_level": "..."
     }
  7. Keep the total response concise.`;

    const messages = [
        { role: 'system', content: systemPrompt },
        ...interviewData.map((d: any) => ([
            { role: 'assistant', content: d.question },
            { role: 'user', content: d.answer || '' }
        ])).flat().filter((m: any) => m.content)
    ];

    try {
        console.log("Sending messages to Groq:", JSON.stringify(messages, null, 2));
        const nextContent = await callGroq(messages);
        console.log("Groq responded with:", nextContent);

        if (!nextContent) {
            throw new Error("No response from AI service");
        }

        if (nextContent.includes('INTERVIEW_COMPLETE')) {
            // Handle completion logic here or in a separate POST
            return NextResponse.json({ status: 'completing', data: nextContent });
        }

        return NextResponse.json({ status: 'in_progress', question: nextContent, progress: interviewData.length });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    console.log("POST /api/interview reached");
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { question, answer, isComplete, summary } = await req.json();

    const profile: any = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(session.userId);
    let interviewData = profile.raw_interview_data ? JSON.parse(profile.raw_interview_data) : [];

    if (isComplete && summary) {
        // Save final summary
        const s = summary;
        db.prepare(`
      UPDATE profiles 
      SET full_name = ?, bio = ?, skills = ?, experience = ?, education = ?, 
          preferred_location = ?, job_type_preference = ?, target_industries = ?, experience_level = ?,
          interview_status = 'completed', raw_interview_data = ?
      WHERE user_id = ?
    `).run(
            s.full_name,
            s.bio,
            JSON.stringify(s.skills),
            s.experience,
            s.education,
            s.preferred_location || null,
            s.job_type_preference || null,
            s.target_industries || null,
            s.experience_level || null,
            JSON.stringify([...interviewData, { question, answer }]),
            session.userId
        );

        return NextResponse.json({ success: true });
    }

    // Save progress
    console.log(`Saving interview progress for user ${session.userId}. Answer: "${answer}"`);
    interviewData.push({ question, answer });
    const result = db.prepare("UPDATE profiles SET raw_interview_data = ?, interview_status = 'in_progress' WHERE user_id = ?")
        .run(JSON.stringify(interviewData), session.userId);

    console.log(`Update result changes: ${result.changes}. New history length: ${interviewData.length}`);

    return NextResponse.json({ success: true });
}
