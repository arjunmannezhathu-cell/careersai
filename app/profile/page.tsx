'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const router = useRouter();

    const fetchProfile = async () => {
        const res = await fetch('/api/profile');
        const data = await res.json();
        if (data.error) {
            router.push('/login');
            return;
        }
        setProfile(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleChange = (field: string, value: string) => {
        setProfile({ ...profile, [field]: value });
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage('');
        try {
            const res = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profile),
            });
            const data = await res.json();
            if (data.success) {
                setMessage('Profile saved successfully!');
            } else {
                setMessage(`Error: ${data.error}`);
            }
        } catch (e) {
            setMessage('Failed to save profile.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="premium-container">Loading profile...</div>;

    const fields = [
        { key: 'full_name', label: 'Full Name', type: 'text' },
        { key: 'bio', label: 'Bio', type: 'textarea' },
        { key: 'skills', label: 'Skills', type: 'text', hint: 'Comma-separated or JSON array' },
        { key: 'experience', label: 'Experience', type: 'textarea' },
        { key: 'education', label: 'Education', type: 'textarea' },
        { key: 'preferred_location', label: 'Preferred Location', type: 'text' },
        { key: 'job_type_preference', label: 'Job Type', type: 'text', hint: 'remote, onsite, hybrid' },
        { key: 'target_industries', label: 'Target Industries', type: 'text' },
        { key: 'experience_level', label: 'Experience Level', type: 'text', hint: 'entry, junior, mid, senior, lead' },
    ];

    return (
        <div className="premium-container">
            <header style={{ marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Your Profile</h1>
                <p style={{ color: 'var(--accent)' }}>View and edit your profile details below. Changes will affect future job searches.</p>
            </header>

            <div className="glass-card" style={{ maxWidth: '700px' }}>
                {fields.map((field) => (
                    <div key={field.key} className="input-group">
                        <label>{field.label}</label>
                        {field.type === 'textarea' ? (
                            <textarea
                                value={profile[field.key] || ''}
                                onChange={(e) => handleChange(field.key, e.target.value)}
                                style={{ minHeight: '100px', resize: 'vertical' }}
                            />
                        ) : (
                            <input
                                type="text"
                                value={profile[field.key] || ''}
                                onChange={(e) => handleChange(field.key, e.target.value)}
                            />
                        )}
                        {field.hint && <small style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>{field.hint}</small>}
                    </div>
                ))}

                <button
                    className="btn-primary"
                    onClick={handleSave}
                    disabled={saving}
                    style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                >
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>

                {message && (
                    <p style={{
                        marginTop: '1rem',
                        textAlign: 'center',
                        color: message.includes('Error') ? '#ef4444' : '#22c55e'
                    }}>
                        {message}
                    </p>
                )}
            </div>
        </div>
    );
}
