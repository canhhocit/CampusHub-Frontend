import type { ScenarioId } from '../../../types/locker/simulation';
import { scenarioLabel } from '../../../features/locker-simulation/demoState';
import type { useGuidedDemo } from '../../../features/locker-simulation/guidedDemo/useGuidedDemo';

type GuidedDemoState = ReturnType<typeof useGuidedDemo>;

interface GuidedDemoPanelProps {
  scenario: ScenarioId;
  guide: GuidedDemoState;
  onSelectScenario: (scenario: ScenarioId) => void;
  onRestartScenario: () => void;
}

const scenarios: ScenarioId[] = ['SALE_ESCROW', 'RENTAL_CYCLE', 'SENSOR_ERROR'];

export const GuidedDemoPanel = ({ scenario, guide, onSelectScenario, onRestartScenario }: GuidedDemoPanelProps) => {
  const progress = ((guide.index + (guide.stepDone ? 1 : 0)) / guide.steps.length) * 100;

  return (
    <section className="rounded-xl border border-border bg-surface p-4" aria-label="Hướng dẫn kịch bản">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-primary">Hướng dẫn thao tác</h2>
        <span className="text-xs text-primary/70">Chỉ chạy trong mô phỏng</span>
      </div>

      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Chọn kịch bản">
        {scenarios.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onSelectScenario(item)}
            aria-pressed={scenario === item}
            className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${
              scenario === item ? 'border-primary bg-primary text-white' : 'border-border bg-background text-primary'
            }`}
          >
            {scenarioLabel(item)}
          </button>
        ))}
      </div>

      {!guide.active ? (
        <div className="space-y-3">
          <p className="text-sm text-primary/80">
            Hướng dẫn đi theo các thao tác có sẵn. Bấm bước tiếp theo không tự gửi hàng, không tự nhập PIN và không gọi Backend.
          </p>
          <button
            type="button"
            onClick={guide.restart}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            Bắt đầu hướng dẫn
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-primary/70">
              <span>
                Bước {guide.index + 1} / {guide.steps.length}
              </span>
              <span>{scenarioLabel(scenario)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-background" aria-hidden="true">
              <div className="h-full bg-accent-600" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {guide.finished ? (
            <div className="rounded-lg border border-accent-600 bg-accent-50 p-3">
              <h3 className="text-sm font-semibold text-accent-700">Đã đi hết kịch bản</h3>
              <p className="mt-1 text-sm text-primary/80">
                Các thay đổi vừa rồi nằm trong bộ nhớ mô phỏng. Bạn có thể chạy lại hoặc chọn kịch bản khác.
              </p>
            </div>
          ) : (
            <div>
              <h3 className="text-sm font-semibold text-primary">{guide.step.title}</h3>
              <p className="mt-1 text-sm text-primary/80">{guide.step.explanation}</p>
              <p className="mt-2 text-sm font-medium text-primary">Việc cần làm: {guide.step.expectedAction}</p>
              <p className="mt-1 text-xs text-primary/70">
                {guide.stepDone ? 'Bước này đã khớp trạng thái hiện tại.' : 'Thao tác trên tủ hoặc màn hình kiosk, rồi bấm Tiếp.'}
              </p>
            </div>
          )}

          {guide.blockedHint && !guide.stepDone && (
            <p className="rounded-md border border-warning-700 bg-warning-50 px-3 py-2 text-sm text-warning-800" role="status">
              Chưa sang được bước sau. {guide.blockedHint}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={guide.previous}
              disabled={guide.index === 0}
              className="rounded-md border border-border px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              onClick={guide.next}
              disabled={guide.finished}
              className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Tiếp
            </button>
            <button
              type="button"
              onClick={onRestartScenario}
              className="rounded-md border border-border px-3 py-2 text-xs font-semibold"
            >
              Chạy lại kịch bản
            </button>
            <button type="button" onClick={guide.stop} className="rounded-md px-3 py-2 text-xs font-semibold text-primary/70">
              Đóng hướng dẫn
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
