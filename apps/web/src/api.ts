// Talking to `mgs web`: the commands (the same ones agents use), jobs for the long ones, and the web app's own few routes.

export type Outcome =
	| { status: 'done' | 'problems'; code: 0 | 1; data: any; text: string }
	| { status: 'usage'; code: 2; problems: string[] }
	| { status: 'broke'; code: 3; error: string };

export interface Job { id: string; command: string; status: 'queued' | 'running' | 'finished'; progress: string | null; outcome: Outcome | null; created: string }

/** What went wrong, in a few lines, or null if nothing did. */
export function trouble(o: Outcome): string | null {
	if (o.status === 'usage') return o.problems.join('\n');
	if (o.status === 'broke') return o.error;
	return o.status === 'problems' ? o.text : null;
}

/** Runs a command. A long one becomes a job, followed here until it finishes; `progress` hears its lines. */
export async function run(name: string, input: object, progress?: (line: string) => void): Promise<Outcome> {
	const r = await fetch(`/v1/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
	const body = await r.json();
	if (r.status !== 202) return body as Outcome;
	for (;;) {
		await new Promise((ok) => setTimeout(ok, 1000));
		const job = (await (await fetch(`/v1/jobs/${body.job}`)).json()) as Job;
		if (job.status === 'finished') return job.outcome ?? { status: 'broke', code: 3, error: 'the job ended without an outcome' };
		progress?.(job.status === 'queued' ? 'waiting for the job before it' : (job.progress ?? 'working'));
	}
}

async function web<T>(path: string, init?: RequestInit): Promise<T> {
	const r = await fetch(`/web/${path}`, init);
	const body = await r.json();
	if (!r.ok) throw new Error(body.error ?? `${r.status}`);
	return body as T;
}

export interface Shot { id: string; type: string; beats: number; [field: string]: any }
export interface VideoJson { spec: number; title: string; formats?: string[]; music?: { bpm?: number }; shots: Shot[]; [field: string]: any }
export interface Brand { name: string; logo: string; colours: { primary: string; accent: string; ink: string; paper: string }; fonts?: { display?: string; body?: string } }
export interface ScreenCard { name: string; kind: 'capture' | 'html' | 'upload'; picture: string | null; width: number | null; height: number | null; regions: { name: string; group?: string }[] }
export interface Region { name: string; group?: string; x: number; y: number; w: number; h: number }
export interface FileCard { name: string; url: string; size: number; at: string }
export interface Version { id: string; at: string; what: string; files: string[] }
export interface State {
	id: string; dir: string; title: string;
	brief: string | null;
	brand: Brand | null; brandNotes: string[]; logo: string | null;
	video: VideoJson | null; videoProblem: string | null;
	screens: ScreenCard[];
	frames: Record<string, { url: string; stale: boolean }>; sheet: string | null;
	renders: FileCard[]; exports: FileCard[];
	versions: Version[];
	props: string[];
	presets: { name: string; what: string; format: string }[];
	fonts: string[];
	model: { url: string; up: boolean; vision: boolean };
}
export interface ProjectCard { id: string; title: string; updated: string; shots: number; versions: number; sheet: string | null }

export const api = {
	projects: () => web<{ projects: ProjectCard[] }>('projects'),
	state: (id: string) => web<State>(`projects/${id}`),
	upload: (id: string, kind: 'logo' | 'screenshot' | 'clip', file: File, extra: Record<string, string> = {}) =>
		web<{ path: string; name: string; width?: number; height?: number }>(`projects/${id}/upload?${new URLSearchParams({ kind, file: file.name, ...extra })}`, { method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' } }),
	findRegions: (id: string, upload: string) => web<{ regions: Region[]; notes: string[] }>(`projects/${id}/regions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ upload }) }),
	saveScreen: (id: string, s: { name: string; upload: string; width: number; height: number; regions: Region[]; replace?: boolean }) =>
		web<{ screen: string; regions: string[]; notes: string[] }>(`projects/${id}/screen`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) }),
	preview: (id: string, format?: string) => web<{ url: string; format: string; seconds: number }>(`projects/${id}/preview`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format }) }),
};
