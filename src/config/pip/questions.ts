/**
 * Questions Pip sometimes asks on the Today card, with quick replies. Pip asks at most one a day,
 * and only on a day with something to do. The replies can mention {hint}, which becomes what you
 * did last time on the first lift in today's plan ("Last time on Bench Press: 155 × 5, a week ago.
 * See how that feels today."), or nothing when there is no history yet.
 */
import type { PipMood } from '../../components/pip/types'

export interface QuestionChoiceTemplate {
  label: string
  mood: PipMood
  replies: readonly string[]
}

export interface QuestionTemplate {
  id: string
  prompts: readonly string[]
  choices: readonly QuestionChoiceTemplate[]
}

export const ENERGY_QUESTION: QuestionTemplate = {
  id: 'energy',
  prompts: ["Quick check: how's your energy today?", "Before we start: how's the tank?", '{name}, how are you feeling today?'],
  choices: [
    {
      label: 'Full tank',
      mood: 'flex',
      replies: ["Enjoy that extra energy. {hint}", 'Love it. Use it well. {hint}'],
    },
    {
      label: 'Okay',
      mood: 'nod',
      replies: ['Steady is a win. Match last time, and add a rep if it feels easy. {hint}', 'Okay is plenty. Do the plan and go home happy. {hint}'],
    },
    {
      label: 'Running low',
      mood: 'love',
      replies: [
        'Then let’s keep it short or make today a rest day.',
        'Low battery? Pick an easier pace and check in with yourself after warming up.',
      ],
    },
  ],
}

export const SLEEP_QUESTION: QuestionTemplate = {
  id: 'sleep',
  prompts: ['How did you sleep last night?', '{name}, how was the sleep?'],
  choices: [
    {
      label: 'Great',
      mood: 'bounce',
      replies: ['That’s a good start to the day. {hint}', 'Glad to hear it! I’m ready when you are. {hint}'],
    },
    {
      label: 'Meh',
      mood: 'nod',
      replies: ['Warm up a little longer today. Muscles wake up slowly. {hint}', 'Let’s see how you feel after an easy warm-up.'],
    },
    {
      label: 'Rough',
      mood: 'yawn',
      replies: ['Rough night? Lower the intensity, keep the habit, and get to bed early tonight.', 'Then go easy today and protect tonight. Sleep is the training now.'],
    },
  ],
}

const COMPANY_QUESTION: QuestionTemplate = {
  id: 'company',
  prompts: ['What kind of teammate do you need today?', '{name}, what can I do for you today?'],
  choices: [
    {
      label: 'Cheer me on',
      mood: 'clap',
      replies: ['Front row, both paws ready. You’ve got this!', 'I’ll cheer for every little win, including getting started.'],
    },
    {
      label: 'Make me laugh',
      mood: 'box',
      replies: ['I took up boxing. Now I need help opening my snacks.', 'My coach said to work on my hooks. So I put three by the door for our gym bags.'],
    },
    {
      label: 'Just be here',
      mood: 'breathe',
      replies: ['I’m right here. We can take a quiet minute.', 'Pull up a spot next to me. Take as long as you like.'],
    },
  ],
}

const TIME_QUESTION: QuestionTemplate = {
  id: 'time',
  prompts: ['How much time do you have for yourself today?', 'How’s your schedule looking, {name}?'],
  choices: [
    {
      label: 'A few minutes',
      mood: 'jog',
      replies: ['A little walk might fit. I’ll come along.', 'Pick a move you enjoy and give it a few easy minutes.'],
    },
    {
      label: 'Enough time',
      mood: 'idea',
      replies: ['Pick one thing to focus on during your warm-up. Mine is balance.', 'Leave a couple of minutes at the end to jot down how it went.'],
    },
    {
      label: 'All day',
      mood: 'stretch',
      replies: ['Room for a nice long warm-up and an even longer lunch.', 'Enjoy taking your time between sets today. I brought a book.'],
    },
  ],
}

export const QUESTIONS: readonly QuestionTemplate[] = [ENERGY_QUESTION, SLEEP_QUESTION, COMPANY_QUESTION, TIME_QUESTION]
