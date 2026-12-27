// The first lifts every account starts with. Names, muscles and equipment are as they have always been
// (people have sets logged against them, and strength ranks match on the names). The how-to lines are ours.
// `node scripts/build-catalog-migration.ts` turns this into the migration that seeds them.
import type { Equipment, Muscle } from '../../types/db.ts'
import { lifts, type CatalogEntry } from './entry.ts'

export interface StarterLift extends CatalogEntry {
  /** Fixed key, so a renamed starter is still recognised and never added twice. Never change one. */
  external_id: string
}

const lift = (
  external_id: string, name: string, equipment: Equipment, primary: Muscle[], secondary: Muscle[], instructions: string[],
): StarterLift => ({ external_id, ...lifts(equipment)(name, primary, secondary, instructions) })

export const STARTER_LIFTS: StarterLift[] = [
  // Chest
  lift('EIeI8Vf', 'Barbell Bench Press', 'barbell', ['chest'], ['triceps', 'front_delts'], [
    'Lie with your eyes under the bar, feet planted, and squeeze your shoulder blades together.',
    'Lower the bar to your mid-chest with your elbows partly tucked, not flared straight out.',
    'Press up until your arms are straight. Use a spotter or safety arms when it gets heavy.',
  ]),
  lift('3TZduzM', 'Barbell Incline Bench Press', 'barbell', ['chest'], ['front_delts', 'triceps'], [
    'Set the bench to about 30 degrees and grip the bar a little wider than your shoulders.',
    'Lower it to your upper chest, just below the collarbone, then press it back over your shoulders.',
  ]),
  lift('SpYC0Kp', 'Dumbbell Bench Press', 'dumbbell', ['chest'], ['triceps', 'front_delts'], [
    'Rest the dumbbells on your thighs, then lie back and bring them up beside your chest.',
    'Press both up until your arms are straight, then lower until you feel a stretch across your chest.',
  ]),
  lift('ns0SIbU', 'Dumbbell Incline Bench Press', 'dumbbell', ['chest'], ['front_delts', 'triceps'], [
    'Set the bench to a low incline, around 30 degrees, and start with the dumbbells by your upper chest.',
    'Press up and slightly in, then lower slowly. Keep your back on the pad the whole time.',
  ]),
  lift('T0yTjgW', 'Lever Chest Press', 'machine', ['chest'], ['triceps', 'front_delts'], [
    'Adjust the seat so the handles line up with the middle of your chest.',
    'Push until your arms are nearly straight, then bring the handles back without letting the weights touch.',
  ]),
  lift('FVmZVhk', 'Cable Low Fly', 'cable', ['chest'], ['front_delts', 'triceps'], [
    'Set both pulleys near the floor, take a handle in each hand and step forward.',
    'With a small bend in your elbows, sweep your hands up and together until they meet at chest height.',
    'Lower along the same path, slowly.',
  ]),
  lift('yz9nUhF', 'Dumbbell Fly', 'dumbbell', ['chest'], ['front_delts'], [
    'Lie on a flat bench with the dumbbells above your chest, palms facing each other.',
    'Open your arms wide with soft elbows until your chest stretches, then close them like a hug.',
  ]),
  lift('v3xmPAR', 'Lever Seated Fly', 'machine', ['chest'], ['front_delts', 'traps'], [
    'Set the seat so the handles are level with your chest, and sit tall against the pad.',
    'Bring the handles together in front of you, pause for a moment, then open up slowly.',
  ]),
  lift('I4hDWkc', 'Push-Up', 'bodyweight', ['chest'], ['triceps', 'front_delts', 'abs'], [
    'Put your hands just outside your shoulders and make one straight line from head to heels.',
    'Lower until your chest is just above the floor, then push away. Do not let your hips sag.',
    'Too hard? Put your hands on a bench. Too easy? Slow down the way down.',
  ]),
  lift('9WTm7dq', 'Chest Dip', 'bodyweight', ['chest'], ['triceps', 'front_delts'], [
    'Hold yourself up on the bars, then lean your chest forward and let your elbows drift out a little.',
    'Lower until your upper arms are about level with the floor, then push back up.',
  ]),

  // Back
  lift('ila4NZS', 'Barbell Deadlift', 'barbell', ['glutes'], ['hamstrings', 'lower_back'], [
    'Stand with the bar over the middle of your feet, then bend down and grip it just outside your legs.',
    'Flatten your back, take a big breath and push the floor away, keeping the bar close to your legs.',
    'Stand tall at the top, then send your hips back to lower it.',
  ]),
  lift('eZyBC3j', 'Barbell Bent Over Row', 'barbell', ['upper_back'], ['biceps', 'forearms'], [
    'Hold the bar, soften your knees and tip forward from the hips with a flat back.',
    'Pull the bar to your lower ribs, squeeze your shoulder blades, then lower until your arms are straight.',
  ]),
  lift('BJ0Hz5L', 'Dumbbell Bent Over Row', 'dumbbell', ['upper_back'], ['biceps', 'forearms'], [
    'With a dumbbell in each hand, hinge forward until your chest faces the floor and let your arms hang.',
    'Drive your elbows back past your ribs, then lower under control. Your back should not move.',
  ]),
  lift('lBDjFxJ', 'Pull-Up', 'bodyweight', ['lats'], ['biceps', 'forearms'], [
    'Hang from the bar with your palms facing away and hands a little wider than your shoulders.',
    'Pull your elbows down until your chin clears the bar, then lower all the way to straight arms.',
  ]),
  lift('T2mxWqc', 'Chin-Up', 'bodyweight', ['lats'], ['biceps', 'forearms'], [
    'Hang from the bar with your palms facing you, about shoulder-width apart.',
    'Pull until your chin is over the bar without swinging, then lower slowly to a full hang.',
  ]),
  lift('qdRxqCj', 'Cable Pulldown (Pro Lat Bar)', 'cable', ['lats'], ['biceps', 'forearms'], [
    'Lock your thighs under the pad and take hold of the bar with a wide, even grip.',
    'Lean back slightly and pull the bar to your upper chest, then let it rise until your arms are long.',
  ]),
  lift('fUBheHs', 'Cable Seated Row', 'cable', ['upper_back'], ['biceps', 'forearms'], [
    'Sit with your feet on the plate, knees soft and back tall, holding the handle at arm\'s length.',
    'Pull it to your stomach and squeeze your shoulder blades, then reach forward without rounding over.',
  ]),
  lift('aaXr7ld', 'Lever T Bar Row', 'machine', ['upper_back'], ['biceps', 'forearms'], [
    'Stand on the platform, bend at the hips with a flat back and take the handles.',
    'Row the weight toward your chest, hold for a beat, then lower until your arms are straight.',
  ]),
  lift('7I6LNUG', 'Lever Seated Row', 'machine', ['upper_back'], ['biceps', 'forearms'], [
    'Set the chest pad so you can just reach the handles with straight arms.',
    'Pull back with your elbows, keeping your chest on the pad, then return slowly.',
  ]),
  lift('x69MAlq', 'Cable Straight Arm Pulldown', 'cable', ['lats'], ['front_delts', 'biceps'], [
    'Face a high pulley, step back and hold the bar with nearly straight arms.',
    'Sweep the bar down to your thighs using your back, then let it float up to about eye level.',
  ]),
  lift('dG7tG5y', 'Barbell Shrug', 'barbell', ['traps'], ['front_delts'], [
    'Stand tall with the bar at your thighs and your arms straight.',
    'Lift your shoulders straight up toward your ears, hold for a second, then lower. Do not roll them.',
  ]),
  lift('NJzBsGJ', 'Dumbbell Shrug', 'dumbbell', ['traps'], ['front_delts'], [
    'Let a dumbbell hang at each side and stand up straight.',
    'Raise your shoulders as high as they go, pause, then lower slowly. Keep your elbows straight.',
  ]),
  lift('rUXfn3R', 'Lever Back Extension', 'machine', ['lower_back'], ['glutes', 'hamstrings'], [
    'Sit in the machine with the pad across your upper back and your feet braced.',
    'Push back until your body is upright or slightly past it, then come forward with control.',
  ]),

  // Shoulders
  lift('kTbSH9h', 'Barbell Seated Overhead Press', 'barbell', ['front_delts', 'side_delts'], ['triceps', 'upper_back'], [
    'Sit against an upright bench with the bar at your collarbone and your hands just outside your shoulders.',
    'Press overhead until your arms are straight, then lower back to your collarbone. Keep your ribs down.',
  ]),
  lift('znQUdHY', 'Dumbbell Seated Shoulder Press', 'dumbbell', ['front_delts', 'side_delts'], ['triceps', 'upper_back'], [
    'Sit upright with the dumbbells at ear height and your elbows a little in front of you.',
    'Press up until your arms are straight, then lower to your ears. Do not arch your lower back.',
  ]),
  lift('67n3r98', 'Lever Shoulder Press', 'machine', ['front_delts', 'side_delts'], ['triceps', 'chest'], [
    'Set the seat so the handles start level with your shoulders.',
    'Press up without locking out hard, then lower until your hands are back beside your shoulders.',
  ]),
  lift('Xy4jlWA', 'Dumbbell Arnold Press', 'dumbbell', ['front_delts', 'side_delts'], ['triceps', 'chest'], [
    'Start with the dumbbells in front of your shoulders and your palms facing you.',
    'Turn your palms outward as you press up, then reverse the turn on the way down.',
  ]),
  lift('DsgkuIt', 'Dumbbell Lateral Raise', 'dumbbell', ['side_delts'], ['traps'], [
    'Stand with light dumbbells at your sides and a small bend in your elbows.',
    'Raise your arms out to shoulder height, leading with the elbows, then lower slowly. No swinging.',
  ]),
  lift('goJ6ezq', 'Cable Lateral Raise', 'cable', ['side_delts'], ['traps', 'triceps'], [
    'Stand side-on to a low pulley and hold the handle in the hand that is farther away.',
    'Lift your arm out to shoulder height, then lower slowly so the cable never goes slack.',
  ]),
  lift('3eGE2JC', 'Dumbbell Front Raise', 'dumbbell', ['front_delts'], ['biceps', 'traps'], [
    'Hold the dumbbells in front of your thighs with your arms almost straight.',
    'Lift them forward to shoulder height, then lower slowly without leaning back.',
  ]),
  lift('8DiFDVA', 'Dumbbell Rear Fly', 'dumbbell', ['rear_delts'], ['traps', 'upper_back'], [
    'Hinge forward until your chest nearly faces the floor and let the dumbbells hang together.',
    'Open your arms out to the sides with soft elbows until they are level with your back, then lower.',
  ]),
  lift('myfUsKf', 'Lever Seated Reverse Fly', 'machine', ['rear_delts'], ['traps', 'upper_back'], [
    'Sit facing the pad with the handles at shoulder height.',
    'Sweep your arms out and back until they are in line with your shoulders, then return slowly.',
  ]),
  lift('UDlhcO8', 'Barbell Upright Row', 'barbell', ['side_delts'], ['traps', 'biceps'], [
    'Hold the bar in front of your thighs with your hands about shoulder-width apart.',
    'Pull it up close to your body, elbows first, and stop at lower-chest height. Go lighter if it pinches.',
  ]),

  // Arms
  lift('25GPyDY', 'Barbell Curl', 'barbell', ['biceps'], ['forearms'], [
    'Stand tall with your palms facing forward and your elbows at your sides.',
    'Curl the bar to your shoulders, then lower until your arms are straight. Do not rock your hips.',
  ]),
  lift('NbVPDMW', 'Dumbbell Biceps Curl', 'dumbbell', ['biceps'], ['forearms'], [
    'Hold a dumbbell in each hand with your palms forward and elbows close to your ribs.',
    'Curl up, squeeze at the top, then take about two seconds to lower.',
  ]),
  lift('slDvUAU', 'Dumbbell Hammer Curl', 'dumbbell', ['biceps'], ['forearms'], [
    'Hold the dumbbells like hammers, with your palms facing each other.',
    'Curl toward your shoulders without turning your wrists, then lower all the way.',
  ]),
  lift('ae9UoXQ', 'Dumbbell Incline Curl', 'dumbbell', ['biceps'], ['forearms'], [
    'Lie back on a bench set to about 60 degrees and let your arms hang straight down.',
    'Curl up without letting your elbows swing forward, then lower into a full stretch.',
  ]),
  lift('b6hQYMb', 'Lever Preacher Curl', 'machine', ['biceps'], ['forearms'], [
    'Set the seat so your armpits rest at the top of the pad and your upper arms lie flat on it.',
    'Curl the handles up, then lower until your arms are almost straight.',
  ]),
  lift('G08RZcQ', 'Cable Curl', 'cable', ['biceps'], ['forearms'], [
    'Clip a bar to a low pulley and stand close, with your elbows by your sides.',
    'Curl the bar to your chest, then lower slowly against the pull of the cable.',
  ]),
  lift('gAwDzB3', 'Cable Triceps Pushdown (V-Bar)', 'cable', ['triceps'], ['forearms'], [
    'Stand at a high pulley with your hands on the V-bar and your elbows pinned to your sides.',
    'Push down until your arms are straight, then let your hands rise to about chest height.',
  ]),
  lift('2IxROQ1', 'Cable Overhead Triceps Extension (Rope Attachment)', 'cable', ['triceps'], ['front_delts'], [
    'Face away from the pulley with the rope behind your head and your elbows pointing forward.',
    'Straighten your arms out in front of you, then bend slowly until you feel your triceps stretch.',
  ]),
  lift('h8LFzo9', 'Barbell Lying Triceps Extension Skull Crusher', 'barbell', ['triceps'], ['front_delts'], [
    'Lie on a bench and hold the bar above your shoulders with a narrow grip.',
    'Bend only your elbows to bring the bar toward your forehead, then straighten your arms again.',
  ]),
  lift('J6Dx1Mu', 'Barbell Close-Grip Bench Press', 'barbell', ['triceps'], ['chest', 'front_delts'], [
    'Set up as for a bench press, but with your hands about shoulder-width apart.',
    'Lower the bar to your lower chest with your elbows close to your body, then press up.',
  ]),
  lift('X6C6i5Y', 'Triceps Dip', 'bodyweight', ['triceps'], ['chest', 'front_delts'], [
    'Hold yourself up on the bars with your body upright and your elbows pointing back.',
    'Lower until your elbows reach about 90 degrees, then push up until your arms are straight.',
  ]),
  lift('82LxxkW', 'Barbell Wrist Curl', 'barbell', ['forearms'], ['biceps'], [
    'Sit with your forearms on your thighs, palms up and wrists just past your knees.',
    'Let the bar roll down toward your fingers, then curl your wrists up as far as they go.',
  ]),
  lift('xNrS20v', 'Barbell Reverse Curl', 'barbell', ['biceps'], ['forearms'], [
    'Hold the bar with your palms facing down and your elbows at your sides.',
    'Curl up with straight wrists, then lower slowly. Expect to use less than on a normal curl.',
  ]),

  // Legs and glutes
  lift('qXTaZnJ', 'Barbell Full Squat', 'barbell', ['glutes'], ['quads', 'hamstrings', 'calves', 'abs'], [
    'Rest the bar on your upper back, stand about shoulder-width and turn your toes out slightly.',
    'Take a breath, brace, and squat as deep as you can with your heels down and back flat.',
    'Stand up by pushing through your whole foot. Set the safety bars just below your lowest point.',
  ]),
  lift('zG0zs85', 'Barbell Front Squat', 'barbell', ['glutes'], ['quads', 'hamstrings', 'calves', 'abs'], [
    'Rest the bar on the front of your shoulders and lift your elbows high to hold it there.',
    'Squat straight down with your chest up, then stand. If your elbows drop, the bar will roll.',
  ]),
  lift('yn8yg1r', 'Dumbbell Goblet Squat', 'dumbbell', ['quads'], ['glutes', 'hamstrings', 'calves'], [
    'Hold one dumbbell upright against your chest with both hands under the top end.',
    'Sit down between your knees until your elbows reach them, then stand up tall.',
  ]),
  lift('2Qh2J1e', 'Sled 45° Leg Press (Side Pov)', 'machine', ['glutes'], ['quads', 'hamstrings', 'calves'], [
    'Sit back with your feet shoulder-width on the plate and release the safety handles.',
    'Lower until your knees are at about 90 degrees, keeping your hips on the seat.',
    'Push through your heels, and stop just before your knees lock.',
  ]),
  lift('Qa55kX1', 'Sled Hack Squat', 'machine', ['glutes'], ['quads', 'hamstrings', 'calves'], [
    'Put your shoulders under the pads and your feet in the middle of the platform.',
    'Unlock the sled, squat down with your back flat on the pad, then drive up without snapping your knees.',
  ]),
  lift('qx4fgX7', 'Dumbbell Single Leg Split Squat', 'dumbbell', ['quads'], ['glutes', 'hamstrings', 'calves'], [
    'Hold the dumbbells at your sides with one foot forward and your back foot up on a bench.',
    'Drop your back knee toward the floor, then push up through your front foot. Do both legs.',
  ]),
  lift('IZVHb27', 'Walking Lunge', 'bodyweight', ['glutes'], ['quads', 'hamstrings', 'calves'], [
    'Take a long step and lower until your back knee is just off the floor.',
    'Push through your front heel and step straight into the next lunge. Keep your chest up.',
  ]),
  lift('aXtJhlg', 'Dumbbell Step-Up', 'dumbbell', ['glutes'], ['quads', 'hamstrings', 'calves'], [
    'Hold the dumbbells at your sides and put one whole foot on a sturdy box or bench.',
    'Stand up on that leg without bouncing off the floor foot, then step down slowly. Do both legs.',
  ]),
  lift('my33uHU', 'Lever Leg Extension', 'machine', ['quads'], ['hamstrings'], [
    'Set the back pad so your knees line up with the machine\'s hinge and the roller sits on your shins.',
    'Straighten your legs, squeeze your thighs for a second, then lower slowly.',
  ]),
  lift('wQ2c4XD', 'Barbell Romanian Deadlift', 'barbell', ['glutes'], ['hamstrings', 'lower_back'], [
    'Stand holding the bar at your thighs with your knees slightly bent.',
    'Push your hips back and slide the bar down your legs until your hamstrings are tight.',
    'Drive your hips forward to stand. Your back stays flat and the bar never touches the floor.',
  ]),
  lift('XlZ4lAC', 'Barbell Good Morning', 'barbell', ['hamstrings'], ['lower_back'], [
    'Place a light bar on your upper back as for a squat and soften your knees.',
    'Bow forward by sending your hips back, stop when your hamstrings pull, then stand up again.',
  ]),
  lift('17lJ1kr', 'Lever Lying Leg Curl', 'machine', ['hamstrings'], ['calves'], [
    'Lie face down with your knees just off the edge of the pad and the roller above your heels.',
    'Curl your heels toward your glutes without lifting your hips, then lower slowly.',
  ]),
  lift('Zg3XY7P', 'Lever Seated Leg Curl', 'machine', ['hamstrings'], ['calves'], [
    'Sit back, line your knees up with the hinge and lock the pad down over your thighs.',
    'Pull your heels under the seat, pause, then let your legs rise slowly until nearly straight.',
  ]),
  lift('qKBpF7I', 'Barbell Glute Bridge', 'barbell', ['glutes'], ['hamstrings', 'lower_back'], [
    'Lie on the floor with your knees bent and a padded bar across your hips.',
    'Push through your heels to lift your hips, squeeze your glutes at the top, then lower.',
  ]),
  lift('UHJlbu3', 'Kettlebell Swing', 'kettlebell', ['glutes'], ['hamstrings', 'abs'], [
    'Start with the kettlebell on the floor in front of you, hinge down and hike it back between your legs.',
    'Snap your hips forward so it floats to chest height. Your arms only guide it.',
    'Let it fall back between your legs and go straight into the next one.',
  ]),
  lift('oHsrypV', 'Lever Seated Hip Adduction', 'machine', ['adductors'], ['hamstrings', 'glutes'], [
    'Sit with the pads against the inside of your knees, opened to a comfortable stretch.',
    'Squeeze your legs together, pause, then open them slowly.',
  ]),
  lift('CHpahtl', 'Lever Seated Hip Abduction', 'machine', ['abductors'], ['glutes', 'hamstrings'], [
    'Sit tall with the pads against the outside of your knees.',
    'Push your knees apart as far as you can, hold for a second, then close slowly.',
  ]),
  lift('8ozhUIZ', 'Barbell Standing Calf Raise', 'barbell', ['calves'], ['hamstrings', 'glutes'], [
    'Stand with the bar on your upper back and the balls of your feet on a low step or plate.',
    'Rise as high as you can on your toes, pause, then lower your heels into a stretch.',
  ]),
  lift('bOOdeyc', 'Lever Seated Calf Raise', 'machine', ['calves'], [], [
    'Sit with the pad on your lower thighs and the balls of your feet on the platform.',
    'Push up onto your toes, pause at the top, then let your heels sink below the platform.',
  ]),

  // Core
  lift('I3tsCnC', 'Hanging Leg Raise', 'bodyweight', ['abs'], [], [
    'Hang from a bar with straight arms and your body still.',
    'Lift your legs until they are level with your hips, then lower slowly. Bend your knees to make it easier.',
  ]),
  lift('8xUv4J7', 'Cable Seated Crunch', 'cable', ['abs'], ['obliques'], [
    'Sit facing away from a high pulley and hold the rope beside your head.',
    'Curl your ribs toward your hips, then uncurl slowly. Pull with your abs, not your arms.',
  ]),
  lift('TFqbd8t', 'Crunch Floor', 'bodyweight', ['abs'], [], [
    'Lie on your back with your knees bent and your fingertips lightly behind your ears.',
    'Curl your shoulders off the floor, breathe out at the top, then lower. Do not pull on your neck.',
  ]),
  lift('NAgVB3t', 'Wheel Rollerout', 'other', ['abs'], ['lower_back'], [
    'Kneel with the wheel under your shoulders, and tighten your abs and glutes.',
    'Roll forward only as far as you can without your lower back dipping, then pull the wheel back.',
  ]),
  lift('XVDdcoj', 'Russian Twist', 'bodyweight', ['abs'], ['obliques'], [
    'Sit with your knees bent and lean back until your abs switch on.',
    'Turn your shoulders to one side, then the other. Hold a weight to make it harder.',
  ]),
  lift('aVs3BR3', 'Cable Twist', 'cable', ['abs'], ['obliques'], [
    'Stand side-on to a pulley at chest height and hold the handle with both hands, arms long.',
    'Turn your body away from the machine, then come back slowly. Do both sides.',
  ]),
]
