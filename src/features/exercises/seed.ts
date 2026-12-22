import { getAll, save } from '../../db';
import type { Exercise } from '../../types/exercise';
import { exerciseData } from './index';

let pending: Promise<void> | undefined;

export function seedExercises(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      const existing = await getAll<Exercise>('exercises');
      const existingMap = new Map(
        existing.map(item => [item.id, item])
      );

      for (const item of exerciseData) {
        const current = existingMap.get(item.id);

        if (!current) {
          await save('exercises', item);
        } else if (!current.videoUrl && item.videoUrl) {
          await save('exercises', {
            ...current,
            videoUrl: item.videoUrl
          });
        }
      }
    })().finally(() => {
      pending = undefined;
    });
  }

  return pending;
}