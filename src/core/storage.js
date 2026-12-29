import { GameStorage, safeLocalStorage } from '../domain/storage.js';

export const storage = new GameStorage(safeLocalStorage());
