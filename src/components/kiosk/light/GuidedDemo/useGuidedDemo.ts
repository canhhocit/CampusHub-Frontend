import { useEffect, useState } from 'react';
import type { ScenarioId } from '../../../../types/locker/simulation';
import { guidedScenarios, type GuideContext, type GuideStep } from './guidedDemoConfig';

export const useGuidedDemo = (scenario: ScenarioId, context: Omit<GuideContext, 'sensorFaultObserved'>) => {
  const steps = (guidedScenarios as Record<ScenarioId, GuideStep[]>)[scenario];
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [sensorFaultObserved, setSensorFaultObserved] = useState(false);
  const [blockedHint, setBlockedHint] = useState('');

  useEffect(() => {
    if (context.sensorWarning) setSensorFaultObserved(true);
  }, [context.sensorWarning]);

  const ctx: GuideContext = { ...context, sensorFaultObserved };
  const step = steps[Math.min(index, steps.length - 1)];
  const stepDone = step.isDone(ctx);
  const finished = index === steps.length - 1 && stepDone;

  const restart = () => {
    setIndex(0);
    setSensorFaultObserved(false);
    setBlockedHint('');
    setActive(true);
  };

  const stop = () => {
    setActive(false);
    setBlockedHint('');
  };

  const next = () => {
    if (!stepDone) {
      setBlockedHint(step.expectedAction);
      return;
    }
    setBlockedHint('');
    setIndex((current) => Math.min(current + 1, steps.length - 1));
  };

  const previous = () => {
    setBlockedHint('');
    setIndex((current) => Math.max(current - 1, 0));
  };

  return {
    active,
    setActive,
    steps,
    index,
    step,
    stepDone,
    finished,
    blockedHint,
    restart,
    stop,
    next,
    previous,
  };
};
