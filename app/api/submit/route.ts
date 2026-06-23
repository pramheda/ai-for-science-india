import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import type { Submission, SubmissionKind } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUBMISSIONS = path.join(process.cwd(), "data", "submissions.json");

const VALID_KINDS: SubmissionKind[] = ["correction", "new-org", "new-investor"];

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const kind = body?.kind as SubmissionKind;
  if (!VALID_KINDS.includes(kind)) {
    return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
  }

  const note = String(body?.note ?? "").slice(0, 4000);
  if (!note && !body?.payload?.name) {
    return NextResponse.json(
      { error: "Please describe the change or name the entity." },
      { status: 400 }
    );
  }
  if (kind === "correction" && !body?.targetId) {
    return NextResponse.json(
      { error: "Missing target for correction" },
      { status: 400 }
    );
  }

  const submission: Submission = {
    id: crypto.randomUUID(),
    kind,
    targetId: body?.targetId ?? null,
    payload: (body?.payload ?? {}) as Record<string, unknown>,
    note,
    email: body?.email ? String(body.email).slice(0, 200) : undefined,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  let list: Submission[] = [];
  try {
    list = JSON.parse(await fs.readFile(SUBMISSIONS, "utf8"));
  } catch {
    list = [];
  }
  list.push(submission);

  try {
    await fs.writeFile(SUBMISSIONS, JSON.stringify(list, null, 2) + "\n");
  } catch (e) {
    return NextResponse.json(
      { error: "Could not persist submission" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, id: submission.id });
}
