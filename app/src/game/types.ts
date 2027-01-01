import type { GameQuestion } from "../db/repo";
import type { AnswerMode } from "../domain/session";

/** What happened on one question of a game. */
export type Result = {
  q: GameQuestion;
  mode: AnswerMode;
  correct: boolean;
  /** Text typed (Cash) or choice picked (Carré, Duo); empty when passed. */
  input: string;
  /** Right despite a typo. */
  typo: boolean;
  /** Counted right by the player ("J'avais bon"). */
  overridden: boolean;
};
