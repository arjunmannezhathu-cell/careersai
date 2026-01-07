import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import db from '@/lib/db';

export async function POST(req: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { jobId, bookmarked } = await req.json();

    if (!jobId) {
        return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    try {
        // Verify the job belongs to this user
        const job = db.prepare('SELECT * FROM jobs WHERE id = ? AND user_id = ?').get(jobId, session.userId) as { is_bookmarked: number } | undefined;
        if (!job) {
            return NextResponse.json({ error: 'Job not found' }, { status: 404 });
        }

        // Toggle or set bookmark status
        const newStatus = bookmarked !== undefined ? (bookmarked ? 1 : 0) : (job.is_bookmarked ? 0 : 1);
        db.prepare('UPDATE jobs SET is_bookmarked = ? WHERE id = ?').run(newStatus, jobId);

        return NextResponse.json({ success: true, is_bookmarked: newStatus === 1 });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
