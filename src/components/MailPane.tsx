"use client";

import { useState } from "react";
import { addDays, toLocalISO, nowDate } from "@/lib/dates";
import { useOffice } from "./OfficeProvider";
import { Button, Card, Empty, Field, Input, Textarea } from "./ui";
import { SectionTitle } from "./AppShell";

export function MailPane() {
  const { desk, fileMail } = useOffice();
  const [accountId, setAccountId] = useState("park-gmail");
  const [fromHint, setFromHint] = useState("");
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const accounts = desk?.mail.accounts ?? [];
  const drafts = desk?.mail.drafts ?? [];

  return (
    <div>
      <SectionTitle kicker="Two park work accounts only" title="Park mail" />
      <Card className="mb-5 p-4">
        <p className="text-[15px] leading-6 text-ink-soft">
          Unified inbox for rv-park Gmail and Park Zoho Mail. Inboxes are empty until OAuth exists. Personal Gmail is refused.
          Never auto-send — drafts only.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["all", ...accounts.map((item) => item.id)].map((id) => (
            <span key={id} className="rounded-full bg-paper-deep px-3 py-1 text-[13px] text-ink-soft">
              {id === "all" ? "All" : accounts.find((item) => item.id === id)?.label}
            </span>
          ))}
        </div>
      </Card>
      <Empty
        title="No imported mail."
        detail="This is not a live mailbox. File a follow-up from something you already saw so it becomes a task before it dies."
      />
      <Card className="mt-4 space-y-3 p-4">
        <p className="serif text-2xl">File a follow-up</p>
        <Field label="Account">
          <select
            className="w-full rounded-2xl border border-rule bg-paper px-3 py-2.5"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.label} — {account.workHint}
              </option>
            ))}
          </select>
        </Field>
        <Input value={fromHint} onChange={(event) => setFromHint(event.target.value)} placeholder="From (not personal Gmail)" />
        <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" />
        <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What this is about" rows={3} />
        <Textarea value={draftBody} onChange={(event) => setDraftBody(event.target.value)} placeholder="Draft reply — will not send" rows={4} />
        <Button
          onClick={() =>
            void fileMail({
              accountId,
              fromHint,
              subject,
              notes,
              draftBody,
              draftSubject: subject ? `Re: ${subject}` : "",
              remindAt: toLocalISO(addDays(nowDate(), 2)),
            })
          }
        >
          Create task + draft + 2-day reminder
        </Button>
      </Card>
      {drafts.length > 0 && (
        <div className="mt-8">
          <h3 className="serif text-[24px]">Drafts</h3>
          {drafts.map((draft) => (
            <Card key={draft.id} className="mt-2 p-4">
              <p className="text-[15px]">{draft.subject || "Untitled draft"}</p>
              <p className="text-[13px] text-ink-soft">
                {draft.accountId} · {draft.toAddr || "no recipient"} · not sent
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
