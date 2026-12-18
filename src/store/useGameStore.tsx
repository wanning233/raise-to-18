import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  deleteSaveSlot,
  exportGameStateJson,
  importGameStateJson,
  listSaveSlots,
  loadGameState,
  saveGameState,
} from '../engine/storage';
import {
  buyFundAction,
  createGameState,
  depositToStageAction,
  executeTaskAction,
  exploreWorldAction,
  pickTurnEvent,
  repayDebtAction,
  rerollTasksAction,
  resolveTurnAction,
  sellFundAction,
  setFundAipAction,
} from '../engine/turnEngine';
import type {
  ExplorationOutcome,
  FundId,
  GameConfig,
  GameState,
  PendingEvent,
  SaveSlotMeta,
  TurnSummary,
} from '../types/game';

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface GameContextValue {
  state: GameState | null;
  saves: SaveSlotMeta[];
  pendingEvent: PendingEvent | null;
  summaryModal: TurnSummary | null;
  explorationModal: ExplorationOutcome | null;
  toast: ToastState | null;
  startNewGame: (config: GameConfig) => void;
  loadSave: (saveId: string) => void;
  removeSave: (saveId: string) => void;
  returnToSetup: () => void;
  exportCurrentSave: () => string | null;
  importSaveFromJson: (raw: string) => boolean;
  executeTask: (templateId: string) => void;
  rerollTasks: () => void;
  exploreWorld: () => void;
  closeExplorationModal: () => void;
  depositToStage: (amount: number) => void;
  repayDebt: (amount: number) => void;
  buyFund: (fundId: FundId, amount: number) => void;
  sellFund: (fundId: FundId, fraction: number) => void;
  setFundAip: (fundId: FundId, amount: number) => void;
  beginNextTurn: () => void;
  chooseEventOption: (choiceId: string) => void;
  closeSummaryModal: () => void;
  dismissToast: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [saves, setSaves] = useState<SaveSlotMeta[]>(() => listSaveSlots());
  const [pendingEvent, setPendingEvent] = useState<PendingEvent | null>(null);
  const [summaryModal, setSummaryModal] = useState<TurnSummary | null>(null);
  const [explorationModal, setExplorationModal] = useState<ExplorationOutcome | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: ToastState['type'], text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const commitState = useCallback((next: GameState) => {
    setState(next);
    saveGameState(next);
    setSaves(listSaveSlots());
  }, []);

  const startNewGame = useCallback(
    (config: GameConfig) => {
      const fresh = createGameState(config);
      commitState(fresh);
      setPendingEvent(null);
      setSummaryModal(null);
      showToast('success', `已开启「${fresh.config.childName}」的 18 年养娃存钱旅程！`);
    },
    [commitState, showToast],
  );

  const loadSave = useCallback(
    (saveId: string) => {
      const loaded = loadGameState(saveId);
      if (!loaded) {
        showToast('error', '读取存档失败，该存档可能已损坏。');
        return;
      }
      setState(loaded);
      setPendingEvent(null);
      setSummaryModal(null);
      showToast('info', `已继续存档：${loaded.config.childName}`);
    },
    [showToast],
  );

  const removeSave = useCallback(
    (saveId: string) => {
      deleteSaveSlot(saveId);
      setSaves(listSaveSlots());
      showToast('info', '已删除该存档');
    },
    [showToast],
  );

  const returnToSetup = useCallback(() => {
    setState(null);
    setPendingEvent(null);
    setSummaryModal(null);
    setSaves(listSaveSlots());
  }, []);

  const exportCurrentSave = useCallback(() => {
    if (!state) return null;
    return exportGameStateJson(state);
  }, [state]);

  const importSaveFromJson = useCallback(
    (raw: string) => {
      const res = importGameStateJson(raw);
      if (!res.ok || !res.state) {
        showToast('error', res.error ?? '导入存档失败');
        return false;
      }
      setSaves(listSaveSlots());
      setState(res.state);
      setPendingEvent(null);
      setSummaryModal(null);
      showToast('success', `已成功导入存档：${res.state.config.childName}`);
      return true;
    },
    [showToast],
  );

  const executeTask = useCallback(
    (templateId: string) => {
      if (!state) return;
      const res = executeTaskAction(state, templateId);
      if (!res.ok) {
        showToast('error', res.error ?? '执行任务失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('success', res.message);
    },
    [state, commitState, showToast],
  );

  const rerollTasks = useCallback(() => {
    if (!state) return;
    const res = rerollTasksAction(state);
    if (!res.ok) {
      showToast('error', res.error ?? '刷新行动卡失败');
      return;
    }
    commitState(res.state);
    if (res.message) showToast('info', res.message);
  }, [state, commitState, showToast]);

  const exploreWorld = useCallback(() => {
    if (!state) return;
    const res = exploreWorldAction(state);
    if (!res.ok) {
      showToast('error', res.error ?? '出门探索失败');
      return;
    }
    commitState(res.state);
    if (res.exploration) {
      setExplorationModal(res.exploration);
    }
  }, [state, commitState, showToast]);

  const closeExplorationModal = useCallback(() => setExplorationModal(null), []);

  const depositToStage = useCallback(
    (amount: number) => {
      if (!state) return;
      const res = depositToStageAction(state, amount);
      if (!res.ok) {
        showToast('error', res.error ?? '存入阶段目标失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('success', res.message);
    },
    [state, commitState, showToast],
  );

  const repayDebt = useCallback(
    (amount: number) => {
      if (!state) return;
      const res = repayDebtAction(state, amount);
      if (!res.ok) {
        showToast('error', res.error ?? '偿还负债失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('success', res.message);
    },
    [state, commitState, showToast],
  );

  const buyFund = useCallback(
    (fundId: FundId, amount: number) => {
      if (!state) return;
      const res = buyFundAction(state, fundId, amount);
      if (!res.ok) {
        showToast('error', res.error ?? '基金申购失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('success', res.message);
    },
    [state, commitState, showToast],
  );

  const sellFund = useCallback(
    (fundId: FundId, fraction: number) => {
      if (!state) return;
      const res = sellFundAction(state, fundId, fraction);
      if (!res.ok) {
        showToast('error', res.error ?? '基金赎回失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('success', res.message);
    },
    [state, commitState, showToast],
  );

  const setFundAip = useCallback(
    (fundId: FundId, amount: number) => {
      if (!state) return;
      const res = setFundAipAction(state, fundId, amount);
      if (!res.ok) {
        showToast('error', res.error ?? '设置定投失败');
        return;
      }
      commitState(res.state);
      if (res.message) showToast('info', res.message);
    },
    [state, commitState, showToast],
  );

  const beginNextTurn = useCallback(() => {
    if (!state || state.status !== 'playing') return;
    const evt = pickTurnEvent(state);
    setPendingEvent(evt);
  }, [state]);

  const chooseEventOption = useCallback(
    (choiceId: string) => {
      if (!state || !pendingEvent) return;
      const res = resolveTurnAction(state, pendingEvent, choiceId);
      setPendingEvent(null);
      if (!res.ok) {
        showToast('error', res.error ?? '回合结算失败');
        return;
      }
      commitState(res.state);
      if (res.state.lastTurnSummary) {
        setSummaryModal(res.state.lastTurnSummary);
      }
    },
    [state, pendingEvent, commitState, showToast],
  );

  const closeSummaryModal = useCallback(() => setSummaryModal(null), []);
  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <GameContext.Provider
      value={{
        state,
        saves,
        pendingEvent,
        summaryModal,
        explorationModal,
        toast,
        startNewGame,
        loadSave,
        removeSave,
        returnToSetup,
        exportCurrentSave,
        importSaveFromJson,
        executeTask,
        rerollTasks,
        exploreWorld,
        closeExplorationModal,
        depositToStage,
        repayDebt,
        buyFund,
        sellFund,
        setFundAip,
        beginNextTurn,
        chooseEventOption,
        closeSummaryModal,
        dismissToast,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGameStore() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameStore must be used inside GameProvider');
  return ctx;
}
