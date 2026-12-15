"use client";

import { use, useRef, useState } from "react";

const QUESTIONS = [
  "Tell us about yourself and why this role interests you.",
  "Describe a problem you solved recently. What was your approach?",
  "Where would you like to be in two years?",
];

export default function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const video = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [q, setQ] = useState(0);
  const [recording, setRecording] = useState(false);

  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (video.current) video.current.srcObject = stream;
    recorder.current = new MediaRecorder(stream, { mimeType: "video/webm" });
    recorder.current.ondataavailable = (e) => chunks.current.push(e.data);
    recorder.current.start();
    setRecording(true);
  }

  async function stop() {
    recorder.current?.stop();
    setRecording(false);
    await new Promise((r) => setTimeout(r, 300));
    const blob = new Blob(chunks.current, { type: "video/webm" });
    chunks.current = [];
    const { uploadUrl } = await (await fetch(`/api/interviews/${id}?question=${q}`, { method: "PUT" })).json();
    await fetch(uploadUrl, { method: "PUT", body: blob });
    if (q < QUESTIONS.length - 1) setQ(q + 1);
    else await fetch(`/api/interviews/${id}`, { method: "POST" }); // submit → insights
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <p className="text-sm text-slate-500">Question {q + 1} of {QUESTIONS.length}</p>
      <h1 className="text-2xl font-semibold">{QUESTIONS[q]}</h1>
      <video ref={video} autoPlay muted playsInline className="aspect-video w-full rounded-xl bg-black" />
      {recording ? <button className="btn-primary" onClick={stop}>Stop &amp; upload</button> : <button className="btn-primary" onClick={start}>Start recording</button>}
    </div>
  );
}
