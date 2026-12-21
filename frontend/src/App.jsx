import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import Hero from './components/Hero';
import CoverLetter from './components/CoverLetter';
import AdminPanel from './components/AdminPanel';
import { Moon, Sun } from 'lucide-react';
import SerialLights from './components/SerialLights';
import DarknessOpening from './components/DarknessOpening';
import LetterbloomCanvasScene from './components/LetterbloomCanvasScene';
import SurpriseReveal from './components/SurpriseReveal';
import FinalVideoReveal from './components/FinalVideoReveal';
import introTransitionVideo from './assets/intro-transition.mp4';
import { defaultSurprise, loadDraft } from './data/content';
import { isFirebaseConfigured } from './lib/firebase';
import { getSurpriseFromCloud } from './lib/surprises';

const ThemeToggle = ({ theme, toggleTheme }) => (
  <button
    onClick={toggleTheme}
    className="theme-toggle"
    aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
  >
    {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
  </button>
);

const BirthdayPage = () => {
  const { surpriseId } = useParams();
  const [scene, setScene] = useState('darkness');
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const introPreloadRef = useRef(null);

  const [surprise, setSurprise] = useState(() => {
    if (surpriseId) return null;
    try {
      return loadDraft() || defaultSurprise;
    } catch (error) {
      console.error('Could not load the saved surprise draft:', error);
      return defaultSurprise;
    }
  });
  const [loadState, setLoadState] = useState(() => {
    if (!surpriseId) return 'ready';
    return isFirebaseConfigured ? 'loading' : 'unconfigured';
  });

  useEffect(() => {
    if (!surpriseId || !isFirebaseConfigured) return undefined;

    let isCancelled = false;

    getSurpriseFromCloud(surpriseId)
      .then(remote => {
        if (isCancelled) return;
        if (!remote) {
          setLoadState('not-found');
          return;
        }
        setSurprise(remote);
        setLoadState('ready');
      })
      .catch(error => {
        if (isCancelled) return;
        console.error('Could not load shared surprise:', error);
        setLoadState('error');
      });

    return () => {
      isCancelled = true;
    };
  }, [surpriseId]);

  const homePath = surpriseId ? `/s/${surpriseId}` : '/';

  const continueToFinale = () => {
    // Unlock and start intro video synchronously inside the user click gesture so audio plays
    if (!prefersReducedMotion && introPreloadRef.current) {
      const audioEl = introPreloadRef.current;
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
    }
    navigate(homePath, { replace: true });
    window.scrollTo(0, 0);
    setScene('finale');
  };

  if (loadState === 'loading') {
    return (
      <div className="site-shell" style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', background: '#08090d', color: '#f8f6f2' }}>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.72rem', letterSpacing: '0.24em', textTransform: 'uppercase', opacity: 0.72 }}>
          Preparing your surprise…
        </p>
      </div>
    );
  }

  if (loadState !== 'ready' || !surprise) {
    const message = loadState === 'unconfigured'
      ? 'This shared surprise link needs Firebase configured to load.'
      : loadState === 'error'
        ? 'We could not load this surprise right now. Please try again in a moment.'
        : 'We could not find a surprise for this link.';

    return (
      <div className="site-shell" style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '2rem', background: '#08090d', color: '#f8f6f2', textAlign: 'center' }}>
        <div style={{ maxWidth: '28rem' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 400, marginBottom: '0.9rem' }}>
            Link unavailable
          </h1>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.88rem', lineHeight: 1.6, opacity: 0.74, marginBottom: '1.8rem' }}>
            {message}
          </p>
          <Link to="/" className="finale-replay">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const isOpening = scene === 'darkness' || scene === 'letterbloom';

  return (
    <div className="site-shell">
      <SerialLights />
      <AnimatePresence>
        {isOpening && (
          <div key="opening-curtain" className="opening-curtain">
            <LetterbloomCanvasScene
              key="letterbloom-scene"
              isActive={scene === 'letterbloom'}
              recipientName={surprise.recipientName || 'Friend'}
              onComplete={() => setScene('reveal')}
            />
            <AnimatePresence>
              {scene === 'darkness' && (
                <DarknessOpening
                  key="darkness-opening"
                  onComplete={() => setScene('letterbloom')}
                />
              )}
            </AnimatePresence>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        {isOpening ? null : scene === 'reveal' ? (
          <SurpriseReveal
            key="surprise-reveal"
            name={surprise.recipientName || 'Friend'}
            onReveal={() => setScene('birthday')}
          />
        ) : scene === 'birthday' ? (
          <Motion.div
            key="birthday-experience"
            className="birthday-experience"
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.99, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="site-header">
              <span aria-hidden="true" />
              <span className="header-note">A MOMENT, MADE PERSONAL</span>
            </header>

            <main>
              <Hero name={surprise.recipientName || 'Friend'} />

              <section id="letter" className="letter-section">
                <div className="section-intro">
                  <span className="section-kicker">A NOTE FOR YOU</span>
                  <h2>Some moments are <em>worth opening.</em></h2>
                  <span className="section-rule" aria-hidden="true" />
                </div>
                <CoverLetter message={surprise} onContinue={continueToFinale} />
              </section>
            </main>

            <footer className="site-footer">
              <span>MADE FOR THIS MOMENT</span>
            </footer>
          </Motion.div>
        ) : null}
      </AnimatePresence>
      {scene === 'finale' && (
        <FinalVideoReveal
          key="final-video-reveal"
          videoUrl={surprise.finalVideoUrl || ''}
          recipientName={surprise.recipientName || 'Friend'}
          introElRef={introPreloadRef}
          onBack={() => setScene('birthday')}
        />
      )}
      <video
        ref={introPreloadRef}
        src={introTransitionVideo}
        preload="auto"
        playsInline
        aria-hidden={scene !== 'finale'}
        className="intro-shared-video"
        style={{ display: 'none' }}
      />
    </div>
  );
};

const SharedSurpriseRoute = () => {
  const { surpriseId } = useParams();
  return <BirthdayPage key={surpriseId || 'shared'} />;
};

function App() {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <Router>
      <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      <Routes>
        <Route path="/" element={<BirthdayPage key="home" />} />
        <Route path="/s/:surpriseId" element={<SharedSurpriseRoute />} />
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    </Router>
  );
}

export default App;
