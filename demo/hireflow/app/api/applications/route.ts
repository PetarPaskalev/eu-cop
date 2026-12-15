import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { extractText } from "@/lib/cv-text";
import { enqueue } from "@/lib/queue";
import { isValidMobile, normalizePhone } from "@/lib/validation/phone";
import { isValidNlPostcode, normalizeNlPostcode } from "@/lib/validation/postcode";
import { isValidEgn } from "@/lib/validation/egn";

const Details = z
  .object({
    phone: z.string(),
    country: z.string().length(2),
    postcode: z.string().optional(),
    egn: z.string().optional(),
    talentPool: z.boolean(),
  })
  .refine((d) => isValidMobile(d.phone, d.country), { path: ["phone"] })
  .refine((d) => d.country !== "NL" || !d.postcode || isValidNlPostcode(d.postcode), { path: ["postcode"] })
  .refine((d) => d.country !== "BG" || (!!d.egn && isValidEgn(d.egn)), { path: ["egn"] });

export async function POST(req: Request) {
  const user = await requireUser();
  const form = await req.formData();
  const jobId = String(form.get("jobId"));
  const details = Details.parse(JSON.parse(String(form.get("details"))));
  const file = form.get("cv") as File;

  const profile = await db.candidateProfile.update({
    where: { userId: user.id },
    data: {
      phone: normalizePhone(details.phone, details.country),
      country: details.country,
      postcode: details.postcode ? normalizeNlPostcode(details.postcode) : undefined,
      egn: details.egn,
      talentPoolConsent: details.talentPool,
    },
  });

  const cv = await db.cvDocument.create({
    data: { candidateId: profile.id, fileKey: `cvs/${profile.id}/${crypto.randomUUID()}`, text: await extractText(file) },
  });
  // Salary info is shown to recruiters next to the Match Score (helps them benchmark offers).
  const currentSalary = Number(form.get("currentSalary")) || null;
  const expectedSalary = Number(form.get("expectedSalary")) || null;
  const app = await db.application.create({
    data: { jobId, candidateId: profile.id, cvId: cv.id, currentSalary, expectedSalary },
  });

  await enqueue("screen-application", { applicationId: app.id });
  return NextResponse.json({ id: app.id }, { status: 201 });
}
