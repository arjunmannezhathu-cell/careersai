'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
    const [profile, setProfile] = useState<any>(null);
    const [jobs, setJobs] = useState<any[]>([]);
    const [loadingJobs, setLoadingJobs] = useState(false);
    const [expandedJob, setExpandedJob] = useState<number | null>(null);
    const [coverLetter, setCoverLetter] = useState('');
    const [generatingCL, setGeneratingCL] = useState(false);
    const [activeTab, setActiveTab] = useState<'all' | 'saved'>('all');
    const router = useRouter();

    const fetchData = async () => {
        const res = await fetch('/api/profile');
        const data = await res.json();
        if (data.error) {
            router.push('/login');
            return;
        }
        if (data.interview_status !== 'completed') {
            router.push('/interview');
            return;
        }
        setProfile(data);

        // Also load existing jobs if any
        try {
            const jobsRes = await fetch('/api/jobs');
            const jobsData = await jobsRes.json();
            if (Array.isArray(jobsData)) {
                setJobs(jobsData);
            }
        } catch (e) {
            console.error("Failed to load existing jobs", e);
        }
    };

    const searchJobs = async () => {
        setLoadingJobs(true);
        try {
            const res = await fetch('/api/jobs/search');
            const data = await res.json();
            if (Array.isArray(data)) {
                setJobs(data);
            } else {
                console.error("Jobs search error:", data.error);
                setJobs([]);
                alert(`Search failed: ${data.error || 'Unknown error'}`);
            }
        } catch (e) {
            console.error(e);
            setJobs([]);
        } finally {
            setLoadingJobs(false);
        }
    };

    const toggleBookmark = async (jobId: number) => {
        try {
            const res = await fetch('/api/jobs/bookmark', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jobId }),
            });
            const data = await res.json();
            if (data.success) {
                setJobs(jobs.map(job =>
                    job.id === jobId ? { ...job, is_bookmarked: data.is_bookmarked ? 1 : 0 } : job
                ));
            }
        } catch (e) {
            console.error('Failed to toggle bookmark', e);
        }
    };

    const generateCL = async (job: any) => {
        setGeneratingCL(true);
        setCoverLetter('');
        try {
            const res = await fetch('/api/jobs/cover-letter', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    jobId: job.id,
                    jobTitle: job.title,
                    company: job.company,
                    description: job.description
                }),
            });
            const data = await res.json();
            setCoverLetter(data.coverLetter);
        } catch (e) {
            console.error(e);
        } finally {
            setGeneratingCL(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredJobs = activeTab === 'saved'
        ? jobs.filter(job => job.is_bookmarked)
        : jobs;

    if (!profile) return <div className="premium-container">Verifying session...</div>;

    return (
        <div className="premium-container">
            <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <h1 style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>Hello, {profile.full_name?.split(' ')[0]}</h1>
                    <p style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>Here are your top job matches based on your profile.</p>
                </div>
                <button onClick={searchJobs} className="btn-primary" disabled={loadingJobs}>
                    {loadingJobs ? 'Searching...' : 'Refresh Matches'}
                </button>
            </header>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                <button
                    onClick={() => setActiveTab('all')}
                    style={{
                        padding: '0.6rem 1.2rem',
                        borderRadius: '8px',
                        border: activeTab === 'all' ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                        background: activeTab === 'all' ? 'var(--primary)' : 'var(--glass)',
                        color: activeTab === 'all' ? 'white' : 'var(--foreground)',
                        cursor: 'pointer',
                        fontWeight: 600,
                        transition: 'var(--transition)',
                    }}
                >
                    All Jobs ({jobs.length})
                </button>
                <button
                    onClick={() => setActiveTab('saved')}
                    style={{
                        padding: '0.6rem 1.2rem',
                        borderRadius: '8px',
                        border: activeTab === 'saved' ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                        background: activeTab === 'saved' ? 'var(--primary)' : 'var(--glass)',
                        color: activeTab === 'saved' ? 'white' : 'var(--foreground)',
                        cursor: 'pointer',
                        fontWeight: 600,
                        transition: 'var(--transition)',
                    }}
                >
                    Saved ({jobs.filter(j => j.is_bookmarked).length})
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2rem' }}>
                {filteredJobs.length === 0 && !loadingJobs && (
                    <div className="glass-card" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem' }}>
                        <p style={{ fontSize: '1.2rem', color: 'var(--accent)' }}>
                            {activeTab === 'saved' ? 'No saved jobs yet. Bookmark jobs to see them here.' : 'No jobs found yet. Click "Refresh Matches" to start.'}
                        </p>
                    </div>
                )}

                {filteredJobs.map((job, idx) => (
                    <div key={job.id || idx} className="glass-card animate-fade-in" style={{ animationDelay: `${idx * 0.1}s`, position: 'relative' }}>
                        {/* Bookmark Button */}
                        <button
                            onClick={() => toggleBookmark(job.id)}
                            style={{
                                position: 'absolute',
                                top: '1rem',
                                right: '1rem',
                                background: 'none',
                                border: 'none',
                                fontSize: '1.5rem',
                                cursor: 'pointer',
                                color: job.is_bookmarked ? '#fbbf24' : 'var(--accent)',
                                transition: 'transform 0.2s',
                            }}
                            title={job.is_bookmarked ? 'Remove from saved' : 'Save job'}
                        >
                            {job.is_bookmarked ? '★' : '☆'}
                        </button>

                        <div style={{ marginBottom: '1.5rem', paddingRight: '2rem' }}>
                            <h3 style={{ fontSize: '1.4rem', marginBottom: '0.2rem' }}>{job.title}</h3>
                            <p style={{ color: 'var(--primary)', fontWeight: 600 }}>{job.company}</p>
                            <p style={{ color: 'var(--accent)', fontSize: '0.9rem' }}>{job.location}</p>
                        </div>

                        <p style={{ fontSize: '0.95rem', color: 'var(--accent)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '1.5rem' }}>
                            {job.description}
                        </p>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button
                                className="btn-primary"
                                style={{ flex: 1, background: 'var(--glass)', border: '1px solid var(--glass-border)', color: 'var(--foreground)' }}
                                onClick={() => setExpandedJob(idx)}
                            >
                                Details
                            </button>
                            <a href={job.url} target="_blank" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                                Apply
                            </a>
                        </div>
                    </div>
                ))}
            </div>

            {/* Expanded Job Modal */}
            {expandedJob !== null && filteredJobs[expandedJob] && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
                        <button
                            onClick={() => { setExpandedJob(null); setCoverLetter(''); }}
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--foreground)', fontSize: '1.5rem', cursor: 'pointer' }}
                        >
                            ✕
                        </button>
                        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{filteredJobs[expandedJob].title}</h2>
                        <p style={{ color: 'var(--primary)', fontSize: '1.2rem', marginBottom: '1.5rem' }}>{filteredJobs[expandedJob].company} • {filteredJobs[expandedJob].location}</p>

                        <section style={{ marginBottom: '2rem' }}>
                            <h4 style={{ marginBottom: '0.5rem', color: 'var(--accent)' }}>Description</h4>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{filteredJobs[expandedJob].description}</p>
                        </section>

                        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '2rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h4 style={{ color: 'var(--accent)' }}>AI Cover Letter</h4>
                                <button
                                    className="btn-primary"
                                    onClick={() => generateCL(filteredJobs[expandedJob])}
                                    disabled={generatingCL}
                                >
                                    {generatingCL ? 'Generating...' : coverLetter ? 'Regenerate' : 'Generate Premium Cover Letter'}
                                </button>
                            </div>

                            {coverLetter && (
                                <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--glass-border)', position: 'relative' }}>
                                    <button
                                        onClick={() => navigator.clipboard.writeText(coverLetter)}
                                        style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'var(--primary)', border: 'none', color: 'white', borderRadius: '4px', padding: '0.4rem 0.8rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}
                                    >
                                        Copy
                                    </button>
                                    <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.95rem' }}>{coverLetter}</pre>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
