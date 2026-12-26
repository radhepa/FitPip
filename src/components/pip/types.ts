export type PipPose = 'idle' | 'cheer' | 'sleep' | 'think'
export const PIP_FINISH_VARIATIONS = ['high-five', 'victory-dance', 'strong-finish', 'heart-hug', 'medal', 'lift', 'trophy', 'finish-line', 'chalk'] as const
export type PipCelebrationReaction = 'celebrate' | typeof PIP_FINISH_VARIATIONS[number]
export const PIP_TRICKS = ['clap', 'jog', 'idea', 'box', 'breathe', 'rope', 'squat', 'dribble', 'jacks', 'balance', 'sip'] as const
export type PipReaction = 'celebrate' | 'wave' | 'bounce' | 'love' | 'stretch' | 'dance' | 'peekaboo' | 'flex' | 'nod' | 'yawn' | typeof PIP_TRICKS[number]
/** Poses and gestures available to Pip's everyday conversation. */
export type PipMood = PipPose | PipReaction
/** Workout finales have their own timing and messages, outside the everyday speech banks. */
export type PipVisualMood = PipMood | PipCelebrationReaction
