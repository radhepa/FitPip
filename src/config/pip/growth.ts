// Pip's fictional 130-week training plan runs at 1.25×, reaching Peak around week 104.
export const TRAINING_DAYS_PER_WEEK = 3
const GROWTH_RATE = 1.25

const timeline = [
  { week: 0, name: 'Rookie', line: 'Headband on. Ready when you are.' },
  { week: 2, name: 'Starter', line: 'I’m starting to know my way around here.' },
  { week: 5, name: 'Regular', line: 'Same spot next time? I’ll save it for us.' },
  { week: 9, name: 'Strider', line: 'I’ve got a little more spring in my step.' },
  { week: 14, name: 'Pacesetter', line: 'First stripe on the headband. We earned it.' },
  { week: 19, name: 'Contender', line: 'My grip’s getting stronger. Even with these paws.' },
  { week: 24, name: 'Competitor', line: 'My toughest opponent is last month’s me.' },
  { week: 30, name: 'Athlete', line: 'My stance feels solid. Even on leg day.' },
  { week: 36, name: 'All-Rounder', line: 'Strength, stamina, balance. I’m finding my rhythm.' },
  { week: 43, name: 'Specialist', line: 'Two stripes. Still working on that last rep.' },
  { week: 50, name: 'Veteran', line: 'Remember when this was our whole workout?' },
  { week: 57, name: 'Captain', line: 'You lead the warm-up. I’ll count us in.' },
  { week: 65, name: 'All-Star', line: 'Look at the shoulders we built together.' },
  { week: 73, name: 'Powerhouse', line: 'Those dumbbells used to look huge.' },
  { week: 81, name: 'Ace', line: 'Three stripes now. I still pack my bag the night before.' },
  { week: 90, name: 'Elite', line: 'My favorite part is still training with you.' },
  { week: 99, name: 'Champion', line: 'Every quiet day of practice went into this flex.' },
  { week: 109, name: 'Icon', line: 'Someone asked where I got the headband.' },
  { week: 119, name: 'Legend', line: 'One more stage. Same training partner.' },
  { week: 130, name: 'Peak', line: 'All four stripes. Look how far we’ve come.' },
]

export const PIP_STAGES = timeline.map(({ name, line, week }, index) => ({
  name,
  line,
  number: index + 1,
  start: Math.ceil(week * TRAINING_DAYS_PER_WEEK / GROWTH_RATE),
  build: index / (timeline.length - 1),
}))

/** A pair of stripes at stages 5, 10, 15 and 20, including when Pip is asleep. */
export const stripeCount = (build: number) => PIP_STAGES.filter(s => s.number % 5 === 0 && build >= s.build).length
