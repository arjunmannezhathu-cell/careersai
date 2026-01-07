import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function LandingPage() {
  const session = await getSession();
  if (session) {
    redirect('/dashboard');
  }

  return (
    <div style={{ padding: '4rem 2rem', textAlign: 'center', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
      <div className="animate-fade-in" style={{ maxWidth: '800px' }}>
        <h1 style={{ fontSize: '5rem', lineHeight: 1.1, marginBottom: '2rem' }}>
          Your <span style={{ color: 'var(--primary)' }}>AI-Powered</span> <br /> Career Companion.
        </h1>
        <p style={{ fontSize: '1.5rem', color: 'var(--accent)', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem' }}>
          Stop cold applying. Get interviewed by AI, build a premium profile, and find matched jobs with customized cover letters in minutes.
        </p>
        <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center' }}>
          <Link href="/signup" className="btn-primary" style={{ fontSize: '1.2rem', padding: '1rem 2.5rem' }}>
            Get Started Free
          </Link>
          <Link href="/login" className="btn-primary" style={{ fontSize: '1.2rem', padding: '1rem 2.5rem', background: 'var(--glass)', border: '1px solid var(--glass-border)' }}>
            Sign In
          </Link>
        </div>
      </div>

      <div className="glass-card animate-fade-in" style={{ marginTop: '5rem', width: '100%', maxWidth: '1000px', borderStyle: 'dashed' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>01. Interview</h3>
            <p>Our AI learns about your unique skills and aspirations through a personalized 10-minute chat.</p>
          </div>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>02. Search</h3>
            <p>We use grounded search to find real, active job openings that actually match your profile.</p>
          </div>
          <div>
            <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>03. Apply</h3>
            <p>Generate high-converting, customized cover letters for every application with one click.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
