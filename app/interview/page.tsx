'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

export default function InterviewPage() {
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [transcribing, setTranscribing] = useState(false);
    const [progress, setProgress] = useState(0);
    const router = useRouter();
    const { isRecording, startRecording, stopRecording, audioBlob, clearAudio } = useAudioRecorder();

    const fetchQuestion = async () => {
        setLoading(true);
        const res = await fetch(`/api/interview?t=${Date.now()}`);
        const data = await res.json();

        if (data.status === 'completed') {
            router.push('/dashboard');
            return;
        }

        if (data.status === 'completing') {
            // Robust JSON extraction: Find the first '{' and the last '}'
            const content = data.data;
            const jsonMatch = content.match(/\{[\s\S]*\}/);

            if (jsonMatch) {
                try {
                    const summary = JSON.parse(jsonMatch[0]);
                    await finishInterview(summary);
                    return;
                } catch (e) {
                    console.error("Failed to parse extracted JSON", e);
                }
            } else {
                console.error("No JSON found in completion response", content);
            }

            // Fallback: If parsing fails, just go to dashboard and let it be pending or retry
            router.push('/dashboard');
            return;
        }

        setQuestion(data.question);
        setProgress(data.progress || 0);
        setLoading(false);
    };

    const finishInterview = async (summary: any) => {
        await fetch('/api/interview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isComplete: true, summary }),
        });
        router.push('/dashboard');
    };

    const handleTranscription = async (blob: Blob) => {
        setTranscribing(true);
        const formData = new FormData();
        formData.append('file', blob, 'audio.m4a');

        try {
            const res = await fetch('/api/transcribe', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (data.text) {
                setAnswer((prev) => (prev ? prev + ' ' + data.text : data.text));
            }
        } catch (err) {
            console.error('Transcription failed:', err);
        } finally {
            setTranscribing(false);
            clearAudio();
        }
    };

    useEffect(() => {
        if (audioBlob) {
            handleTranscription(audioBlob);
        }
    }, [audioBlob]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log("handleSubmit triggered", { question, answer });
        if (!answer.trim()) return;

        setSending(true);
        try {
            console.log("Calling POST /api/interview");
            const res = await fetch('/api/interview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, answer }),
            });

            if (res.ok) {
                setAnswer('');
                await fetchQuestion();
            } else {
                const data = await res.json();
                alert(`Error: ${data.error || 'Failed to save answer'}`);
            }
        } catch (err) {
            alert('Something went wrong. Please check your connection.');
        } finally {
            setSending(false);
        }
    };

    useEffect(() => {
        fetchQuestion();
    }, []);

    if (loading && !question) return <div className="premium-container">Loading interview...</div>;

    return (
        <div className="premium-container">
            <div style={{ maxWidth: '600px', margin: '4rem auto' }}>
                <div style={{ marginBottom: '1rem', color: 'var(--accent)', fontSize: '0.9rem' }}>
                    Question {progress + 1}
                    <div style={{ width: '100%', height: '4px', background: 'var(--glass)', borderRadius: '2px', marginTop: '0.5rem' }}>
                        <div style={{ width: `${Math.min(((progress + 1) / 15) * 100, 100)}%`, height: '100%', background: 'var(--primary)', borderRadius: '2px', transition: 'width 0.5s ease' }}></div>
                    </div>
                </div>

                <div className="glass-card animate-fade-in">
                    {(() => {
                        const hasDelimiter = question.includes('[[QUESTION]]');
                        if (!hasDelimiter) {
                            return (
                                <h2 style={{ fontSize: '1.6rem', marginBottom: '2.5rem', lineHeight: '1.4', color: 'var(--primary)' }}>
                                    {question}
                                </h2>
                            );
                        }

                        const [feedback, ...actualQuestionParts] = question.split('[[QUESTION]]');
                        const actualQuestion = actualQuestionParts.join('[[QUESTION]]');

                        return (
                            <>
                                {feedback?.trim() && (
                                    <p style={{ color: '#ccc', marginBottom: '1.5rem', fontSize: '1.1rem', lineHeight: '1.6' }}>
                                        {feedback.trim()}
                                    </p>
                                )}
                                <h2 style={{ fontSize: '1.6rem', marginBottom: '2.5rem', lineHeight: '1.4', color: 'var(--primary)' }}>
                                    {actualQuestion?.trim()}
                                </h2>
                            </>
                        );
                    })()}

                    <form onSubmit={handleSubmit}>
                        <div className="input-group">
                            <div className="textarea-container">
                                <textarea
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    placeholder={transcribing ? "Transcribing..." : "Type or speak your answer..."}
                                    style={{ minHeight: '120px', resize: 'vertical', flex: 1 }}
                                    disabled={sending || transcribing}
                                />
                                <button
                                    type="button"
                                    className={`mic-btn ${isRecording ? 'recording' : ''}`}
                                    onClick={isRecording ? stopRecording : startRecording}
                                    disabled={sending || transcribing}
                                    title={isRecording ? "Stop Recording" : "Start Voice Input"}
                                >
                                    {isRecording ? "Stop" : transcribing ? "..." : "🎤"}
                                </button>
                            </div>
                        </div>
                        <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={sending || transcribing || isRecording || !answer.trim()}>
                            {sending ? 'Processing...' : 'Next Question'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
