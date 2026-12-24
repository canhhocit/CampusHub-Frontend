export const demoPin = '123456';
export const compartments = ['A', 'B', 'C'].flatMap(row =>
  [1, 2, 3, 4].map(n => ({ code: row + '0' + n, unavailable: row === 'C' && n === 4 }))
);

export function initialLocker() {
  return {
    selected: 'A02',
    occupied: new Set(['A03', 'B02', 'C02']),
    open: false,
    pin: '',
    error: false,
  };
}

type Action =
  | { type: 'select'; code: string }
  | { type: 'pin'; value: string }
  | { type: 'open' | 'close' | 'toggleItem' };

export function lockerReducer(state: ReturnType<typeof initialLocker>, action: Action) {
  switch (action.type) {
    case 'select':
      if (state.open || !compartments.some(cell => cell.code === action.code && !cell.unavailable)) return state;
      return { ...state, selected: action.code, pin: '', error: false };
    case 'pin':
      if (state.open) return state;
      return { ...state, pin: action.value.replace(/\D/g, '').slice(0, 6), error: false };
    case 'open':
      if (state.open) return state;
      return { ...state, pin: '', open: state.pin === demoPin, error: state.pin !== demoPin };
    case 'close':
      return { ...state, open: false };
    case 'toggleItem': {
      if (!state.open) return state;
      const occupied = new Set(state.occupied);
      if (occupied.has(state.selected)) occupied.delete(state.selected);
      else occupied.add(state.selected);
      return { ...state, occupied };
    }
  }
}
