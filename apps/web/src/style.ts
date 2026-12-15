// The web app's look: quiet greys, one violet for what to do next, and the work (frames, videos) as the colour on the page.
export const CSS = `
:root { --ink: #17161c; --soft: #5d5b66; --faint: #9a98a3; --line: #e6e4ec; --wash: #f6f5f9; --paper: #fff; --go: #5b3df5; --go-wash: #efebff; --bad: #c4314b; --bad-wash: #fdecef; --ok: #1f8a5b; --ok-wash: #e7f6ee; --warn: #9a6400; --warn-wash: #fff4dc; --r: 10px; }
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--wash); color: var(--ink); font: 14px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
a { color: var(--go); text-decoration: none; }
a:hover { text-decoration: underline; }
h1, h2, h3 { margin: 0; letter-spacing: -0.01em; }
h1 { font-size: 22px; font-weight: 650; }
h2 { font-size: 17px; font-weight: 650; }
h3 { font-size: 14px; font-weight: 600; }
p { margin: 0; }
.muted { color: var(--soft); }
.faint { color: var(--faint); font-size: 12px; }
.top { height: 52px; display: flex; align-items: center; gap: 14px; padding: 0 22px; background: var(--paper); border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 5; }
.mark { font-weight: 700; letter-spacing: -0.02em; font-size: 16px; color: var(--ink); display: flex; align-items: center; gap: 8px; }
.mark i { width: 18px; height: 18px; border-radius: 5px; background: linear-gradient(135deg, #7a5cff, #3b1fd6); display: inline-block; }
.crumb { color: var(--faint); }
.grow { flex: 1; }
.page { max-width: 1180px; margin: 0 auto; padding: 28px 22px 80px; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; margin-top: 18px; }
.card { background: var(--paper); border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; }
.card.link { cursor: pointer; transition: border-color .15s, box-shadow .15s; }
.card.link:hover { border-color: #cfc8f5; box-shadow: 0 4px 18px #2a1a8a14; }
.card .thumb { aspect-ratio: 16/9; background: #ecebf1 center/cover no-repeat; border-bottom: 1px solid var(--line); display: grid; place-items: center; color: var(--faint); }
.card .body { padding: 12px 14px; display: grid; gap: 2px; }
.panel { background: var(--paper); border: 1px solid var(--line); border-radius: var(--r); padding: 18px 20px; display: grid; gap: 14px; }
.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.stack { display: grid; gap: 10px; }
.split { display: grid; grid-template-columns: 210px 1fr; gap: 24px; align-items: start; }
.steps { position: sticky; top: 76px; display: grid; gap: 2px; }
.steps button { all: unset; cursor: pointer; padding: 8px 12px; border-radius: 8px; display: flex; gap: 10px; align-items: center; color: var(--soft); }
.steps button:hover { background: #ecebf3; }
.steps button.on { background: var(--paper); color: var(--ink); font-weight: 600; box-shadow: 0 1px 0 var(--line), 0 0 0 1px var(--line); }
.steps .n { width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid #cfcdd6; font-size: 11px; display: grid; place-items: center; color: var(--faint); flex: none; }
.steps .n.done { background: var(--ok); border-color: var(--ok); color: #fff; }
button.b { font: inherit; border: 1px solid var(--line); background: var(--paper); color: var(--ink); padding: 7px 14px; border-radius: 8px; cursor: pointer; font-weight: 550; white-space: nowrap; }
button.b:hover:not(:disabled) { border-color: #c9c6d4; background: #fbfaff; }
button.b.go { background: var(--go); border-color: var(--go); color: #fff; }
button.b.go:hover:not(:disabled) { background: #4a2ee0; }
button.b.small { padding: 3px 9px; font-size: 12px; }
button.b.quiet { border-color: transparent; background: transparent; color: var(--soft); }
button.b.quiet:hover:not(:disabled) { background: #f0eff5; }
button.b:disabled { opacity: .5; cursor: default; }
input.t, textarea.t, select.t { font: inherit; border: 1px solid var(--line); border-radius: 8px; padding: 7px 10px; background: var(--paper); color: var(--ink); width: 100%; }
input.t:focus, textarea.t:focus, select.t:focus { outline: 2px solid #cbbfff; border-color: #a996ff; }
textarea.t { min-height: 260px; resize: vertical; line-height: 1.55; }
label.f { display: grid; gap: 4px; font-size: 12px; color: var(--soft); font-weight: 550; }
.note { border-radius: 8px; padding: 9px 12px; font-size: 13px; white-space: pre-wrap; }
.note.bad { background: var(--bad-wash); color: var(--bad); }
.note.ok { background: var(--ok-wash); color: var(--ok); }
.note.warn { background: var(--warn-wash); color: var(--warn); }
.note.info { background: var(--go-wash); color: #3a22b8; }
.busy { display: flex; gap: 10px; align-items: center; color: var(--soft); font-size: 13px; }
.spin { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #d9d3ff; border-top-color: var(--go); animation: spin .8s linear infinite; flex: none; }
@keyframes spin { to { transform: rotate(360deg); } }
.swatch { display: grid; gap: 6px; }
.swatch input[type=color] { width: 100%; height: 44px; border: 1px solid var(--line); border-radius: 8px; padding: 2px; background: var(--paper); cursor: pointer; }
.logo { height: 64px; max-width: 200px; object-fit: contain; background: repeating-conic-gradient(#f1f0f5 0 25%, #fff 0 50%) 0 0/14px 14px; border: 1px solid var(--line); border-radius: 8px; padding: 6px; }
.shots { display: grid; gap: 12px; }
.shot { display: grid; grid-template-columns: 300px 1fr; gap: 16px; background: var(--paper); border: 1px solid var(--line); border-radius: var(--r); padding: 12px; }
.shot.tall { grid-template-columns: 150px 1fr; }
.shot .head { gap: 6px; }
.shot .tools { flex-wrap: nowrap; margin-left: auto; }
.shot .head .faint { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.frame { width: 100%; border-radius: 6px; background: #ecebf1; display: block; aspect-ratio: 16/9; object-fit: cover; }
.shot.tall .frame { aspect-ratio: 9/16; }
.frame.stale { opacity: .45; }
.badge { font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 99px; background: #efeef4; color: var(--soft); }
.badge.d3 { background: #1d1b26; color: #fff; }
.mini { display: flex; gap: 4px; align-items: center; }
.files { display: grid; gap: 6px; }
.file { display: flex; gap: 12px; align-items: center; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--paper); }
.screens { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.shotboard { position: relative; user-select: none; }
.shotboard img { width: 100%; display: block; border-radius: 6px; }
.box { position: absolute; border: 2px solid #6b4eff; background: #6b4eff22; border-radius: 3px; }
.box.on { border-color: #ff8a00; background: #ff8a0026; }
.box span { position: absolute; left: -2px; top: -20px; background: #6b4eff; color: #fff; font-size: 11px; padding: 1px 6px; border-radius: 4px; white-space: nowrap; }
.box.on span { background: #ff8a00; }
iframe.player { width: 100%; aspect-ratio: 16/9; border: 0; border-radius: var(--r); background: #101014; }
iframe.player.tall { aspect-ratio: 9/16; max-height: 78vh; width: auto; margin: 0 auto; display: block; }
.empty { padding: 30px; text-align: center; color: var(--soft); border: 1.5px dashed #d8d6e0; border-radius: var(--r); background: #fbfbfd; }
.lines { display: grid; gap: 6px; }
hr { border: 0; border-top: 1px solid var(--line); margin: 4px 0; width: 100%; }
`;
