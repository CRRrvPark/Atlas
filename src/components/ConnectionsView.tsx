"use client";

import { useOffice } from "./OfficeProvider";
import { Button, Card } from "./ui";
import { SectionTitle } from "./AppShell";

const TONE = {
  live: "text-sage",
  ready: "text-sage",
  blocked: "text-clay",
  later: "text-waiting",
};

export function ConnectionsView() {
  const { desk, backup } = useOffice();
  return (
    <div>
      <SectionTitle kicker="Honest status" title="Connections" />
      <p className="mb-6 max-w-xl text-[16px] leading-7 text-ink-soft">
        Park work accounts only. Personal Gmail is never mixed in. Nothing here pretends to be live unless it is.
      </p>
      <div className="space-y-3">
        {(desk?.connections ?? []).map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[18px]">{item.label}</p>
              <p className={`text-[12px] uppercase tracking-[0.16em] ${TONE[item.state]}`}>{item.state}</p>
            </div>
            <p className="mt-2 text-[15px] leading-6 text-ink-soft">{item.detail}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-6 p-4">
        <p className="serif text-2xl">Safety</p>
        <p className="mt-2 text-[15px] leading-6 text-ink-soft">
          Local SQLite on this machine. Backup writes a dated copy under data/backups. Deletes confirm, then undo. Activity is logged for the single operator.
        </p>
        <Button className="mt-3" onClick={() => void backup()}>
          Backup database now
        </Button>
      </Card>
      <Card className="mt-3 p-4">
        <p className="serif text-2xl">Recent activity</p>
        {(desk?.activity ?? []).slice(0, 12).map((item) => (
          <p key={item.id} className="mt-2 text-[14px] text-ink-soft">
            {item.summary}
          </p>
        ))}
      </Card>
    </div>
  );
}
