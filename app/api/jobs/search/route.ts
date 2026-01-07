import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import db from '@/lib/db';
import { callPerplexity } from '@/lib/ai-service';

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile: any = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(session.userId);

    if (profile.interview_status !== 'completed') {
        return NextResponse.json({ error: 'Interview not completed' }, { status: 400 });
    }

    // Check if we already have jobs cached (optional, for now always search)
    const query = `Find 10-15 active job openings from DIRECT COMPANY CAREER PAGES for this candidate:

**Candidate Profile:**
- Name: ${profile.full_name || 'Not specified'}
- Bio: ${profile.bio || 'Not specified'}
- Skills: ${profile.skills || 'Not specified'}
- Experience: ${profile.experience || 'Not specified'}
- Education: ${profile.education || 'Not specified'}
- Preferred Location: ${profile.preferred_location || 'Any'}
- Job Type Preference: ${profile.job_type_preference || 'Any (remote/onsite/hybrid)'}
- Target Industries: ${profile.target_industries || 'Any'}
- Experience Level: ${profile.experience_level || 'Mid-Level'}

**Search Criteria:**
1. ONLY return jobs from official company career pages (e.g., careers.google.com, jobs.microsoft.com, amazon.jobs).
2. DO NOT return any results from Indeed, LinkedIn, Glassdoor, Monster, ZipRecruiter, or any other job portal.
3. Prioritize roles that match the candidate's skills, experience level, and location preference.
4. Return exactly 10-15 results.

**Output Format:**
Return a raw JSON array of objects with these exact keys: title, company, location, url, description, source.
The JSON must be strictly formatted with no additional text before or after.`;

    try {
        console.log("Searching jobs for profile with query...");
        const results = await callPerplexity(query);
        console.log("Perplexity raw response:", results);

        // Find the JSON array in the response
        const jsonMatch = results.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            console.error("No JSON array found in Perplexity response");
            throw new Error("Could not parse job search results. The AI response did not contain a valid JSON array.");
        }

        const jobs = JSON.parse(jsonMatch[0]);

        // Save to DB
        db.prepare('DELETE FROM jobs WHERE user_id = ?').run(session.userId);
        const insert = db.prepare('INSERT INTO jobs (user_id, title, company, location, url, description, source) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const job of jobs) {
            insert.run(session.userId, job.title, job.company, job.location, job.url, job.description, job.source);
        }

        const savedJobs = db.prepare('SELECT * FROM jobs WHERE user_id = ? ORDER BY created_at DESC').all(session.userId);
        return NextResponse.json(savedJobs);
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
