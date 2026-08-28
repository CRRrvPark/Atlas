"use client";

import { useEffect, useRef, useState } from "react";
import { VOICE_MODEL } from "@/lib/park";
import { useOffice } from "./OfficeProvider";
import { Button, Card, Textarea } from "./ui";
import { SectionTitle } from "./AppShell";

type Line = { role: "you" | "atlas"; text: string };

export function VoiceDesk() {
  const { desk, say } = useOffice();
  const [text, setText] = useState("");
  const [lines, setLines] = useState<Line[]>([
    {
      role: "atlas",
      text: desk?.voice.ready
        ? `Live Grok voice can connect with ${VOICE_MODEL}. Text uses the same desk tools.`
        : desk?.voice.blockedReason || "Voice is blocked on a key. Text still works.",
    },
  ]);
  const [live, setLive] = useState<"off" | "connecting" | "on" | "blocked">("off");
  const [heard, setHeard] = useState("");
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      socketRef.current?.close();
    };
  }, []);

  async function sendText(value = text) {
    if (!value.trim()) return;
    setLines((cur) => [...cur, { role: "you", text: value }]);
    setText("");
    const result = await say(value);
    setLines((cur) => [...cur, { role: "atlas", text: result.spoken }]);
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(result.spoken);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  }

  async function startLive() {
    setLive("connecting");
    const response = await fetch("/api/voice/token", { method: "POST" });
    const minted = await response.json();
    if (!minted.ok || !minted.token) {
      setLive("blocked");
      setLines((cur) => [
        ...cur,
        { role: "atlas", text: minted.blockedReason || "Live voice is blocked until XAI_API_KEY is set." },
      ]);
      return;
    }
    const ws = new WebSocket(minted.realtimeUrl, [`xai-client-secret.${minted.token}`]);
    socketRef.current = ws;
    ws.onopen = () => {
      setLive("on");
      ws.send(JSON.stringify(minted.session));
    };
    ws.onmessage = async (event) => {
      if (typeof event.data !== "string") return;
      const payload = JSON.parse(event.data) as { type?: string; transcript?: string; name?: string; arguments?: string };
      if (payload.type === "response.output_text.delta" && payload.transcript) {
        setHeard((cur) => cur + payload.transcript);
      }
      if (payload.type === "response.function_call_arguments.done" && payload.name) {
        const args = payload.arguments ? JSON.parse(payload.arguments) : {};
        const result = await fetch("/api/voice/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tool: payload.name, arguments: args }),
        }).then((r) => r.json());
        setLines((cur) => [...cur, { role: "atlas", text: result.spoken }]);
        ws.send(
          JSON.stringify({
            type: "conversation.item.create",
            item: {
              type: "function_call_output",
              output: JSON.stringify(result),
            },
          }),
        );
        ws.send(JSON.stringify({ type: "response.create" }));
      }
    };
    ws.onclose = () => setLive("off");
    ws.onerror = () => {
      setLive("blocked");
      setLines((cur) => [...cur, { role: "atlas", text: "The live socket failed. Text still works against local tasks." }]);
    };
  }

  return (
    <div>
      <SectionTitle kicker="Phone-first while walking sites" title="Voice + text" />
      <Card className="mb-4 p-4">
        <p className="text-[15px] leading-6 text-ink-soft">
          Same tools as the desk: create, complete, reschedule, read Today, start a checklist, draft park mail, set a reminder.
          Live speech uses {VOICE_MODEL} over wss://api.x.ai/v1/realtime and ephemeral tokens. Without a key, this will not fake a conversation.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => void startLive()} disabled={live === "on" || live === "connecting"}>
            {live === "on" ? "Live socket on" : "Connect live voice"}
          </Button>
          <Button tone="paper" onClick={() => void sendText("today")}>
            Read Today
          </Button>
        </div>
        {heard && <p className="mt-3 text-[14px] text-ink-soft">Heard: {heard}</p>}
      </Card>
      <div className="space-y-3">
        {lines.map((line, index) => (
          <div key={index} className={line.role === "you" ? "text-right" : ""}>
            <p className="text-[12px] uppercase tracking-[0.16em] text-ink-faint">{line.role === "you" ? "You" : "Atlas"}</p>
            <p className="serif text-[22px] leading-8">{line.text}</p>
          </div>
        ))}
      </div>
      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          void sendText();
        }}
      >
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          placeholder="Complete morning walk. Or: site 18 not ready tomorrow."
        />
        <div className="mt-3 flex justify-end">
          <Button type="submit">Send to desk</Button>
        </div>
      </form>
    </div>
  );
}
