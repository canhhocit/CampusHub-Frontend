import { useEffect, useState } from 'react';
import type { ScenarioId } from '../../../types/locker/simulation';
import { scenarioLabel } from './tokens';
import type { useGuidedDemo } from './useGuidedDemo';
import { colors } from './tokens';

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
    <section className="rounded-xl border bg-white p-4" style={{ borderColor: colors.border }} aria-label="Hướng dẫn kịch bản">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-900">Hướng dẫn thao tác</h2>
        <span className="text-xs text-slate-500">Chỉ chạy trong mô phỏng</span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Chọn kịch bản">
        {scenarios.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onSelectScenario(item)}
            aria-pressed={scenario === item}
            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
              scenario === item
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
            }`}
          >
            {scenarioLabel(item)}
          </button>
        ))}
      </div>

      {!guide.active ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            Hướng dẫn đi theo các thao tác có sẵn. Bấm bước tiếp theo không tự gửi hàng, không tự nhập PIN và không gọi Backend.
          </p>
          <button
            type="button"
            onClick={guide.restart}
            className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Bắt đầu hướng dẫn
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
              <span>
                Bước {guide.index + 1} / {guide.steps.length}
              </span>
              <span>{scenarioLabel(scenario)}</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full"
              style={{ backgroundColor: colors.border }}
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {guide.finished ? (
            <div
              className="rounded-lg border p-3"
              style={{ border: `1px solid ${colors.accent}`, backgroundColor: '#EFF6FF' }}
            >
              <h3 className="text-sm font-semibold text-indigo-700">Đã đi hết kịch bản</h3>
              <p className="mt-1 text-sm text-slate-700">
                Các thay đổi vừa rồi nằm trong bộ nhớ mô phỏng. Bạn có thể chạy lại hoặc chọn kịch bản khác.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border p-3" style={{ border: `1px solid ${colors.border}` }}>
              <h3 className="text-sm font-semibold text-slate-900">{guide.step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{guide.step.explanation}</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">Việc cần làm: {guide.step.expectedAction}</p>
              <p className="mt-1 text-xs text-slate-500">
                {guide.stepDone ? 'Bước này đã khớp trạng thái hiện tại.' : 'Thao tác trên tủ hoặc màn hình kiosk, rồi bấm Tiếp.'}
              </p>
            </div>
          )}

          {guide.blockedHint && !guide.stepDone && (
            <p
              className="rounded-md border px-3 py-2 text-sm"
              style={{
                border: `1px solid ${colors.warning}`,
                backgroundColor: '#FFFbeb',
                color: '#92400E',
              }}
              role="status"
            >
              Chưa sang được bước sau. {guide.blockedHint}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={guide.previous}
              disabled={guide.index === 0}
              className="rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-40"
              style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background, color: colors.textPrimary }}
            >
              Trước
            </button>
            <button
              type="button"
              onClick={guide.next}
              disabled={guide.finished}
              className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Tiếp
            </button>
            <button
              type="button"
              onClick={onRestartScenario}
              className="rounded-md border px-3 py-2 text-xs font-semibold"
              style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background, color: colors.textPrimary }}
            >
              Chạy lại kịch bản
            </button>
            <button
              type="button"
              onClick={guide.stop}
              className="rounded-md px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
            >
              Đóng hướng dẫn
            </button>
          </div>
        </div>
      )}
    </section>
  );
};