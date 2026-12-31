import type { GrammarProgress } from "@/lib/grammarTopics";
import type { TrainerState } from "@/lib/srs";
import type { VocabProgress } from "@/lib/vocab";

/** Полный срез учебного прогресса пользователя (хранится и синхронизируется целиком). */
export interface UserProgressBundle {
  trainer: TrainerState;
  vocab: VocabProgress;
  grammar: GrammarProgress;
}
