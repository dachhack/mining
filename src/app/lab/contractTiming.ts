// What a contract's row says about its timing (decision note 0099): when it
// is due, and the tip or the cut it would pay if delivered now. Words only:
// the rules are the engine's (contracts.ts).
import { FRONTIER_CONTRACT_TIMING } from '../../data/frontier';
import type { FrontierContractDef } from '../../data/frontier';
import { contractDue, contractPayPercent, marketCanFill } from '../../engine';
import type { FrontierState } from '../../engine';

/** "1 shift", "3 shifts". */
function shifts(n: number): string {
  return n === 1 ? '1 shift' : `${n} shifts`;
}

export interface ContractTiming {
  /** The line under the contract's name. */
  text: string;
  /** 'early' while a tip would be paid, 'late' once the pay is cut, 'plain' otherwise. */
  kind: 'early' | 'late' | 'plain';
}

/**
 * The timing line for `contract`: one on the board says how long it would
 * have; one held says how long is left, or how late it is, and what that
 * does to its pay today.
 */
export function contractTiming(
  state: FrontierState,
  contract: FrontierContractDef,
): ContractTiming {
  const held = state.contracts.find((c) => c.id === contract.id);
  // A contract the market sells everything for pays no early tip (question 207).
  const noTip =
    !FRONTIER_CONTRACT_TIMING.tipWhenMarketFills && marketCanFill(contract)
      ? ' · no early tip'
      : '';
  if (held === undefined) {
    const all = FRONTIER_CONTRACT_TIMING.dueShifts;
    const due = all[contract.tier - 1] ?? all[all.length - 1] ?? 0;
    return { text: `Due ${shifts(due)} after you take it${noTip}`, kind: 'plain' };
  }
  const left = contractDue(held) - state.shift;
  const percent = contractPayPercent(state, contract.id);
  if (left < 0) {
    return { text: `${shifts(-left)} late · ${-percent}% less pay`, kind: 'late' };
  }
  const when = left === 0 ? 'Due today' : `Due in ${shifts(left)}`;
  if (percent > 0) {
    return { text: `${when} · +${percent}% tip if delivered now`, kind: 'early' };
  }
  return { text: left > 0 ? `${when}${noTip}` : when, kind: 'plain' };
}
