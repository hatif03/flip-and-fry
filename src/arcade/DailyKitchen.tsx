import { useEffect, useState } from 'react';
import { Eye, Ghost, Medal, Trophy } from 'lucide-react';
import { arcadeHttp } from '@/client/arcade-sync';
import { SHIFTS } from '@/game/config';
import { engine } from '@/game/engine';
import { GhostRace, dailyLevel, validLog, type KitchenLog } from '@/game/kitchen-replay';

type Board = { level: number; top: { name: string; score: number }[]; mine: number | null; rank: number | null; streak: number; score?: number; party?: number };

/** The Test Kitchen menu's way into today's Daily Kitchen (V2): the date's shift, plain, recorded for the server to replay. */
export function DailyKitchenButton({ date }: { date: string }) {
  const level = dailyLevel(date);
  return <button type="button" onClick={() => engine.startDaily(level)} className="pointer-events-auto fixed left-4 top-[120px] z-30 flex min-h-11 max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl bg-teal px-3 text-left text-sm font-extrabold text-paper shadow-md md:left-8">
    <Trophy size={18} aria-hidden className="shrink-0" />Daily Kitchen · {SHIFTS[level].name}
  </button>;
}

/** After a Daily Kitchen run: the server replays the log and answers with the score it counted, the board and the streak. */
export function DailyVerdict() {
  const [state, setState] = useState<{ kind: 'sending' | 'done' | 'error' | 'local'; board?: Board; error?: string }>({ kind: 'sending' });
  useEffect(() => {
    const log = engine.lastLog;
    if (!arcadeHttp || !log) { setState({ kind: 'local' }); return; }
    void arcadeHttp('POST', '/api/kitchen/daily', { log }).then(r => r.status === 200 ? setState({ kind: 'done', board: r.body as Board }) : setState({ kind: 'error', error: (r.body as { error?: string } | null)?.error ?? 'The server could not check this run.' }));
  }, []);
  return <section aria-label="Daily Kitchen" className="paper mt-3 w-full max-w-[510px] p-4 text-left">
    <h2 className="flex items-center gap-2 font-display text-xl"><Medal className="size-5 text-[#bf8f28]" />Daily Kitchen</h2>
    {state.kind === 'sending' && <p role="status" className="text-sm font-bold text-ink/60">Replaying your run on the server…</p>}
    {state.kind === 'local' && <p className="text-sm font-bold text-ink/65">Your run is recorded. On Reddit the server replays it for today’s board.</p>}
    {state.kind === 'error' && <p role="alert" className="text-sm font-bold text-tomato">{state.error}</p>}
    {state.kind === 'done' && state.board && <>
      <p className="text-sm font-extrabold">Checked by the server: {state.board.score} points{state.board.rank ? ` · #${state.board.rank} today` : ''}{state.board.streak > 1 ? ` · ${state.board.streak}-day streak` : ''}{state.board.party ? ` · +${state.board.party} star${state.board.party > 1 ? 's' : ''} for the block party` : ''}</p>
      <ol className="mt-2 space-y-1 text-sm">{state.board.top.slice(0, 5).map((row, i) => <li key={`${row.name}-${i}`} className="flex justify-between font-bold"><span>{i + 1}. u/{row.name}</span><span className="tabular-nums">{row.score}</span></li>)}</ol>
    </>}
    {state.kind !== 'sending' && <GhostButtons />}
  </section>;
}

/** V3: the day's best run (on Reddit) or your own last run, to watch in this kitchen or to race as a ghost beside a new daily run. */
async function fetchGhost(): Promise<{ name: string; log: KitchenLog } | string> {
  if (!arcadeHttp) return engine.lastLog ? { name: 'you', log: engine.lastLog } : 'Play a Daily Kitchen run first.';
  const r = await arcadeHttp('GET', '/api/kitchen/daily/ghost');
  const body = r.body as { name?: string; log?: unknown; error?: string } | null;
  return r.status === 200 && body?.name && validLog(body.log) ? { name: body.name, log: body.log } : body?.error ?? 'No ghost today yet.';
}
export function GhostButtons() {
  const [note, setNote] = useState<string | null>(null);
  const go = async (race: boolean): Promise<void> => {
    const g = await fetchGhost(); if (typeof g === 'string') { setNote(g); return; }
    if (race) engine.startDaily(g.log.level, new GhostRace(g.log, g.name)); else engine.watch(g.log, g.name);
  };
  return <div className="mt-3 flex flex-wrap gap-2">
    <button type="button" className="game-button min-h-11 gap-2 px-3 text-sm" onClick={() => void go(false)}><Eye className="size-4" aria-hidden />Watch the best run</button>
    <button type="button" className="game-button min-h-11 gap-2 px-3 text-sm" onClick={() => void go(true)}><Ghost className="size-4" aria-hidden />Race it</button>
    {note && <p role="status" className="w-full text-xs font-bold text-ink/60">{note}</p>}
  </div>;
}
