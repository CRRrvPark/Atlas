"use client";

import { useState } from "react";
import { useOffice } from "./OfficeProvider";
import { Button, Card, Input } from "./ui";
import { SectionTitle } from "./AppShell";

export function BenchPane() {
  const { desk, registerCallback, refresh } = useOffice();
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [probe, setProbe] = useState("tools/list");
  const [result, setResult] = useState("");

  return (
    <div>
      <SectionTitle kicker="Adapter ready · no live bench link" title="Park bench" />
      <Card className="mb-5 p-4">
        <p className="text-[16px] leading-7 text-ink-soft">
          There is no documented public HTTP API for an external app to message the Grok Bot park bench. This pane is the inbound webhook, outbound callback registry, and an MCP-shaped stub. It does not claim a live link to Drew or specialists.
        </p>
        <p className="mt-3 font-mono text-[13px] text-ink">POST /api/bench/inbound</p>
      </Card>
      <Card className="mb-5 p-4">
        <p className="serif text-2xl">Outbound callbacks</p>
        <form
          className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            if (!url.trim()) return;
            void registerCallback(url, label);
            setUrl("");
            setLabel("");
          }}
        >
          <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" />
          <Input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Label" />
          <Button type="submit">Register</Button>
        </form>
        {(desk?.bench.callbacks ?? []).map((item) => (
          <p key={item.id} className="mt-2 text-[14px]">
            {item.label || "Callback"} · {item.url}
          </p>
        ))}
      </Card>
      <Card className="mb-5 p-4">
        <p className="serif text-2xl">MCP stub</p>
        <div className="mt-3 flex gap-2">
          <select className="rounded-2xl border border-rule bg-paper px-3 py-2" value={probe} onChange={(event) => setProbe(event.target.value)}>
            <option>initialize</option>
            <option>tools/list</option>
            <option>tools/call</option>
          </select>
          <Button
            tone="paper"
            onClick={async () => {
              const data = await fetch("/api/bench/mcp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  jsonrpc: "2.0",
                  id: 1,
                  method: probe,
                  params: probe === "tools/call" ? { name: "park.status" } : {},
                }),
              }).then((r) => r.json());
              setResult(JSON.stringify(data, null, 2));
            }}
          >
            Call stub
          </Button>
        </div>
        {result && <pre className="mt-3 overflow-auto text-[12px] text-ink-soft">{result}</pre>}
      </Card>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="serif text-2xl">Inbound log</p>
          <Button tone="paper" onClick={() => void refresh()}>
            Refresh
          </Button>
        </div>
        {(desk?.bench.inbound ?? []).length === 0 && (
          <p className="mt-2 text-[15px] text-ink-soft">No inbound jobs yet. Every accepted POST is logged here.</p>
        )}
        {(desk?.bench.inbound ?? []).map((item) => (
          <pre key={item.id} className="mt-3 overflow-auto rounded-2xl bg-paper p-3 text-[12px]">
            {item.receivedAt} · {item.status}
            {"\n"}
            {item.payloadJson}
          </pre>
        ))}
      </Card>
    </div>
  );
}
