// The web app: from a brief to a downloaded video, for people who aren't editors. Every button runs one of the commands agents
// use (through `mgs web`), so the app can do nothing an agent can't, and the reverse.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { api, run, trouble, type Outcome, type Region, type Shot, type State, type VideoJson, type ProjectCard } from './api.ts';
import { CSS } from './style.ts';

// ---------------------------------------------------------------- small parts
/** Something that takes a while: a line on what is happening, then what came of it. */
function useTask() {
	const [busy, setBusy] = useState(false);
	const [line, setLine] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [done, setDone] = useState<string | null>(null);
	const go = useCallback(async (what: string, f: (progress: (line: string) => void) => Promise<string | null | void>) => {
		setBusy(true); setError(null); setDone(null); setLine(what);
		try { const said = await f((l) => setLine(`${what}: ${l}`)); if (said) setDone(said); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
	}, []);
	return { busy, line, error, done, go, clear: () => { setError(null); setDone(null); } };
}
type Task = ReturnType<typeof useTask>;
function Status({ t }: { t: Task }) {
	if (t.busy) return <div className="busy"><div className="spin" />{t.line}</div>;
	if (t.error) return <div className="note bad">{t.error}</div>;
	if (t.done) return <div className="note ok">{t.done}</div>;
	return null;
}
/** The data of a command that worked, or an error saying what went wrong. */
function must(o: Outcome) {
	const bad = trouble(o);
	if (bad) throw new Error(bad);
	return (o as { data: any }).data;
}
/** A button that opens the file picker. */
function Pick({ accept, label, small, disabled, pick }: { accept: string; label: string; small?: boolean; disabled?: boolean; pick: (f?: File) => void }) {
	const input = useRef<HTMLInputElement>(null);
	return <><input ref={input} type="file" accept={accept} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /><button className={`b ${small ? 'small' : ''}`} disabled={disabled} onClick={() => input.current?.click()}>{label}</button></>;
}
const tall = (format?: string) => format === '9:16' || format === '4:5';
const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} kB`);
const when = (iso: string) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function useHash() {
	const [hash, setHash] = useState(location.hash);
	useEffect(() => { const on = () => setHash(location.hash); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
	return hash.replace(/^#\/?/, '').split('/').filter(Boolean);
}

// ---------------------------------------------------------------- projects
function Projects() {
	const [list, setList] = useState<ProjectCard[] | null>(null);
	const [name, setName] = useState('');
	const t = useTask();
	useEffect(() => { api.projects().then((r) => setList(r.projects), (e) => t.go('', async () => { throw e; })); }, []);
	const create = () => t.go('Making the project', async () => {
		const d = must(await run('new', { name: name.trim() }));
		location.hash = `#/p/${d.id}/brief`;
	});
	return <div className="page stack">
		<div className="row"><div className="stack" style={{ gap: 2 }}><h1>Your videos</h1><p className="muted">A launch video from a short brief: write what the product is, add your brand and screens, and the studio plans, animates and scores it.</p></div></div>
		<div className="panel">
			<h2>New video</h2>
			<div className="row">
				<input className="t" style={{ maxWidth: 360 }} placeholder="The product's name, like Acme Notes" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) create(); }} />
				<button className="b go" disabled={!name.trim() || t.busy} onClick={create}>Start</button>
			</div>
			<Status t={t} />
		</div>
		{list === null ? <div className="busy"><div className="spin" />Loading</div> : list.length === 0 ? <div className="empty">No videos yet. Start one above.</div> :
			<div className="cards">{list.map((p) => <div key={p.id} className="card link" onClick={() => { location.hash = `#/p/${p.id}/${p.shots ? 'storyboard' : 'brief'}`; }}>
				<div className="thumb" style={p.sheet ? { backgroundImage: `url("${p.sheet}")` } : {}}>{p.sheet ? '' : 'no storyboard yet'}</div>
				<div className="body"><h3>{p.title}</h3><span className="faint">{p.shots} shots · {p.versions} versions · changed {when(p.updated)}</span></div>
			</div>)}</div>}
	</div>;
}

// ---------------------------------------------------------------- one project
const STEPS = [
	['brief', 'Brief'], ['brand', 'Brand'], ['screens', 'Screens'], ['storyboard', 'Storyboard'], ['preview', 'Preview'], ['render', 'Render and download'], ['history', 'History'],
] as const;
type Step = (typeof STEPS)[number][0];

function Project({ id, step }: { id: string; step: Step }) {
	const [s, setS] = useState<State | null>(null);
	const [error, setError] = useState<string | null>(null);
	const reload = useCallback(async () => { try { setS(await api.state(id)); setError(null); } catch (e) { setError((e as Error).message); } }, [id]);
	useEffect(() => { void reload(); }, [reload]);
	if (error) return <div className="page"><div className="note bad">{error}</div></div>;
	if (!s) return <div className="page busy"><div className="spin" />Opening the project</div>;
	const done: Record<Step, boolean> = { brief: !!s.brief, brand: !!s.brand && !s.brandNotes.some((n) => /missing/.test(n)), screens: s.screens.length > 0, storyboard: !!s.video && Object.keys(s.frames).length > 0, preview: false, render: s.renders.length > 0 || s.exports.length > 0, history: false };
	const props = { s, reload, id };
	return <>
		<Top>{<><span className="crumb">/</span><b>{s.title}</b></>}</Top>
		<div className="page split">
			<nav className="steps">{STEPS.map(([k, label], n) => <button key={k} className={k === step ? 'on' : ''} onClick={() => { location.hash = `#/p/${id}/${k}`; }}>
				<span className={`n ${done[k] ? 'done' : ''}`}>{done[k] ? '✓' : k === 'history' ? '↺' : n + 1}</span>{label}
			</button>)}</nav>
			<main className="stack" style={{ gap: 16, minWidth: 0 }}>
				{step === 'brief' && <BriefStep {...props} />}
				{step === 'brand' && <BrandStep {...props} />}
				{step === 'screens' && <ScreensStep {...props} />}
				{step === 'storyboard' && <StoryboardStep {...props} />}
				{step === 'preview' && <PreviewStep {...props} />}
				{step === 'render' && <RenderStep {...props} />}
				{step === 'history' && <HistoryStep {...props} />}
			</main>
		</div>
	</>;
}
interface StepProps { s: State; reload: () => Promise<void>; id: string }
const next = (id: string, step: Step, label: string) => <button className="b" onClick={() => { location.hash = `#/p/${id}/${step}`; }}>{label} →</button>;

// ---------------------------------------------------------------- brief
const BRIEF_HINT = `What is the product, in a sentence?
Who is it for, and what problem does it solve for them?
What can it do? The two or three things worth showing.
Facts a video may use: numbers, customers, prices (only true ones).
The one next step for a viewer, like "Try it free at acme.com".`;
function BriefStep({ s, reload, id }: StepProps) {
	const [text, setText] = useState(s.brief ?? '');
	const t = useTask();
	const save = () => t.go('Saving the brief', async () => { must(await run('brief', { project: id, text })); await reload(); return 'Saved.'; });
	return <div className="panel">
		<div className="stack" style={{ gap: 2 }}><h2>The brief</h2><p className="muted">What the video is about. Plain sentences are best; the planner uses only facts written here.</p></div>
		<textarea className="t" value={text} placeholder={BRIEF_HINT} onChange={(e) => { setText(e.target.value); t.clear(); }} />
		<div className="row"><button className="b go" disabled={t.busy || text.trim().length < 20 || text === s.brief} onClick={save}>Save brief</button><span className="faint">{text.trim().length < 20 ? 'At least a couple of sentences.' : ''}</span><span className="grow" />{next(id, 'brand', 'Brand')}</div>
		<Status t={t} />
	</div>;
}

// ---------------------------------------------------------------- brand
function BrandStep({ s, reload, id }: StepProps) {
	const [b, setB] = useState(s.brand);
	const [url, setUrl] = useState('');
	const t = useTask();
	useEffect(() => setB(s.brand), [s.brand]);
	if (!b) return <div className="note bad">This project has no brand.json yet.</div>;
	const colour = (k: keyof typeof b.colours, v: string) => setB({ ...b, colours: { ...b.colours, [k]: v } });
	const changed = JSON.stringify(b) !== JSON.stringify(s.brand);
	const save = () => t.go('Saving the brand', async () => { must(await run('save', { project: id, file: 'brand.json', text: JSON.stringify(b) })); await reload(); return 'Saved.'; });
	const fromSite = () => t.go(`Reading ${url}`, async () => { const d = must(await run('brand', { project: id, from: url.trim() })); await reload(); return ['Took the name, colours and logo from the page, and kept its first screen.', ...(d.notes ?? [])].join('\n'); });
	const logo = (f?: File) => f && t.go('Uploading the logo', async () => { await api.upload(id, 'logo', f); await reload(); return 'Logo replaced.'; });
	return <>
		<div className="panel">
			<div className="stack" style={{ gap: 2 }}><h2>From your website</h2><p className="muted">The name, colours and logo of a public page, and a picture of it to use as a screen. You can change all of it after.</p></div>
			<div className="row"><input className="t" style={{ maxWidth: 420 }} placeholder="https://your-product.com" value={url} onChange={(e) => setUrl(e.target.value)} /><button className="b" disabled={t.busy || !/^https?:\/\/\S+\.\S+/.test(url.trim())} onClick={fromSite}>Take the brand</button></div>
		</div>
		<div className="panel">
			<h2>The brand</h2>
			<div className="row" style={{ alignItems: 'end' }}>
				<label className="f" style={{ flex: '1 1 220px' }}>Name<input className="t" value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} /></label>
				<div className="stack" style={{ gap: 4 }}><span className="faint">Logo, SVG or PNG</span><div className="row">{s.logo ? <img className="logo" src={s.logo} alt="logo" /> : <span className="muted">none</span>}<Pick accept=".svg,.png,image/svg+xml,image/png" label={changed ? 'Save first' : 'Upload'} small disabled={t.busy || changed} pick={logo} /></div></div>
			</div>
			<div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
				{(['primary', 'accent', 'ink', 'paper'] as const).map((k) => <div key={k} className="swatch">
					<label className="f">{({ primary: 'Main colour', accent: 'Accent', ink: 'Text and dark', paper: 'Light background' })[k]}
						<input type="color" value={b.colours[k]} onChange={(e) => colour(k, e.target.value.toUpperCase())} /></label>
					<input className="t" value={b.colours[k]} onChange={(e) => colour(k, e.target.value)} />
				</div>)}
			</div>
			<div className="row">
				{(['display', 'body'] as const).map((k) => <label key={k} className="f" style={{ flex: '1 1 200px' }}>{k === 'display' ? 'Headline font' : 'Text font'}
					<select className="t" value={b.fonts?.[k] ?? (k === 'display' ? 'Instrument Sans' : 'Inter')} onChange={(e) => setB({ ...b, fonts: { ...b.fonts, [k]: e.target.value } })}>{s.fonts.map((f) => <option key={f}>{f}</option>)}</select></label>)}
			</div>
			<Preview b={b} />
			{s.brandNotes.length > 0 && <div className="note warn">{s.brandNotes.map((n) => `• ${n}`).join('\n')}</div>}
			<div className="row"><button className="b go" disabled={t.busy || !changed} onClick={save}>Save brand</button><span className="grow" />{next(id, 'screens', 'Screens')}</div>
			<Status t={t} />
		</div>
	</>;
}
/** The four colours as the video uses them: type on paper, on the brand colour, and the accent. */
function Preview({ b }: { b: NonNullable<State['brand']> }) {
	const c = b.colours;
	const box = (bg: string, fg: string, text: ReactNode) => <div style={{ background: bg, color: fg, borderRadius: 8, padding: '16px 18px', fontFamily: b.fonts?.display, fontWeight: 650, fontSize: 20, flex: 1, border: '1px solid #0001' }}>{text}</div>;
	return <div className="row" style={{ flexWrap: 'nowrap' }}>
		{box(c.paper, c.ink, <>Launch day, <span style={{ color: c.primary }}>sorted</span>.</>)}
		{box(c.primary, '#fff', <>Ship it <span style={{ color: c.accent }}>faster</span>.</>)}
		{box(c.ink, c.paper, <>Try it <span style={{ color: c.accent }}>free</span>.</>)}
	</div>;
}

// ---------------------------------------------------------------- screens
function ScreensStep({ s, reload, id }: StepProps) {
	const [url, setUrl] = useState('');
	const [name, setName] = useState('');
	const [upload, setUpload] = useState<{ path: string; name: string; width: number; height: number; picture: string } | null>(null);
	const t = useTask();
	const capture = () => t.go(`Capturing ${url}`, async () => { const d = must(await run('capture', { url: url.trim(), project: id, ...(name ? { name } : {}) })); await reload(); setUrl(''); setName(''); return `Captured "${d.screen}" with ${d.regions.length} regions: ${d.regions.join(', ') || 'none'}.`; });
	const pick = (f?: File) => f && t.go('Uploading the screenshot', async () => {
		const r = await api.upload(id, 'screenshot', f);
		setUpload({ path: r.path, name: r.name, width: r.width!, height: r.height!, picture: `/files/${id}/${r.path}` });
	});
	if (upload) return <RegionEditor id={id} s={s} upload={upload} done={async (said) => { setUpload(null); await reload(); if (said) t.go('', async () => said); }} />;
	return <>
		<div className="panel">
			<div className="stack" style={{ gap: 2 }}><h2>The product's screens</h2><p className="muted">Pictures of the product the video shows in a window or on a device. Named regions (buttons, cards, rows) are what the camera can click and zoom on.</p></div>
			{s.screens.length === 0 ? <div className="empty">No screens yet. Capture a page or upload a screenshot.</div> :
				<div className="screens">{s.screens.map((x) => <div key={x.name} className="card">
					<div className="thumb" style={x.picture ? { backgroundImage: `url("${x.picture}")`, backgroundSize: 'cover', backgroundPosition: 'top' } : {}}>{x.picture ? '' : 'drawn from HTML'}</div>
					<div className="body"><h3>{x.name}</h3><span className="faint">{x.kind === 'upload' ? 'screenshot' : x.kind === 'capture' ? 'captured page' : 'HTML'}{x.regions.length ? ` · ${x.regions.length} regions: ${x.regions.map((r) => r.name).slice(0, 6).join(', ')}${x.regions.length > 6 ? '…' : ''}` : ''}</span></div>
				</div>)}</div>}
		</div>
		<div className="panel">
			<h2>Add a screen</h2>
			<div className="row"><input className="t" style={{ flex: '2 1 280px' }} placeholder="https://your-product.com/pricing" value={url} onChange={(e) => setUrl(e.target.value)} /><input className="t" style={{ flex: '1 1 140px' }} placeholder="name, like pricing" value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /><button className="b" disabled={t.busy || !/^https?:\/\/\S+\.\S+/.test(url.trim())} onClick={capture}>Capture the page</button></div>
			<div className="row"><span className="muted">or</span><Pick accept="image/png,image/jpeg,image/webp" label="Upload a screenshot" disabled={t.busy} pick={pick} /><span className="faint">{s.model.vision ? 'The local model finds its buttons and cards; you can correct them.' : 'You mark its buttons and cards by drawing boxes.'}</span></div>
			<Status t={t} />
			<div className="row"><span className="grow" />{next(id, 'storyboard', 'Storyboard')}</div>
		</div>
	</>;
}

/** Marks the regions of an uploaded screenshot: found by the model, corrected by drawing, naming and removing boxes. */
function RegionEditor({ id, s, upload, done }: { id: string; s: State; upload: { path: string; name: string; width: number; height: number; picture: string }; done: (said?: string) => Promise<void> }) {
	const [regions, setRegions] = useState<Region[]>([]);
	const [on, setOn] = useState<number | null>(null);
	const [name, setName] = useState(upload.name);
	const [drag, setDrag] = useState<Region | null>(null);
	const board = useRef<HTMLDivElement>(null);
	const t = useTask();
	const find = () => t.go('The model is looking at the screenshot', async () => {
		const r = await api.findRegions(id, upload.path);
		setRegions(r.regions);
		return [`Found ${r.regions.length} regions. Check each: drag to add one, click one to rename or remove it.`, ...r.notes].join('\n');
	});
	useEffect(() => { if (s.model.vision) void find(); }, []);
	const at = (e: React.PointerEvent) => { const r = board.current!.getBoundingClientRect(); const k = upload.width / r.width; return { x: Math.round((e.clientX - r.left) * k), y: Math.round((e.clientY - r.top) * k) }; };
	const start = useRef<{ x: number; y: number } | null>(null);
	const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('.box')) return; start.current = at(e); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
	const move = (e: React.PointerEvent) => { if (!start.current) return; const p = at(e), a = start.current; setDrag({ name: '', x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) }); };
	const up = () => {
		if (drag && drag.w >= 16 && drag.h >= 12) { const n = regions.length; setRegions([...regions, { ...drag, name: `region-${n + 1}` }]); setOn(n); }
		start.current = null; setDrag(null);
	};
	const k = 100 / upload.width, kh = 100 / upload.height;
	const box = (r: Region, i: number | null) => <div key={i ?? 'drag'} className={`box ${i === on ? 'on' : ''}`} onClick={() => i !== null && setOn(i)} style={{ left: `${r.x * k}%`, top: `${r.y * kh}%`, width: `${r.w * k}%`, height: `${r.h * kh}%` }}>{r.name && <span>{r.name}{r.group ? ` · ${r.group}` : ''}</span>}</div>;
	const edit = (i: number, f: Partial<Region>) => setRegions(regions.map((r, n) => (n === i ? { ...r, ...f } : r)));
	const names = regions.map((r) => r.name);
	const clash = names.find((n, i) => names.indexOf(n) !== i);
	const taken = s.screens.some((x) => x.name === name);
	const [replace, setReplace] = useState(false);
	const save = () => t.go('Saving the screen', async () => { const r = await api.saveScreen(id, { name, upload: upload.path, width: upload.width, height: upload.height, regions, replace }); await done([`Saved the screen "${r.screen}" with ${r.regions.length} regions.`, ...r.notes].join('\n')); });
	return <div className="panel">
		<div className="row"><h2>Mark the regions</h2><span className="grow" /><label className="f" style={{ width: 200 }}>Screen name<input className="t" value={name} onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></label></div>
		<p className="muted">Regions are the parts the camera can click, zoom on or lift out: buttons, cards, charts, rows. Keep them side by side, never one inside another; rows of a list share a group.</p>
		<div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: 16, alignItems: 'start' }}>
			<div ref={board} className="shotboard" style={{ cursor: 'crosshair' }} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
				<img src={upload.picture} alt="" draggable={false} />
				{regions.map((r, i) => box(r, i))}
				{drag && box(drag, null)}
			</div>
			<div className="stack">
				{on !== null && regions[on] ? <div className="stack" style={{ gap: 8 }}>
					<label className="f">Name<input className="t" value={regions[on].name} onChange={(e) => edit(on, { name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} /></label>
					<label className="f">Group (optional)<input className="t" value={regions[on].group ?? ''} placeholder="rows" onChange={(e) => edit(on, { group: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') || undefined })} /></label>
					<button className="b small" onClick={() => { setRegions(regions.filter((_, n) => n !== on)); setOn(null); }}>Remove this region</button>
				</div> : <p className="faint">Drag on the picture to add a region. Click one to change it.</p>}
				<hr />
				<div className="faint">{regions.length} regions{clash ? ` · "${clash}" is used twice` : ''}</div>
				<button className="b" disabled={t.busy} onClick={find}>Find them again</button>
			</div>
		</div>
		<Status t={t} />
		<div className="row"><button className="b go" disabled={t.busy || !name || !!clash || (taken && !replace)} onClick={save}>Save screen</button><button className="b quiet" onClick={() => void done()}>Cancel</button>{taken && <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={replace} onChange={() => setReplace(!replace)} />A screen called "{name}" exists: replace it (the old one is kept)</label>}</div>
	</div>;
}

// ---------------------------------------------------------------- storyboard
type Field = { key: string; label: string; kind: 'lines' | 'text' | 'number'; max?: number };
const WORDS: Record<string, Field[]> = {
	statement: [{ key: 'lines', label: 'Lines of big type', kind: 'lines', max: 40 }],
	ui: [{ key: 'caption', label: 'Headline', kind: 'text', max: 60 }],
	'ui-layers': [{ key: 'lines', label: 'Lines beside the layers', kind: 'lines', max: 40 }],
	metric: [{ key: 'prefix', label: 'Before', kind: 'text', max: 4 }, { key: 'value', label: 'Number', kind: 'number' }, { key: 'suffix', label: 'After', kind: 'text', max: 8 }, { key: 'label', label: 'What it means', kind: 'text', max: 70 }],
	clip: [{ key: 'caption', label: 'Headline', kind: 'text', max: 60 }],
	code: [{ key: 'file', label: 'File name', kind: 'text', max: 60 }, { key: 'caption', label: 'Headline', kind: 'text', max: 60 }],
	device: [{ key: 'lines', label: 'Lines beside the device', kind: 'lines', max: 40 }],
	prop: [{ key: 'lines', label: 'Lines beside the object', kind: 'lines', max: 40 }],
	'end-card': [{ key: 'cta', label: 'The next step', kind: 'text', max: 50 }, { key: 'tagline', label: 'Line under the logo', kind: 'text', max: 60 }],
	custom: [{ key: 'shows', label: 'What it shows', kind: 'text', max: 240 }],
};
const KIND: Record<string, string> = { statement: 'Big type', ui: 'Product, clicks and zooms', 'ui-layers': 'Product in layers', metric: 'A number', clip: 'Recording', code: 'Code', device: 'Product on a device', prop: '3D object', 'end-card': 'End card', custom: 'Made for this video' };
const IS3D = (x: Shot) => ['device', 'prop', 'ui-layers'].includes(x.type) || (x.type === 'end-card' && x.look === '3d');
/** The same shot, the other way: the product in a 2D window or on a 3D device; the end card flat or as a 3D tile. */
function flip(x: Shot): Shot | null {
	const { id, beats, backdrop, transition } = x;
	const base = { id, beats, ...(backdrop ? { backdrop } : {}), ...(transition ? { transition } : {}) };
	if (x.type === 'ui') return { ...base, type: 'device', screen: x.screen, lines: x.caption ? [String(x.caption).slice(0, 40)] : [] };
	if (x.type === 'device') return { ...base, type: 'ui', screen: x.screen, ...(x.lines?.length ? { caption: x.lines.join(' ').slice(0, 60) } : {}), actions: [] };
	if (x.type === 'end-card' && !x.gather) return { ...x, look: x.look === '3d' ? '2d' : '3d' };
	return null;
}

const REQUIRED: Record<string, string[]> = { 'end-card': ['cta'], metric: ['label'], custom: ['shows'], code: ['before', 'after'] };
/** The draft as save sends it: empty lines and empty optional words dropped, required words checked, with the shot named. */
function tidy(v: VideoJson): VideoJson {
	return { ...v, shots: v.shots.map((x, n) => {
		const y: Shot = { ...x };
		for (const [k, val] of Object.entries(y)) {
			if (Array.isArray(val) && val.every((l) => typeof l === 'string')) y[k] = val.map((l: string) => l.trim()).filter(Boolean);
			else if (typeof val === 'string' && !val.trim() && !(REQUIRED[x.type] ?? []).includes(k)) delete y[k];
		}
		if (y.type === 'ui' && Array.isArray(y.actions)) y.actions = y.actions.map((a: any) => { const b = { ...a }; if (typeof b.caption === 'string' && !b.caption.trim()) delete b.caption; return b; });
		for (const k of REQUIRED[x.type] ?? []) if (!String(y[k] ?? '').trim()) throw new Error(`Shot ${n + 1}: ${(WORDS[x.type] ?? []).find((f) => f.key === k)?.label ?? k} can't be empty.`);
		if ((y.type === 'statement' || y.type === 'ui-layers') && !y.lines?.length) throw new Error(`Shot ${n + 1} needs at least one line.`);
		return y;
	}) };
}

function StoryboardStep({ s, reload, id }: StepProps) {
	const [draft, setDraft] = useState<VideoJson | null>(s.video);
	const [sure, setSure] = useState(false);
	const t = useTask();
	const [findings, setFindings] = useState<{ level: string; shot?: string; problem: string; fix: string; format: string }[] | null>(null);
	// The draft follows the saved video, unless it holds edits not saved yet: a reload never throws those away.
	const basis = useRef(s.video);
	useEffect(() => { setDraft((d) => (JSON.stringify(d) === JSON.stringify(basis.current) ? s.video : d)); basis.current = s.video; }, [s.video]);
	const changed = JSON.stringify(draft) !== JSON.stringify(s.video);
	const frames = () => run('storyboard', { project: id });
	const plan = () => t.go('Planning the video', async (p) => {
		try {
			const o = await run('plan', { project: id }, p);
			// With problems left after its rounds the plan is still written, with them listed: draw it and say so.
			if (o.status !== 'problems' || !o.data?.written) must(o);
			p('drawing a frame of every shot');
			const drawn = trouble(await frames());
			const shots = (o as any).data?.video?.shots?.length;
			return [`Planned${shots ? ` ${shots} shots` : ''}. Read it through and change anything below.`, o.status === 'problems' ? `Left to fix:\n${o.text}` : '', drawn ? `The frames could not be drawn: ${drawn}` : ''].filter(Boolean).join('\n');
		} finally { await reload(); }
	});
	const saveAndDraw = () => t.go('Saving', async (p) => {
		try {
			must(await run('save', { project: id, file: 'video.json', text: JSON.stringify(tidy(draft!)) }));
			p('drawing the frames again');
			must(await frames());
			return 'Saved, and the frames drawn again.';
		} finally { await reload(); }
	});
	const draw = () => t.go('Drawing a frame of every shot', async () => { must(await frames()); await reload(); return null; });
	const check = () => t.go('Checking every shot', async () => { const o = await run('check', { project: id }); if (!Array.isArray((o as any).data?.findings)) must({ ...o, status: o.status === 'done' ? 'problems' : o.status } as Outcome); setFindings((o as any).data.findings); return null; });
	const repair = () => t.go('Repairing what is safe to repair', async () => { const o = await run('fix', { project: id }); if (!Array.isArray((o as any).data?.rounds)) must({ ...o, status: o.status === 'done' ? 'problems' : o.status } as Outcome); await reload(); const d = (o as any).data; setFindings(d.left); return d.rounds.flatMap((r: any) => r.edits).length ? 'Repaired. What is left is listed below.' : 'Nothing was safe to repair.'; });
	if (!draft) return <div className="panel">
		<h2>Plan the video</h2>
		<p className="muted">The planner reads the brief, the brand and the screens, and writes a storyboard: which shots, what each says, and how long. It uses {s.model.up ? 'the local model' : 'a model at ' + s.model.url}.</p>
		{!s.brief && <div className="note warn">Write the brief first.</div>}
		{!s.model.up && <div className="note bad">No model answers at {s.model.url}. Start the local model, then try again.</div>}
		<div className="row"><button className="b go" disabled={t.busy || !s.brief} onClick={plan}>Plan my video</button>{!s.model.up && <button className="b" disabled={t.busy} onClick={() => void reload()}>Look for the model again</button>}</div>
		<Status t={t} />
	</div>;
	const bpm = draft.music?.bpm ?? 120;
	const seconds = draft.shots.reduce((n, x) => n + x.beats, 0) * 60 / bpm;
	const setShot = (i: number, x: Shot) => setDraft({ ...draft, shots: draft.shots.map((y, n) => (n === i ? x : y)) });
	const moveShot = (i: number, d: number) => { const sh = [...draft.shots]; [sh[i], sh[i + d]] = [sh[i + d], sh[i]]; setDraft({ ...draft, shots: sh }); };
	const formats = draft.formats ?? ['16:9'];
	return <>
		<div className="panel">
			<div className="row" style={{ alignItems: 'end' }}>
				<label className="f" style={{ flex: '1 1 260px' }}>Title<input className="t" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
				<div className="stack" style={{ gap: 4 }}><span className="faint">Formats</span><div className="mini">{['16:9', '9:16', '1:1', '4:5'].map((f) => <button key={f} className={`b small ${formats.includes(f) ? 'go' : ''}`} onClick={() => { const fs = formats.includes(f) ? formats.filter((x) => x !== f) : [...formats, f]; if (fs.length) setDraft({ ...draft, formats: fs }); }}>{f}</button>)}</div></div>
			</div>
			<div className="row"><span className="muted">{draft.shots.length} shots · {seconds.toFixed(1)} s at {bpm} BPM</span><span className="grow" />
				<button className="b" disabled={t.busy || changed} onClick={draw}>Draw frames again</button>
				<button className="b" disabled={t.busy || changed} onClick={check}>Check</button>
				<button className={`b ${sure ? 'go' : ''}`} disabled={t.busy || !s.brief || changed} title="The version now is kept in History" onClick={() => { if (sure) { setSure(false); plan(); } else { setSure(true); setTimeout(() => setSure(false), 4000); } }}>{sure ? 'Click again to plan it all again' : 'Plan again'}</button>
			</div>
			{changed && <div className="note info row" style={{ justifyContent: 'space-between' }}><span>You have changes that aren't saved.</span><span className="row"><button className="b small quiet" onClick={() => setDraft(s.video)}>Undo them</button><button className="b small go" disabled={t.busy} onClick={saveAndDraw}>Save and draw</button></span></div>}
			<Status t={t} />
			{findings && <Findings list={findings} repair={repair} busy={t.busy || changed} close={() => setFindings(null)} />}
		</div>
		<div className="shots">{draft.shots.map((x, i) => <ShotCard key={`${x.id}-${i}`} x={x} n={i} count={draft.shots.length} bpm={bpm} frame={s.frames[x.id]} tall={tall(formats[0])} changed={JSON.stringify(x) !== JSON.stringify(s.video?.shots.find((y) => y.id === x.id))}
			set={(y) => setShot(i, y)} move={(d) => moveShot(i, d)} remove={() => setDraft({ ...draft, shots: draft.shots.filter((_, n) => n !== i) })} />)}</div>
		<div className="row"><span className="grow" />{next(id, 'preview', 'Preview')}</div>
	</>;
}

function Findings({ list, repair, busy, close }: { list: { level: string; shot?: string; problem: string; fix: string; format: string }[]; repair: () => void; busy: boolean; close: () => void }) {
	if (!list.length) return <div className="note ok row" style={{ justifyContent: 'space-between' }}><span>No problems found.</span><button className="b small quiet" onClick={close}>Close</button></div>;
	const errors = list.filter((f) => f.level === 'error').length;
	return <div className="stack" style={{ gap: 6 }}>
		<div className="row"><b>{errors ? `${errors} to fix before rendering` : 'Only warnings'}, {list.length - errors} warnings</b><span className="grow" /><button className="b small" disabled={busy} onClick={repair}>Repair what's safe</button><button className="b small quiet" onClick={close}>Close</button></div>
		{list.map((f, i) => <div key={i} className={`note ${f.level === 'error' ? 'bad' : 'warn'}`}><b>{f.shot ?? 'the video'}</b> ({f.format}): {f.problem}{'\n'}<span style={{ opacity: .8 }}>Fix: {f.fix}</span></div>)}
	</div>;
}

function ShotCard({ x, n, count, bpm, frame, tall: isTall, changed, set, move, remove }: { x: Shot; n: number; count: number; bpm: number; frame?: { url: string; stale: boolean }; tall: boolean; changed: boolean; set: (x: Shot) => void; move: (d: number) => void; remove: () => void }) {
	const fields = WORDS[x.type] ?? [];
	const other = flip(x);
	const field = (f: Field) => {
		if (f.kind === 'lines') {
			const lines: string[] = x[f.key] ?? [];
			return <div key={f.key} className="lines"><span className="faint">{f.label} · put *stars* around words to stress them</span>
				{lines.map((l, i) => <div key={i} className="row" style={{ flexWrap: 'nowrap' }}><input className="t" maxLength={f.max} value={l} onChange={(e) => set({ ...x, [f.key]: lines.map((m, j) => (j === i ? e.target.value : m)) })} />{lines.length > (x.type === 'statement' || x.type === 'ui-layers' ? 1 : 0) && <button className="b small quiet" title="Remove the line" onClick={() => set({ ...x, [f.key]: lines.filter((_, j) => j !== i) })}>✕</button>}</div>)}
				{lines.length < 3 && <div><button className="b small quiet" onClick={() => set({ ...x, [f.key]: [...lines, ''] })}>+ a line</button></div>}
			</div>;
		}
		if (f.kind === 'number') return <label key={f.key} className="f" style={{ flex: '1 1 110px' }}>{f.label}<input className="t" type="number" value={x[f.key] ?? 0} onChange={(e) => set({ ...x, [f.key]: Number(e.target.value) })} /></label>;
		return <label key={f.key} className="f" style={{ flex: f.max && f.max < 10 ? '0 1 90px' : '1 1 240px' }}>{f.label}<input className="t" maxLength={f.max} value={x[f.key] ?? ''} onChange={(e) => set({ ...x, [f.key]: e.target.value })} /></label>;
	};
	const actions: { caption?: string; click?: string; zoom?: string | string[] }[] = x.type === 'ui' ? x.actions ?? [] : [];
	return <div className={`shot ${isTall ? 'tall' : ''}`}>
		<div className="stack" style={{ gap: 6, alignContent: 'start' }}>
			{frame ? <img className={`frame ${frame.stale || changed ? 'stale' : ''}`} src={frame.url} alt="" /> : <div className="frame" />}
			{(frame?.stale || changed) && <span className="faint">{changed ? 'changed: save to draw it again' : 'drawn before the last change'}</span>}
		</div>
		<div className="stack" style={{ alignContent: 'start' }}>
			<div className="row head">
				<b>{n + 1}</b><span className="badge">{KIND[x.type] ?? x.type}</span>{IS3D(x) && <span className="badge d3">3D</span>}
				{x.screen && <span className="faint">screen: {x.screen}</span>}{x.prop && <span className="faint">object: {x.prop}</span>}
				<span className="grow" />
				<span className="mini tools"><span className="mini"><button className="b small quiet" disabled={x.beats <= 2} onClick={() => set({ ...x, beats: Math.max(2, x.beats - 2) })}>−</button><span className="faint" style={{ minWidth: 92, textAlign: 'center' }}>{x.beats} beats · {(x.beats * 60 / bpm).toFixed(1)} s</span><button className="b small quiet" disabled={x.beats >= (x.type === 'custom' ? 96 : 48)} onClick={() => set({ ...x, beats: Math.min(x.type === 'custom' ? 96 : 48, x.beats + 2) })}>+</button></span>
				{other && <button className="b small" title="The same shot, the other way" onClick={() => set(other)}>Make it {IS3D(x) ? '2D' : '3D'}</button>}
				<button className="b small quiet" disabled={n === 0} onClick={() => move(-1)} title="Earlier">↑</button>
				<button className="b small quiet" disabled={n === count - 1} onClick={() => move(1)} title="Later">↓</button>
				<button className="b small quiet" disabled={count === 1} onClick={() => remove()} title="Remove the shot">✕</button></span>
			</div>
			<div className="row" style={{ alignItems: 'start' }}>{fields.map(field)}</div>
			{actions.length > 0 && <div className="stack" style={{ gap: 6 }}><span className="faint">What happens, in turn</span>{actions.map((a, i) => <div key={i} className="row" style={{ flexWrap: 'nowrap' }}>
				<span className="badge" style={{ minWidth: 120 }}>{a.click ? `click ${a.click}` : `zoom ${Array.isArray(a.zoom) ? a.zoom.join(' + ') : a.zoom}`}</span>
				<input className="t" maxLength={60} placeholder="headline from here on (optional)" value={a.caption ?? ''} onChange={(e) => set({ ...x, actions: actions.map((b, j) => { if (j !== i) return b; const c = { ...b }; if (e.target.value) c.caption = e.target.value; else delete c.caption; return c; }) })} />
			</div>)}</div>}
		</div>
	</div>;
}

// ---------------------------------------------------------------- preview
function PreviewStep({ s, id }: StepProps) {
	const formats = s.video?.formats ?? ['16:9'];
	const [format, setFormat] = useState(formats[0]);
	const [url, setUrl] = useState<string | null>(null);
	const t = useTask();
	const open = (f = format) => t.go('Starting the player', async () => { const r = await api.preview(id, f); setUrl(r.url); return null; });
	useEffect(() => { if (s.video) open(); }, []);
	if (!s.video) return <div className="note warn">Plan the video first.</div>;
	return <div className="panel">
		<div className="row"><h2>Preview</h2><span className="muted">The film as it will render, live, with its music. Space plays and pauses.</span><span className="grow" />
			{formats.length > 1 && <div className="mini">{formats.map((f) => <button key={f} className={`b small ${f === format ? 'go' : ''}`} onClick={() => { setFormat(f); open(f); }}>{f}</button>)}</div>}
		</div>
		<Status t={t} />
		{url && <iframe className={`player ${tall(format) ? 'tall' : ''}`} style={tall(format) ? { height: '78vh', aspectRatio: format === '4:5' ? '4/5' : '9/16' } : {}} src={url} allow="autoplay" />}
		<div className="row"><span className="faint">Saved changes show here after a reload of the player.</span><span className="grow" /><button className="b" onClick={() => open()}>Reload</button>{next(id, 'render', 'Render and download')}</div>
	</div>;
}

// ---------------------------------------------------------------- render and download
function RenderStep({ s, reload, id }: StepProps) {
	const formats = s.video?.formats ?? ['16:9'];
	const [which, setWhich] = useState(formats);
	const [draft, setDraft] = useState(false);
	const [preset, setPreset] = useState(s.presets[0]?.name ?? 'youtube');
	const [blocked, setBlocked] = useState<{ text: string; retry: 'render' | 'export' } | null>(null);
	const t = useTask();
	const render = (force = false) => t.go('Rendering', async (p) => {
		setBlocked(null);
		const o = await run('render', { project: id, format: which, draft, out: `${s.dir}/renders`, ...(force ? { force } : {}) }, p);
		await reload();
		if (o.status === 'problems' && !o.data?.videos?.length) { setBlocked({ text: o.text, retry: 'render' }); return null; }
		if (o.status !== 'problems') must(o);
		const d = (o as any).data;
		return [`Rendered ${d.videos.map((v: any) => `${v.format} in ${v.seconds} s`).join(', ')}.`, o.status === 'problems' ? `With these problems:\n${o.text}` : ''].filter(Boolean).join('\n');
	});
	const exp = (force = false) => t.go(`Making the files for ${preset}`, async (p) => {
		setBlocked(null);
		const o = await run('export', { project: id, preset, out: `${s.dir}/exports`, ...(force ? { force } : {}) }, p);
		await reload();
		if (o.status === 'problems' && !o.data?.files?.length) { setBlocked({ text: o.text, retry: 'export' }); return null; }
		if (o.status !== 'problems') must(o);
		return ['Made:', ...(o as any).data.files.map((f: string) => f.split(/[\\/]/).pop()), ...((o as any).data.notes ?? [])].join('\n');
	});
	const latest = s.renders.find((f) => f.name.endsWith('.mp4'));
	if (!s.video) return <div className="note warn">Plan the video first.</div>;
	return <>
		<div className="panel">
			<h2>Render</h2>
			<p className="muted">Checks the film, then renders each format to MP4 with music and sound. A draft skips motion blur and is quicker.</p>
			<div className="row">{formats.map((f) => <label key={f} className="row" style={{ gap: 6 }}><input type="checkbox" checked={which.includes(f)} onChange={() => setWhich(which.includes(f) ? which.filter((x) => x !== f) : [...which, f])} />{f}</label>)}
				<label className="row" style={{ gap: 6, marginLeft: 12 }}><input type="checkbox" checked={draft} onChange={() => setDraft(!draft)} />Draft</label>
				<span className="grow" /><button className="b go" disabled={t.busy || !which.length} onClick={() => render()}>Render</button></div>
			<hr />
			<h2>Files for a platform</h2>
			<div className="row"><select className="t" style={{ maxWidth: 460 }} value={preset} onChange={(e) => setPreset(e.target.value)}>{s.presets.map((p) => <option key={p.name} value={p.name}>{p.what}</option>)}</select><button className="b" disabled={t.busy} onClick={() => exp()}>Make the files</button></div>
			<Status t={t} />
			{blocked && <div className="stack"><div className="note bad">{blocked.text}</div><div className="row"><button className="b small" onClick={() => { location.hash = `#/p/${id}/storyboard`; }}>Go to the storyboard</button><button className="b small quiet" onClick={() => (blocked.retry === 'export' ? exp(true) : render(true))}>Make it anyway</button></div></div>}
		</div>
		{latest && <div className="panel"><h2>Latest render</h2><video src={latest.url} controls style={{ width: '100%', maxHeight: '70vh', borderRadius: 8, background: '#000' }} /></div>}
		<div className="panel">
			<h2>Downloads</h2>
			{s.renders.length + s.exports.length === 0 ? <div className="empty">Nothing rendered yet.</div> :
				<div className="files">{[...s.renders.map((f) => ({ ...f, from: 'render' })), ...s.exports.map((f) => ({ ...f, from: 'export' }))].map((f) => <div key={f.url} className="file">
					<span className="badge">{f.from}</span><b style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</b><span className="faint">{size(f.size)} · {when(f.at)}</span><a href={f.url} download={f.name.split('/').pop()}>Download</a>
				</div>)}</div>}
		</div>
	</>;
}

// ---------------------------------------------------------------- history
function HistoryStep({ s, reload, id }: StepProps) {
	const t = useTask();
	const back = (v: string) => t.go(`Bringing back version ${v}`, async () => { must(await run('restore', { project: id, version: v })); await reload(); return `Version ${v} is back. What was there before is kept as a version too.`; });
	return <div className="panel">
		<div className="stack" style={{ gap: 2 }}><h2>History</h2><p className="muted">Every change keeps the version before it. Bring any back; that too can be undone.</p></div>
		<Status t={t} />
		{s.versions.length === 0 ? <div className="empty">No versions yet: they start with the first change.</div> :
			<div className="files">{s.versions.map((v) => <div key={v.id} className="file"><b>{v.id}</b><span style={{ flex: 1 }}>{v.what}</span><span className="faint">{v.files.join(', ')} · {when(v.at)}</span><button className="b small" disabled={t.busy} onClick={() => back(v.id)}>Bring back</button></div>)}</div>}
	</div>;
}

// ---------------------------------------------------------------- the app
function Top({ children }: { children?: ReactNode }) {
	return <header className="top"><a className="mark" href="#/"><i />mgs studio</a>{children}<span className="grow" /><a className="faint" href="/v1" target="_blank">API</a></header>;
}
function App() {
	const [where, id, step] = useHash();
	if (where === 'p' && id) return <Project key={id} id={id} step={(STEPS.find(([k]) => k === step)?.[0] ?? 'brief') as Step} />;
	return <><Top /><Projects /></>;
}

const style = document.createElement('style');
style.textContent = CSS;
document.head.append(style);
createRoot(document.getElementById('app')!).render(<App />);
