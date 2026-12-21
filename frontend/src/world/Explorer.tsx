import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, ArrowUp, LayoutGrid, List, Image as ImageIcon, Play, Search } from 'lucide-react';
import { useWinMgr } from './WinManager';
import { FS_ROOT, findNode, pathTo, imagesOf, type FSNode } from './fs';
import { AppIcon } from '../win/icons';
import { StatusBadge, MonoLabel, Chip } from '../win/ui';
import { PROJECTS } from '../data/projects';
import { RESEARCH } from '../data/research';
import { EXPERIMENTS } from '../data/experiments';
import PixelatorApp from '../sections/PixelatorApp';
import BottleSim from '../components/BottleSim';
import QKDDiagram from '../components/QKDDiagram';
import { ResumeApp, ContactApp } from './apps';

// ─────────────────────────────────────────────────────────────
// EXPLORER — a working file-system explorer: back / forward /
// up, breadcrumb, live search, view switcher, double-click to
// open, win7-style details pane.
// ─────────────────────────────────────────────────────────────

// Folder glyphs are distinct per folder type, from the KDE Oxygen
// set (LGPL-3.0-or-later; see public/icons/oxygen/CREDITS.md),
// mapped in win/icons.tsx. Invented glyphs there: rocky/pixelator/bottle only.

// real, data-backed detail note (no fabricated sizes/dates)
function detailNote(n: FSNode): string {
  if (n.type === 'folder' && n.children) return ` · ${n.children.length} ITEM${n.children.length === 1 ? '' : 'S'} INSIDE`;
  if (n.type === 'project' && n.projectId) {
    const p = PROJECTS.find((x) => x.id === n.projectId);
    return p ? ` · ${p.status.toUpperCase()}` : '';
  }
  if (n.type === 'research') return ' · ONGOING';
  if (n.type === 'app') return n.appId === 'resume' ? ' · LIVE DOCUMENT' : ' · REAL LINKS';
  if (n.type === 'image') return ' · OPEN WITH PHOTO VIEWER';
  return '';
}

type View = 'icons' | 'details' | 'thumbs';

export default function Explorer({ startNodeId }: { startNodeId: string }) {
  const mgrRaw = useWinMgr();
  // Window body night mode is an invert filter; render Explorer in day
  // palette so inversion yields readable night colours (no double-dark).
  const mgr = { ...mgrRaw, night: false };
  const [stack, setStack] = useState<string[]>([startNodeId]);
  const [idx, setIdx] = useState(0);
  const [view, setView] = useState<View>(startNodeId === 'pictures' ? 'thumbs' : 'icons');
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const node = findNode(FS_ROOT, stack[idx]) ?? FS_ROOT;
  const path = pathTo(FS_ROOT, stack[idx]);
  const items = (node.children ?? []).filter((n) => n.name.toLowerCase().includes(q.trim().toLowerCase()));
  const sel = items.find((n) => n.id === selected) ?? null;

  const navigate = (id: string) => {
    const next = [...stack.slice(0, idx + 1), id];
    setStack(next);
    setIdx(next.length - 1);
    setSelected(null);
    setQ('');
  };

  const openNode = (n: FSNode) => {
    if (n.type === 'folder') return navigate(n.id);
    if (n.type === 'app')
      return n.appId === 'resume'
        ? mgr.open({ id: 'resume', title: 'CV — Himesh Soni', icon: 'resume', w: 680, h: 600, render: () => <ResumeApp /> })
        : mgr.open({ id: 'contact-app', title: 'Contact', icon: 'contact', w: 620, h: 560, render: () => <ContactApp /> });
    if (n.type === 'project') {
      const p = PROJECTS.find((x) => x.id === n.projectId)!;
      return mgr.open({
        id: `app-${n.projectId}`,
        title: p.title,
        icon: p.special === 'pixelator' ? 'pixelator' : 'file',
        w: 640,
        h: 540,
        render: () => <ProjectFileApp projectId={n.projectId!} />,
      });
    }
    if (n.type === 'research')
      return mgr.open({ id: 'research-lab', title: 'Research Lab', icon: 'research', w: 800, h: 570, render: () => <ResearchLab initialId={n.researchId} /> });
    if (n.type === 'experiment')
      return mgr.open({
        id: `exp-${n.experimentId}`,
        title: n.name,
        icon: n.experimentId === 'pixelator' ? 'pixelator' : n.experimentId === 'water-bottle-simulation' ? 'bottle' : 'file',
        w: n.experimentId === 'water-bottle-simulation' ? 540 : n.experimentId === 'pixelator' ? 760 : 560,
        h: n.experimentId === 'water-bottle-simulation' ? 660 : n.experimentId === 'pixelator' ? 640 : 480,
        render: () => <ExperimentApp experimentId={n.experimentId!} />,
      });
    if (n.type === 'image') {
      const imgs = imagesOf(node);
      const start = Math.max(imgs.findIndex((x) => x.id === n.id), 0);
      return mgr.open({ id: 'photo-viewer', title: 'Windows Photo Viewer', icon: 'pictures', w: 820, h: 620, render: () => <PhotoViewerApp images={imgs} startIdx={start} /> });
    }
  };

  const FOLDER_ICONS: Record<string, Parameters<typeof AppIcon>[0]['name']> = {
    computer: 'computer',
    built: 'folder-development',
    investigating: 'research',
    experiments: 'experiments',
    pictures: 'pictures',
    photography: 'pictures',
    film: 'folder-video',
    music: 'music',
    'ai-ml': 'folder-activities',
    software: 'folder-development',
    'hardware-simulation': 'engineering',
    creative: 'graphics',
  };
  const iconFor = (n: FSNode) =>
    n.type === 'folder'
      ? (FOLDER_ICONS[n.id] ?? 'folder')
      : n.appId === 'contact'
        ? 'contact'
        : n.appId === 'resume'
          ? 'resume'
          : n.kind === 'Application'
            ? 'pixelator'
            : n.type === 'research'
              ? 'research'
              : n.type === 'experiment'
                ? 'experiments'
                : n.kind === 'Simulation'
                  ? 'bottle'
                  : n.type === 'image'
                    ? 'pictures'
                    : 'document';

  return (
    <div className="aero-explorer flex h-full flex-col" data-testid={`explorer-${startNodeId}`}>
      {/* nav bar */}
      <div className="aero-explorer-nav flex items-center gap-1.5 px-2.5 py-2">
        <NavBtn label="Back" testid={`explorer-back-${startNodeId}`} disabled={idx === 0} onClick={() => setIdx(idx - 1)} night={mgr.night}>
          <ArrowLeft className="h-4 w-4" />
        </NavBtn>
        <NavBtn label="Forward" testid={`explorer-forward-${startNodeId}`} disabled={idx >= stack.length - 1} onClick={() => setIdx(idx + 1)} night={mgr.night}>
          <ArrowRight className="h-4 w-4" />
        </NavBtn>
        <NavBtn
          label="Up one level"
          testid={`explorer-up-${startNodeId}`}
          disabled={path.length <= 2}
          onClick={() => {
            const parent = path[path.length - 2];
            if (parent) navigate(parent.id);
          }}
          night={mgr.night}
        >
          <ArrowUp className="h-4 w-4" />
        </NavBtn>
        <div className={`aero-addressbar ml-2 flex h-8 min-w-0 flex-1 items-center gap-1.5 px-2.5 ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#173A5E]'}`}>
          <AppIcon name={iconFor(node)} className="h-4 w-4 shrink-0" />
          <span className="flex min-w-0 items-center gap-0.5 truncate text-[12px]">
            {path.map((seg, i) => (
              <span key={seg.id} className="flex shrink-0 items-center gap-0.5">
                {i > 0 && <span className="opacity-45">›</span>}
                <button
                  type="button"
                  data-testid={`explorer-crumb-${seg.id}`}
                  onClick={() => seg.id !== node.id && navigate(seg.id)}
                  className={`rounded px-1 py-0.5 hover:bg-[#D6ECFC] hover:text-[#0E4E86] ${i === path.length - 1 ? 'font-semibold' : 'font-medium opacity-80'}`}
                >
                  {seg.name}
                </button>
              </span>
            ))}
          </span>
        </div>
        {/* search — win7 style, filters the current folder live */}
        <div className="aero-addressbar flex h-8 w-24 shrink-0 items-center gap-1.5 px-2 sm:w-36">
          <Search className={`h-3.5 w-3.5 shrink-0 ${mgr.night ? 'text-[#6E93B5]' : 'text-[#7FA5C4]'}`} />
          <input
            data-testid={`explorer-search-${startNodeId}`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            aria-label="Search this folder"
            className={`w-full bg-transparent text-[11.5px] outline-none ${mgr.night ? 'text-[#D8EAF8] placeholder:text-[#6E93B5]' : 'text-[#173A5E] placeholder:text-[#7FA5C4]'}`}
          />
        </div>
        <div className="flex items-center gap-1">
          <ViewBtn active={view === 'icons'} onClick={() => setView('icons')} label="Icons view" night={mgr.night}>
            <LayoutGrid className="h-3.5 w-3.5" />
          </ViewBtn>
          <ViewBtn active={view === 'details'} onClick={() => setView('details')} label="Details view" night={mgr.night}>
            <List className="h-3.5 w-3.5" />
          </ViewBtn>
          <ViewBtn active={view === 'thumbs'} onClick={() => setView('thumbs')} label="Thumbnails view" night={mgr.night}>
            <ImageIcon className="h-3.5 w-3.5" />
          </ViewBtn>
        </div>
      </div>

      {/* command bar */}
      <div className={`aero-commandbar flex items-center gap-4 px-3.5 py-1.5 text-[11.5px] font-medium ${mgr.night ? 'text-[#BBDFF7]' : 'text-[#1E5B96]'}`}>
        <span>{node.name}</span>
        <span className="opacity-60">{items.length} item{items.length === 1 ? '' : 's'}</span>
        <span className="ml-auto hidden capitalize opacity-60 sm:inline">{view} view</span>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Vista navigation pane — Favorite Links */}
        <aside className="aero-navpane hidden w-[168px] shrink-0 flex-col gap-0.5 overflow-y-auto p-2.5 sm:flex" data-testid={`explorer-navpane-${startNodeId}`}>
          <p className={`px-1.5 pb-1.5 text-[11px] font-bold ${mgr.night ? 'text-[#9FDBFA]' : 'text-[#1668B8]'}`}>Favorite Links</p>
          {([
            ['computer', 'Computer', 'computer'],
            ['built', 'Projects', 'folder-development'],
            ['investigating', 'Research', 'research'],
            ['experiments', 'Experiments', 'experiments'],
            ['pictures', 'Pictures', 'pictures'],
            ['music', 'Music', 'music'],
          ] as const).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              data-testid={`explorer-nav-${id}`}
              onClick={() => navigate(id)}
              className={`aero-navpane-item flex items-center gap-2 px-2 py-1.5 text-left text-[12px] font-medium ${
                stack[idx] === id ? 'is-current' : ''
              } ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#234E78]'}`}
            >
              <AppIcon name={icon} className="h-5 w-5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
          <p className={`mt-auto px-1.5 pt-3 font-mono text-[8px] tracking-[0.18em] ${mgr.night ? 'text-[#6E93B5]' : 'text-[#7FA5C4]'}`}>
            HIMESH OS · AERO
          </p>
          <a
            href={`${process.env.PUBLIC_URL || ''}/icons/oxygen/CREDITS.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-1.5 pt-1 text-[9px] font-medium text-[#7FA5C4] underline-offset-2 hover:underline"
          >
            Icons: KDE Oxygen (LGPL)
          </a>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
      {/* items */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {items.length === 0 && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className={`text-[14px] font-medium ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#3D6285]'}`}>This folder is empty.</p>
              <p className="mt-1 font-mono text-[9px] tracking-[0.25em] text-[#7FA5C4]">NO TRACK LOADED — [ADD MUSIC]</p>
              <button
                data-testid="explorer-open-media-player"
                onClick={() => mgr.open({ id: 'media-player', title: 'Himesh Media Player', icon: 'media', w: 580, h: 460, render: () => <MediaPlayerApp /> })}
                className="gloss-btn mt-5 flex items-center gap-2 px-5 py-2 text-[12px] font-medium text-white"
              >
                <Play className="h-3.5 w-3.5" /> Open Media Player
              </button>
            </div>
          </div>
        )}

        {items.length > 0 && view !== 'details' && (
          <div className={`grid gap-2.5 ${view === 'thumbs' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5'}`}>
            {items.map((n) => (
              <button
                key={n.id}
                data-testid={`explorer-item-${n.id}`}
                onClick={() => {
                  // touch devices have no double-click
                  if (window.innerWidth < 768) openNode(n);
                  else setSelected(n.id);
                }}
                onDoubleClick={() => openNode(n)}
                className={`aero-folder-item group flex flex-col items-center gap-1.5 p-3 text-center ${selected === n.id ? 'is-selected' : ''}`}
              >
                {n.type === 'image' && n.src ? (
                  <img src={n.src} alt={n.alt} loading="lazy" className={`w-full rounded-md object-cover shadow-sm ${view === 'thumbs' ? 'aspect-[4/3]' : 'aspect-square'}`} />
                ) : (
                  <AppIcon name={iconFor(n)} className={view === 'thumbs' ? 'h-20 w-20' : 'h-14 w-14'} />
                )}
                <span className={`line-clamp-2 text-[11.5px] font-medium leading-tight ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#25384C]'}`}>{n.name}</span>
                <span className="font-mono text-[8px] tracking-[0.15em] text-[#7FA5C4]">{(n.kind ?? 'Folder').toUpperCase()}</span>
              </button>
            ))}
          </div>
        )}

        {items.length > 0 && view === 'details' && (
          <div className="overflow-hidden rounded-lg border border-[#CFE3F4]" data-testid={`explorer-details-${startNodeId}`}>
            <table className="w-full text-left text-[12px]">
              <thead className={mgr.night ? 'bg-[#0E2238]/80 text-[#9FDBFA]' : 'bg-[#D6ECFC]/80 text-[#33608A]'}>
                <tr>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Type</th>
                </tr>
              </thead>
              <tbody>
                {items.map((n) => (
                  <tr
                    key={n.id}
                    data-testid={`explorer-row-${n.id}`}
                    onClick={() => setSelected(n.id)}
                    onDoubleClick={() => openNode(n)}
                    className={`cursor-default ${selected === n.id ? (mgr.night ? 'bg-[#67C3EA]/15' : 'bg-[#D6ECFC]/90') : mgr.night ? 'hover:bg-white/5' : 'hover:bg-[#EAF4FD]'}`}
                  >
                    <td className={`px-3 py-2 font-medium ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#25384C]'}`}>
                      <span className="flex items-center gap-2">
                        <AppIcon name={iconFor(n)} className="h-5 w-5" />
                        {n.name}
                      </span>
                    </td>
                    <td className={`px-3 py-2 font-mono text-[10px] ${mgr.night ? 'text-[#6E93B5]' : 'text-[#7FA5C4]'}`}>{(n.kind ?? 'Folder').toUpperCase()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* details pane — win7 style, real data only */}
      <div
        className="aero-details-pane shrink-0 px-3 py-2"
        data-testid={`explorer-details-pane-${startNodeId}`}
      >
        {sel ? (
          <div className="flex items-center gap-3">
            {sel.type === 'image' && sel.src ? (
              <img src={sel.src} alt="" className="h-10 w-10 rounded-md object-cover" />
            ) : (
              <AppIcon name={iconFor(sel)} className="h-10 w-10" />
            )}
            <div className="min-w-0">
              <p className={`truncate text-[12.5px] font-semibold ${mgr.night ? 'text-[#D8EAF8]' : 'text-[#173A5E]'}`}>{sel.name}</p>
              <p className={`truncate font-mono text-[9px] tracking-[0.18em] ${mgr.night ? 'text-[#6E93B5]' : 'text-[#7FA5C4]'}`}>
                {(sel.kind ?? 'FOLDER').toUpperCase()}
                {detailNote(sel)}
              </p>
            </div>
          </div>
        ) : (
          <p className={`font-mono text-[9px] tracking-[0.2em] ${mgr.night ? 'text-[#6E93B5]' : 'text-[#7FA5C4]'}`}>
            SELECT_AN_ITEM_TO_SEE_DETAILS
          </p>
        )}
      </div>

      {/* status bar */}
      <div className="aero-statusbar flex items-center justify-between px-3 py-1.5 font-mono text-[9px] tracking-[0.2em]">
        <span>{items.length} ITEM{items.length === 1 ? '' : 'S'}{q.trim() ? ' (FILTERED)' : ''}</span>
        <span>DOUBLE-CLICK TO OPEN</span>
      </div>
        </div>
      </div>
    </div>
  );
}

function NavBtn({ children, label, testid, disabled, onClick }: { children: React.ReactNode; label: string; testid: string; disabled?: boolean; onClick: () => void; night: boolean }) {
  return (
    <button
      data-testid={testid}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="aero-nav-btn grid h-9 w-9 shrink-0 place-items-center active:scale-90"
    >
      {children}
    </button>
  );
}

function ViewBtn({ children, active, onClick, label, night }: { children: React.ReactNode; active: boolean; onClick: () => void; label: string; night: boolean }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-md border transition-all active:scale-95 ${
        active
          ? 'border-[#5FB8F2] bg-[#D6ECFC] text-[#1668B8]'
          : night
            ? 'border-[#67C3EA]/25 bg-[#16304F]/80 text-[#BBDFF7]'
            : 'border-[#B7D5EC] bg-white/80 text-[#33608A]'
      }`}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// WORLD 2 APPLICATIONS
// ─────────────────────────────────────────────────────────────

export function ProjectDetailVista({ projectId }: { projectId: string }) {
  const mgr = useWinMgr();
  const p = PROJECTS.find((x) => x.id === projectId);
  if (!p) return <div className="p-6 text-[13px] text-[#5B84A8]">File not found.</div>;
  const idx = PROJECTS.findIndex((x) => x.id === p.id);
  const next = PROJECTS[(idx + 1) % PROJECTS.length];
  const openNext = () =>
    mgr.open({
      id: `project-detail-${next.id}`,
      title: `${next.title} — Details`,
      icon: next.special === 'pixelator' ? 'pixelator' : 'file',
      w: 760,
      h: 620,
      render: () => <ProjectDetailVista projectId={next.id} />,
    });
  return (
    <div className="h-full overflow-y-auto bg-white/85 p-6 text-[#25384C]" data-testid={`vista-project-detail-${p.id}`}>
      <div className="mx-auto max-w-[65ch]">
        <div className="flex items-start gap-4">
          <AppIcon name={p.special === 'pixelator' ? 'pixelator' : 'file'} className="h-16 w-16 shrink-0" />
          <div className="min-w-0">
            <MonoLabel>{p.category.toUpperCase()}</MonoLabel>
            <h2 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#173A5E]">{p.title}</h2>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#4E7BA3]">{p.summary ?? p.description}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <StatusBadge status={p.status} />
          {p.special === 'pixelator' && (
            <button
              data-testid="vista-open-pixelator"
              onClick={() => mgr.open({ id: 'pixelator-app', title: 'Pixelator', icon: 'pixelator', w: 760, h: 640, render: () => <PixelatorApp /> })}
              className="gloss-btn min-h-[44px] px-5 py-2 text-[12px] font-medium text-white"
            >
              Open Pixelator
            </button>
          )}
          {p.github && (
            <a href={p.github} target="_blank" rel="noopener noreferrer" data-testid={`vista-github-${p.id}`} className="inline-flex min-h-[44px] items-center rounded-full border border-[#9CC8E8] bg-white/80 px-5 py-2 text-[12px] font-medium text-[#173A5E] hover:bg-white">
              Code on GitHub ↗
            </a>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 text-[12.5px] leading-[1.6]">
          {[
            ['Status', p.status],
            ['Area', p.category],
            ['Main challenge', p.challenge ?? '—'],
            ['Outcome so far', p.outcome ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[#CFE3F4] bg-[#F0F7FE] p-3">
              <MonoLabel>{k.toUpperCase()}</MonoLabel>
              <p className="mt-1 text-[#2E5A82]">{v}</p>
            </div>
          ))}
        </div>

        <section className="mt-7 space-y-4 text-[14px] leading-[1.6] text-[#3D6285]">
          <p><strong className="text-[#173A5E]">What it is.</strong> {p.description}</p>
          {p.challenge && <p><strong className="text-[#173A5E]">Why I built it.</strong> {p.challenge}</p>}
          {(p.how ?? []).length > 0 && (
            <div>
              <strong className="text-[#173A5E]">How it works.</strong>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                {(p.how ?? []).map((step) => <li key={step}>{step}</li>)}
              </ol>
            </div>
          )}
          <p><strong className="text-[#173A5E]">Honest status.</strong> {p.outcome ?? p.description}</p>
          {p.limitation && <p className="border-l-2 border-[#5FB8F2] pl-4">{p.limitation}</p>}
        </section>

        {p.technologies.length > 0 && (
          <div className="mt-6">
            <MonoLabel>{p.status === 'ONGOING' ? 'TOPICS' : 'TECHNOLOGIES'}</MonoLabel>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {p.technologies.map((t) => <Chip key={t}>{t}</Chip>)}
            </div>
          </div>
        )}

        <button
          data-testid="vista-next-project"
          onClick={openNext}
          className="mt-8 flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#9CC8E8] bg-[#F0F7FE] px-5 py-4 text-left hover:bg-white"
        >
          <span>
            <span className="block font-mono text-[9px] tracking-[0.25em] text-[#7FA5C4]">NEXT PROJECT</span>
            <span className="mt-1 block text-[16px] font-bold text-[#173A5E]">{next.title}</span>
          </span>
          <span aria-hidden="true" className="text-[#1668B8]">→</span>
        </button>
      </div>
    </div>
  );
}

export function ProjectFileApp({ projectId }: { projectId: string }) {
  const mgr = useWinMgr();
  const p = PROJECTS.find((x) => x.id === projectId);
  if (!p) return <div className="p-6 text-[13px] text-[#5B84A8]">File not found.</div>;
  const openDetail = () =>
    mgr.open({
      id: `project-detail-${p.id}`,
      title: `${p.title} — Details`,
      icon: p.special === 'pixelator' ? 'pixelator' : 'file',
      w: 760,
      h: 620,
      render: () => <ProjectDetailVista projectId={p.id} />,
    });
  return (
    <div className="p-6" data-testid="app-project-file">
      <div className="flex items-start gap-4">
        <AppIcon name={p.special === 'pixelator' ? 'pixelator' : 'file'} className="h-14 w-14 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold tracking-tight text-[#173A5E]">{p.title}</h2>
          <p className="text-[12.5px] leading-relaxed text-[#4E7BA3]">{p.description}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <StatusBadge status={p.status} />
        <MonoLabel>{p.category.toUpperCase()}</MonoLabel>
      </div>
      {p.technologies.length > 0 && (
        <div className="mt-5">
          <MonoLabel>{p.status === 'ONGOING' ? 'TOPICS' : 'TECHNOLOGIES'}</MonoLabel>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {p.technologies.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#D3E4F4] pt-4">
        <button
          data-testid={`open-project-${p.id}`}
          onClick={openDetail}
          className="gloss-btn min-h-[44px] px-5 py-2 text-[12px] font-medium text-white"
        >
          Read details
        </button>
        {p.github && (
          <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-full border border-[#9CC8E8] bg-white/80 px-5 py-2 text-[12px] font-medium text-[#173A5E] transition-all hover:bg-white active:scale-95" data-testid={`github-${p.id}`}>
            Code on GitHub ↗
          </a>
        )}
        {!p.github && (
          <span className="font-mono text-[9px] tracking-[0.2em] text-[#7FA5C4]">
            {p.status === 'PRIVATE' ? 'PRIVATE — NO PUBLIC LINK' : 'NO PUBLIC CODE LINK'}
          </span>
        )}
      </div>
    </div>
  );
}

export function ResearchLab({ initialId }: { initialId?: string }) {
  const mgr = useWinMgr();
  const [activeId, setActiveId] = useState(initialId ?? RESEARCH[0].id);
  const entry = RESEARCH.find((r) => r.id === activeId) ?? RESEARCH[0];
  return (
    <div className="flex h-full" data-testid="app-research-lab">
      <aside className={`w-[210px] shrink-0 overflow-y-auto border-r p-3 ${mgr.night ? 'border-[#67C3EA]/20 bg-[#0E2238]/60' : 'border-[#CFE3F4] bg-gradient-to-b from-[#F0F7FE] to-[#E4F1FC]'}`}>
        <MonoLabel>RESEARCH DOCS</MonoLabel>
        <div className="mt-3 space-y-1">
          {RESEARCH.map((r) => (
            <button
              key={r.id}
              data-testid={`research-doc-${r.id}`}
              onClick={() => setActiveId(r.id)}
              className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11.5px] font-medium leading-snug transition-all ${
                r.id === activeId
                  ? mgr.night
                    ? 'border-[#67C3EA]/50 bg-[#67C3EA]/15 text-[#D8EAF8]'
                    : 'border-[#5FB8F2] bg-[#D6ECFC] text-[#173A5E]'
                  : mgr.night
                    ? 'border-transparent text-[#BBDFF7] hover:bg-white/5'
                    : 'border-transparent text-[#33608A] hover:bg-white/70'
              }`}
            >
              <AppIcon name="research" className="mt-0.5 h-4 w-4 shrink-0" />
              {r.title}
            </button>
          ))}
        </div>
      </aside>
      <div className="min-w-0 flex-1 overflow-y-auto p-5">
        <StatusBadge status={entry.status} />
        <h2 className="mt-3 text-[16.5px] font-bold leading-snug text-[#173A5E]">{entry.title}</h2>
        <div className="mt-4 rounded-xl border border-[#A9CBE8] bg-white/70 p-3.5">
          <MonoLabel>RESEARCH QUESTION</MonoLabel>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#2E5A82]">{entry.researchQuestion}</p>
        </div>
        <p className="mt-4 text-[12.5px] leading-relaxed text-[#3D6285]">{entry.description}</p>
        <div className="mt-4">
          <MonoLabel>TOPICS</MonoLabel>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entry.topics.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        </div>
        {entry.visual === 'qkd' && (
          <div className="mt-4 overflow-hidden rounded-xl">
            <QKDDiagram />
          </div>
        )}
        {entry.notes && (
          <div className="mt-4 border-t border-[#D3E4F4] pt-3">
            <MonoLabel>NOTES</MonoLabel>
            <ul className="mt-2 space-y-1.5">
              {entry.notes.map((n) => (
                <li key={n} className="flex gap-2 text-[12px] leading-relaxed text-[#5B84A8]">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#5FB8F2]" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-4 font-mono text-[8.5px] tracking-[0.22em] text-[#7FA5C4]">ONGOING — NO FINAL RESULT YET</p>
      </div>
    </div>
  );
}

export function ExperimentApp({ experimentId }: { experimentId: string }) {
  const e = EXPERIMENTS.find((x) => x.id === experimentId);
  if (!e) return <div className="p-6 text-[13px] text-[#5B84A8]">Not found.</div>;
  if (e.opens === 'pixelator')
    return (
      <div className="p-4">
        <PixelatorApp />
      </div>
    );
  if (e.opens === 'bottle')
    return (
      <div className="p-4">
        <BottleSim />
      </div>
    );
  return (
    <div className="p-6" data-testid="app-experiment">
      <StatusBadge status={e.status} />
      <h2 className="mt-3 text-[17px] font-bold text-[#173A5E]">{e.title}</h2>
      <p className="mt-1 font-mono text-[9px] tracking-[0.24em] text-[#4E7BA3]">{e.type.toUpperCase()}</p>
      <p className="mt-4 text-[13px] leading-relaxed text-[#3D6285]">{e.description}</p>
      <p className="mt-6 font-mono text-[8.5px] tracking-[0.22em] text-[#7FA5C4]">SMALL EXPERIMENT</p>
    </div>
  );
}

export function PhotoViewerApp({ images, startIdx }: { images: FSNode[]; startIdx: number }) {
  const [i, setI] = useState(startIdx);
  const [zoom, setZoom] = useState(1);
  const [full, setFull] = useState(false);
  const img = images[i];
  const step = (d: number) => {
    setI((v) => (v + d + images.length) % images.length);
    setZoom(1);
  };
  return (
    <div className={`flex h-full flex-col ${full ? 'fixed inset-0 z-[220] bg-[#04121E]/95 p-4' : ''}`} data-testid="app-photo-viewer">
      <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-3">
        {img?.src ? (
          <img
            src={img.src}
            alt={img.alt}
            className="max-h-full w-auto rounded-lg border border-white/50 object-contain shadow-2xl transition-transform duration-300"
            style={{ transform: `scale(${zoom})` }}
          />
        ) : (
          <p className="text-[13px] text-[#5B84A8]">No photograph loaded.</p>
        )}
      </div>
      <div className="flex items-center justify-center gap-3 border-t border-[#D3E4F4] bg-white/40 py-2.5">
        <button data-testid="viewer-prev" onClick={() => step(-1)} aria-label="Previous photo" className="viewer-btn">
          ‹
        </button>
        <button data-testid="viewer-zoom-out" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} aria-label="Zoom out" className="viewer-btn text-[13px] font-bold">
          −
        </button>
        <button data-testid="viewer-fit" onClick={() => setZoom(1)} aria-label="Fit photo" className="viewer-btn text-[9px] font-bold">
          FIT
        </button>
        <button data-testid="viewer-zoom-in" onClick={() => setZoom((z) => Math.min(3, z + 0.5))} aria-label="Zoom in" className="viewer-btn text-[13px] font-bold">
          +
        </button>
        <button data-testid="viewer-fullscreen" onClick={() => setFull((f) => !f)} aria-label="Fullscreen" className="viewer-btn text-[12px]">
          ⛶
        </button>
        <button data-testid="viewer-next" onClick={() => step(1)} aria-label="Next photo" className="viewer-btn">
          ›
        </button>
        <span className="ml-3 font-mono text-[9px] tracking-[0.2em] text-[#7FA5C4]">
          {i + 1}/{images.length} · {img?.name}
        </span>
      </div>
    </div>
  );
}

export function MediaPlayerApp() {
  const nudge = () => toast('No track loaded — [ADD MUSIC]');
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#12283E]/97 to-[#0A1B2C]/97 text-white" data-testid="app-media-player">
      <div className="flex items-center gap-1 border-b border-white/12 px-3 py-2">
        {['Now Playing', 'Library', 'Queue'].map((t, i) => (
          <span key={t} className={`rounded-t-md px-3 py-1 text-[11px] ${i === 0 ? 'border border-b-0 border-white/25 bg-white/15 font-semibold' : 'text-white/50'}`}>
            {t}
          </span>
        ))}
      </div>
      <div className="grid flex-1 place-items-center p-6">
        <div className="text-center">
          <div className="relative mx-auto h-32 w-32">
            <div className="absolute inset-0 rounded-full border-4 border-white/20" style={{ background: 'radial-gradient(circle at 35% 30%, #3E6E9E, #173A5E 55%, #0A1B2C)' }} />
            <div className="absolute left-3 right-3 top-2.5 h-9 rounded-full bg-gradient-to-b from-white/35 to-transparent" aria-hidden="true" />
            <Play className="absolute inset-0 m-auto h-9 w-9 text-white/80" />
          </div>
          <p className="mt-5 text-[15px] font-semibold text-white/95">No track loaded</p>
          <p className="mt-1 text-[12px] text-white/50">[ADD MUSIC]</p>
          <p className="mt-3 font-mono text-[9px] tracking-[0.25em] text-white/40">—:— / —:—</p>
        </div>
      </div>
      <div className="border-t border-white/12 bg-black/25 px-4 py-3">
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-0 rounded-full bg-gradient-to-r from-[#38BDF8] to-[#F59E0B]" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="wmp-prev" onClick={nudge} aria-label="Previous" className="text-white/65 hover:text-white">⏮</button>
            <button
              data-testid="wmp-play"
              onClick={nudge}
              aria-label="Play"
              className="grid h-10 w-10 place-items-center rounded-full border-2 border-white/60 shadow-[0_0_16px_rgba(56,189,248,0.4)] transition-transform hover:scale-105 active:scale-95"
              style={{ background: 'radial-gradient(circle at 35% 30%, #7DD3FC, #0EA5E9 55%, #0B4A8F)' }}
            >
              <Play className="ml-0.5 h-4 w-4 text-white" />
            </button>
            <button data-testid="wmp-next" onClick={nudge} aria-label="Next" className="text-white/65 hover:text-white">⏭</button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-white/50">VOL</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <div className="h-full w-2/3 rounded-full bg-white/50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
