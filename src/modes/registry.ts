import type { GameMode } from '../core/types';
import { classicMode } from './classic';

/** Only implemented modes are registered. */
const modes: readonly GameMode[] = [classicMode];

export const DEFAULT_MODE_ID = classicMode.id;
export const listModes = (): readonly GameMode[] => modes;
export const getMode = (id: string): GameMode | undefined => modes.find((m) => m.id === id);
