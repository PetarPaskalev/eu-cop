"use client";

import { useState } from "react";
import { JobAdEditor } from "@/components/employer/JobAdEditor";

export default function NewJobPage() {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [minYears, setMinYears] = useState(2);

  async function save(description: string) {
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        location,
        description,
        requirements: { skills: skills.split(",").map((s) => s.trim()).filter(Boolean), minYears, languages: [] },
      }),
    });
    if (res.ok) window.location.href = `/employer/jobs/${(await res.json()).id}/settings`;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New job</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <input className="input" placeholder="Job title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
        <input className="input" placeholder="Required skills (comma separated)" value={skills} onChange={(e) => setSkills(e.target.value)} />
        <input className="input" type="number" min={0} value={minYears} onChange={(e) => setMinYears(Number(e.target.value))} />
      </div>
      <JobAdEditor initial="" onSave={save} />
    </div>
  );
}
