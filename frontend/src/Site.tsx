import { Suspense, lazy, useEffect, useState } from 'react';
import Hero from './sections/Hero';
import Projects from './sections/Projects';
import Research from './sections/Research';
import Interests from './sections/Interests';
import Photography from './sections/Photography';
import Journey from './sections/Journey';
import EndSection from './sections/EndSection';
import Contact from './sections/Contact';
// Vista (World 2) is heavy — grass WebGL, Explorer, Aero CSS.
// Load it only when he actually enters it, not on first paint.
const World2 = lazy(() => import('./world/World2'));
import RockyChat from './win/RockyChat';
import XenoniteRocky from './components/XenoniteRocky';
import ProjectDetail from './sections/ProjectDetail';
import CurrentWork, { Toolkit, WorkDetail } from './sections/CurrentWork';
import { ALL_PROJECTS } from './content';

// WORLD 1 — dark editorial: hero behind glass → selected work →
// research → interests → photography → timeline → enter my world
// (Vista Aero desktop, World 2) → contact. Rocky companion in the
// right margin lane; chatbot bottom-right.

export default function Site() {
  const [world2, setWorld2] = useState(false);
  const [visit, setVisit] = useState(0);
  const [projectId, setProjectId] = useState<string | null>(() => {
    const m = window.location.hash.match(/^#\/project\/([a-z0-9-]+)$/);
    return m ? m[1] : null;
  });

  useEffect(() => {
    const onHash = () => {
      // #desktop opens the Vista desktop from any link on the page
      if (window.location.hash === '#desktop') {
        setWorld2(true);
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }
      const m = window.location.hash.match(/^#\/project\/([a-z0-9-]+)$/);
      setProjectId(m ? m[1] : null);
      if (!m && window.location.hash) {
        // plain section anchor, e.g. #work coming back from a detail page
        requestAnimationFrame(() =>
          document.querySelector(window.location.hash)?.scrollIntoView(),
        );
      }
    };
    window.addEventListener('hashchange', onHash);
    if (window.location.hash === '#desktop') onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (projectId && !world2) {
    return (
      <>
        {ALL_PROJECTS.some((p) => p.id === projectId && p.details.length) ? <WorkDetail id={projectId} /> : <ProjectDetail id={projectId} />}
        <RockyChat />
      </>
    );
  }

  return (
    <>
      <main data-testid="portfolio-site" className="editorial-section">
        <Hero />
        <CurrentWork />
        <Projects />
        <Research />
        <Interests />
        <Toolkit />
        <Photography />
        <Journey />
        <EndSection visit={visit} onReopen={() => setWorld2(true)} />
        <Contact />
      </main>
      {!world2 && <XenoniteRocky />}
      {!world2 && <RockyChat />}
      {world2 && (
        <Suspense fallback={null}>
          <World2
            onExit={() => {
              setWorld2(false);
              setVisit((v) => v + 1);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
