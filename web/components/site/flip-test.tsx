"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

const countries = [
  { code: "BE", name: "Belgium", age: 13, source: "Wet van 30 juli 2018, art. 7" },
  { code: "BG", name: "Bulgaria", age: 14, source: "ЗЗЛД, чл. 25в" },
  { code: "FR", name: "France", age: 15, source: "Loi n° 78-17, article 45" },
  { code: "DE", name: "Germany", age: 16, source: "GDPR Art. 8(1), no lower national age" },
  { code: "NL", name: "Netherlands", age: 16, source: "GDPR Art. 8(1), no lower national age" },
];

const gates = [16, 15, 14, 13];

export function FlipTest() {
  const [gate, setGate] = useState(16);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
      <div>
        <div className="overflow-hidden rounded-xl border border-rule bg-surface">
          <div className="border-b border-rule px-4 py-2.5 font-mono text-[0.8rem] text-quiet">
            config/signup.ts
          </div>
          <pre className="px-4 py-3 font-mono text-[0.85rem] leading-[1.8] text-ink">
            <span className="text-quiet">{"// youngest user who can sign up alone"}</span>
            {"\n"}
            <span className="text-eu">export const</span> MIN_SIGNUP_AGE ={" "}
            <span className="rounded bg-gold/20 px-1 font-semibold">{gate}</span>;
          </pre>
        </div>

        <fieldset className="mt-5">
          <legend className="text-[0.9rem] text-quiet">Change the line</legend>
          <div className="mt-2 inline-flex rounded-lg border border-rule bg-surface p-1">
            {gates.map((g) => (
              <label
                key={g}
                className={cn(
                  "relative cursor-pointer rounded-md px-4 py-1.5 text-[0.95rem] tabular-nums transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-eu",
                  gate === g ? "bg-eu text-white" : "text-ink hover:bg-paper"
                )}
              >
                <input
                  type="radio"
                  name="gate"
                  value={g}
                  checked={gate === g}
                  onChange={() => setGate(g)}
                  className="sr-only"
                />
                {g}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <table className="w-full border-collapse text-left text-[0.95rem]">
        <caption className="sr-only">
          Whether a sign-up age of {gate} meets each country&rsquo;s age for consenting alone
        </caption>
        <thead>
          <tr className="border-b border-rule text-[0.85rem] text-quiet">
            <th scope="col" className="py-2 pr-4 font-normal">Country</th>
            <th scope="col" className="py-2 pr-4 font-normal">Age to consent alone</th>
            <th scope="col" className="py-2 font-normal">At {gate}</th>
          </tr>
        </thead>
        <tbody aria-live="polite">
          {countries.map((c) => {
            const ok = gate >= c.age;
            return (
              <tr key={c.code} className="border-b border-rule/70 align-top">
                <th scope="row" className="py-3 pr-4 font-medium text-ink">
                  {c.name}
                  <span className="block text-[0.8rem] font-normal text-quiet">{c.source}</span>
                </th>
                <td className="py-3 pr-4 tabular-nums text-ink">{c.age}</td>
                <td className="py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-2 font-medium transition-colors",
                      ok ? "text-eu" : "text-violation"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn("size-2 rounded-full", ok ? "bg-eu" : "bg-violation")}
                    />
                    {ok ? "Fine" : "Needs a parent's consent"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
