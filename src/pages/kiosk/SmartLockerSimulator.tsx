import { useEffect, useMemo, useState } from 'react';
import { ActivityTimeline } from '../../components/kiosk/light/ActivityTimeline';
import { GuidedDemoPanel } from '../../components/kiosk/light/GuidedDemo/GuidedDemoPanel';
import { KioskTerminal } from '../../components/kiosk/light/KioskTerminal';
import { SmartLockerHeader } from '../../components/kiosk/light/SmartLockerHeader';
import { LockerInspector } from '../../components/kiosk/light/LockerInspector';
import { CompartmentGrid } from '../../components/kiosk/light/CompartmentGrid';
import { SmartLockerOverview } from '../../components/kiosk/light/SmartLockerOverview';
import { DEMO_STATION_LOCATION, DEMO_STATION_NAME } from '../../features/locker-simulation/demoState';
import { useGuidedDemo } from '../../features/locker-simulation/guidedDemo/useGuidedDemo';
import { useLockerSimulation } from '../../features/locker-simulation/hooks/useLockerSimulation';
import { isProblemStatus } from '../../features/locker-simulation/statusLabel';
import type { ScenarioId } from '../../types/locker/simulation';

export const SmartLockerSimulator = () => {
  const sim = useLockerSimulation();
  const [selectedCode, setSelectedCode] = useState<string | null>('A02');
  const guide = useGuidedDemo(sim.scenario, {
    screen: sim.screen,
    order: sim.demoOrder,
    openCompCode: sim.openCompCode,
    activeActionType: sim.activeActionType,
    sensorHasItem: sim.sensorHasItem,
    sensorWarning: sim.sensorWarning,
  });

  useEffect(() => {
    if (sim.openCompCode) setSelectedCode(sim.openCompCode);
  }, [sim.openCompCode]);

  const counts = useMemo(() => {
    const list = sim.displayedCompartments;
    return {
      total: list.length,
      available: list.filter((item) => item.status === 'AVAILABLE').length,
      occupied: list.filter((item) => item.status === 'OCCUPIED').length,
      reserved: list.filter((item) => item.status === 'RESERVED').length,
      problem: list.filter((item) => isProblemStatus(item.status)).length,
    };
  }, [sim.displayedCompartments]);

  const selected = sim.displayedCompartments.find((item) => item.code === selectedCode) || null;
  const stationName = sim.simMode === 'DEMO' ? DEMO_STATION_NAME : sim.currentLiveLocker?.name || 'Trạm tủ';
  const stationLocation =
    sim.simMode === 'DEMO'
      ? DEMO_STATION_LOCATION
      : sim.compartmentsLoading
        ? 'Đang tải ngăn từ Backend...'
        : sim.compartmentsError
          ? 'Không tải được ngăn tủ'
          : sim.currentLiveLocker?.location || 'Chưa có vị trí từ Backend';

  const chooseScenario = (scenario: ScenarioId) => {
    sim.resetScenario(scenario);
    guide.restart();
    setSelectedCode(scenario === 'RENTAL_CYCLE' ? 'B02' : 'A02');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <SmartLockerHeader
        mode={sim.simMode}
        compartmentCount={counts.total}
        soundEnabled={sim.soundEnabled}
        onModeChange={sim.handleSwitchMode}
        onToggleSound={() => sim.setSoundEnabled((value) => !value)}
      />
      <main className="mx-auto flex flex-col gap-6 max-w-[1440px] px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)] lg:gap-6">
        <div className="space-y-6">
          <SmartLockerOverview
            stationName={stationName}
            location={stationLocation}
            modeLabel={sim.simMode === 'DEMO' ? 'Mô phỏng' : 'Dữ liệu thật'}
            items={[
              { label: 'Tổng ngăn', value: counts.total },
              { label: 'Trống', value: counts.available },
              { label: 'Có hàng', value: counts.occupied },
              { label: 'Giữ chỗ', value: counts.reserved },
              { label: 'Bảo trì hoặc lỗi', value: counts.problem },
            ]}
          />
          <CompartmentGrid
            compartments={sim.displayedCompartments}
            openCompartmentCode={sim.openCompCode}
            activeActionType={sim.activeActionType}
            sensorHasItem={sim.sensorHasItem}
            sensorWarning={sim.sensorWarning}
            highlightedCode={sim.highlightedDemoCode}
            selectedCode={selectedCode}
            onSelectCompartment={(compartment) => {
              setSelectedCode(compartment.code);
              sim.pushLog('SENSOR', `Xem ngăn ${compartment.code}, cỡ ${compartment.size}, trạng thái ${compartment.status}.`);
            }}
            onDoorCloseAttempt={sim.handleDoorCloseAttempt}
          />
          <ActivityTimeline events={sim.telemetry} liveMode={sim.simMode === 'LIVE'} />
        </div>
        <div className="space-y-6">
          {sim.simMode === 'DEMO' && (
            <GuidedDemoPanel
              scenario={sim.scenario}
              guide={guide}
              onSelectScenario={chooseScenario}
              onRestartScenario={() => chooseScenario(sim.scenario)}
            />
          )}
          <KioskTerminal sim={sim} />
          <LockerInspector
            mode={sim.simMode}
            compartment={selected}
            openCode={sim.openCompCode}
            sensorHasItem={sim.sensorHasItem}
            sensorWarning={sim.sensorWarning}
            demoOrder={sim.simMode === 'DEMO' ? sim.demoOrder : null}
            events={sim.telemetry.filter((event) => selected && event.text.includes(selected.code))}
            onDeposit={() => {
              sim.setErrorMsg('');
              sim.setScreen('DEPOSIT');
            }}
            onPickup={() => {
              sim.setErrorMsg('');
              sim.setScreen('PICKUP');
            }}
          />
        </div>
      </main>
    </div>
  );
};
