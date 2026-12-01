import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CalculatorDisguise from './components/CalculatorDisguise';
import CompanionShell from './components/CompanionShell';
import AmharicGuide from './components/AmharicGuide';
import EvidenceVault from './components/EvidenceVault';
import CallbackScheduler from './components/CallbackScheduler';
import ServiceFinder from './components/ServiceFinder';

export default function App() {
  const { t } = useTranslation();
  const [unlocked, setUnlocked] = useState(false);
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const handleUnlock = useCallback(() => {
    setSessionEpoch((n) => n + 1);
    setUnlocked(true);
  }, []);

  // Panic exit clears all in-memory child component state by bumping sessionEpoch
  const handlePanicExit = useCallback(() => {
    setUnlocked(false);
    setSessionEpoch((n) => n + 1);
    document.title = 'Simple Calc';
  }, []);

  if (!unlocked) {
    return <CalculatorDisguise onUnlock={handleUnlock} />;
  }

  return (
    <CompanionShell
      key={sessionEpoch}
      onPanicExit={handlePanicExit}
      renderTab={(activeTab) => {
        if (activeTab === 'guide') {
          return <AmharicGuide />;
        }
        if (activeTab === 'vault') {
          return <EvidenceVault />;
        }
        if (activeTab === 'callback') {
          return <CallbackScheduler />;
        }
        if (activeTab === 'services') {
          return <ServiceFinder />;
        }
        return (
          <section className="card">
            <h2 className="card-title">{t(`nav.${activeTab}`)}</h2>
            <p className="muted">{t('youCanStop')}</p>
          </section>
        );
      }}
    />
  );
}
