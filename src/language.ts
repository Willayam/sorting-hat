import { houses, questions, lines } from './stories'

const choice = new URLSearchParams(location.search).get('lang')
export const sv = choice === 'sv' || (choice !== 'en' && navigator.language.toLowerCase().startsWith('sv'))
export const t = (en: string, swedish: string) => (sv ? swedish : en)

// The two captions follow the two beats in each Swedish recording. The short
// prompt stays visible while the player decides. The last two fields are the
// hat's reasons when a choice ends a story.
type Scene = [
  intro: string,
  question: string,
  prompt: string,
  left: string,
  right: string,
  leftEnding?: string,
  rightEnding?: string,
]
const scenes: Record<string, Scene> = {
  dragon: [
    'An egg cracks in your pocket. A tiny dragon!',
    'What do you teach it first? To fly or to talk?',
    'What do you teach your dragon?',
    'Fly',
    'Talk',
  ],
  flight: [
    'Fly! Hold on tight!',
    'Head for the peak where no one’s landed, or try to win a race?',
    'Where do you fly?',
    'The peak',
    'The race',
    'First on that peak! Courage like yours belongs in…',
    'You can already see the trophy. I know that look of determination!',
  ],
  talk: [
    'It can talk! Its first word is… biscuit.',
    'Will you bake together or learn to speak Dragon?',
    'What do you do together?',
    'Bake',
    'Speak Dragon',
    'A biscuit for a new friend. Save me one! Your heart belongs in…',
    'You want to speak Dragon? Even I only know three words. Such curiosity!',
  ],
  mirror: [
    'A magic mirror opens up. You can step right through!',
    'Do you choose the sea or the forest?',
    'Where do you go?',
    'The sea',
    'The forest',
  ],
  sea: [
    'The sea! That tickles my brim.',
    'Will you dive for treasure or captain a ship?',
    'What will you do at sea?',
    'Dive',
    'Be captain',
    undefined,
    'Captain on your very first voyage. You like to set your own course!',
  ],
  dive: [
    'You dive down. An octopus guards the treasure!',
    'Swim up to it, or work out what it’s guarding?',
    'What do you do?',
    'Swim closer',
    'Solve the puzzle',
    'Straight towards eight arms. I haven’t even got one! How brave!',
    'You see a puzzle where others just see tentacles. What a sharp mind!',
  ],
  woods: [
    'Deep in the forest sits a lonely giant.',
    'Invite him to a picnic or ask how he grew so tall?',
    'What do you offer the giant?',
    'A picnic',
    'A question',
    'Nobody should eat alone. Even if they eat fourteen sandwiches!',
    'You want to know how everything fits together. I know just where you belong!',
  ],
  chest: [
    'You spot a chest beneath a loose floorboard.',
    'What do you take? A flying broom or an invisibility cloak?',
    'What do you take?',
    'The broom',
    'The cloak',
  ],
  broom: [
    'Hop on your broom!',
    'Do a loop in front of the school or take a friend for a ride?',
    'How will you fly?',
    'Do a loop',
    'Bring a friend',
    'Upside down in front of the whole school! I held on with every stitch.',
    'Given the chance to fly, you thought of a friend first. That settles it!',
  ],
  cloak: [
    'Invisible! Where did you go?',
    'Sneak into a secret library or a castle?',
    'Where do you sneak in?',
    'The library',
    'The castle',
    'Invisible among a thousand secret books. You could stay there for years!',
  ],
  castle: [
    'A crown lies in the middle of the castle.',
    'Put it on or look for the person who lost it?',
    'What do you do with the crown?',
    'Wear it',
    'Find its owner',
    'A crown on top of a hat? You aim high, my friend!',
    'You thought of the person missing their crown. Everyone needs a friend like you.',
  ],
  attic: [
    'Two things whisper your name in the attic.',
    'A rusty key and a clock that runs backwards. Which do you take?',
    'Which do you take?',
    'The key',
    'The clock',
  ],
  key: [
    'The key opens a door. A ghost stands trembling!',
    'Go into the dark first or hold the ghost’s hand?',
    'What do you do?',
    'Go first',
    'Hold hands',
    'You go first when even a ghost hesitates. An easy choice!',
    'Holding an icy hand to make someone feel safe. That’s true friendship!',
  ],
  time: [
    'Tick, tock… The clock lets you travel through time.',
    'Off to the dinosaurs or into the future?',
    'When do you go?',
    'Dinosaurs',
    'The future',
    'An explorer! You want to see for yourself what others only read about.',
  ],
  future: [
    'You see yourself in the future.',
    'Do you lead the city or invent a new kind of magic?',
    'What do you do in the future?',
    'Lead the city',
    'Invent magic',
    'A whole city follows you. A born leader. It has to be…',
    'Magic nobody has seen before! What an imagination I’m resting on.',
  ],
  cloud: [
    'A tiny cloud has fallen asleep on your pillow.',
    'When it wakes, should it rain sweets or stars?',
    'What should it rain?',
    'Sweets',
    'Stars',
  ],
  sweets: [
    'Ouch! A toffee in my eye!',
    'Open your own sweet shop or invite everyone to a party?',
    'What do you do with the sweets?',
    'Open a shop',
    'Throw a party',
    'You see a whole sweet empire in one toffee. You’ll go far!',
    'So many lovely things to choose from. And you choose to share!',
  ],
  stars: [
    'A star wants to go home.',
    'Ride along in the rocket or guide it with a telescope?',
    'How will you help the star?',
    'Ride the rocket',
    'Use a telescope',
    'All the way into space for one little star. I take my hat off to you!',
    'Among billions of stars, you find just the right path. What a keen eye!',
  ],
  owl: [
    'Psst! An owl has moved into your bag.',
    'Should it carry letters or learn a trick?',
    'What should your owl learn?',
    'Carry letters',
    'Do a trick',
  ],
  letter: [
    'Are there stamps in space?',
    'Who gets your first letter? A lonely friend or someone on another planet?',
    'Who gets your letter?',
    'A friend',
    'An alien',
    'Just think how much one little letter can mean to a friend.',
    'You want to know who lives out there. Tell me the moment they write back!',
  ],
  trick: [
    'The owl preens its wings.',
    'Fly through a ring of lightning or break a maze record?',
    'Which trick will it do?',
    'Fly through',
    'Break a record',
    'Straight through the lightning! I’m shaking to my very tip. Such courage!',
    'You’ve already spotted a shortcut. A little cunning goes a long way!',
  ],
  snowman: [
    'A snowman knocks. It’s the middle of summer!',
    'Take him to the North Pole or build a snow machine?',
    'How will you keep him cool?',
    'North Pole',
    'Snow machine',
  ],
  pole: [
    'Off to the North Pole!',
    'Someone has to read the map and someone has to drive the sled. Which are you?',
    'What’s your job?',
    'Read the map',
    'Drive the sled',
    'Wind, snow and an upside-down map. Yet you find the way. I’m impressed!',
    'You take the lead and show the way. Hang on, snowman!',
  ],
  snow: [
    'Snow in July! The snowman cheers.',
    'Ski down the steepest hill or invite everyone to a snowball fight?',
    'How will you play?',
    'Go skiing',
    'Snowball fight',
    'I can barely look down and you want to go again!',
    'There’s room for everyone on your team. Even a snowman with no legs!',
  ],
  paint: [
    'Here’s a pen. Everything you draw comes to life!',
    'What do you draw first? A door or a monster?',
    'What do you draw?',
    'A door',
    'A monster',
  ],
  door: [
    'The door opens a crack.',
    'Step into an unknown world or visit someone you miss?',
    'Where does the door lead?',
    'A new world',
    'Someone I miss',
    undefined,
    'Of all the places in the world, you choose a person. That tells me everything.',
  ],
  planet: [
    '“Good morning,” says a stone.',
    'Ask how it can talk or where the treasure is?',
    'What do you ask the stone?',
    'How it talks',
    'Where to dig',
    'There’s treasure and there are answers. To you, an answer is worth more than gold.',
    'You know what you want and who to ask. Clever!',
  ],
  monster: [
    'Oh, so many teeth!',
    'Ride the monster or train it to guard your castle?',
    'What do you want it to do?',
    'Give me a ride',
    'Guard my castle',
    'Most people would run away. You ask for a saddle!',
    'A hundred teeth on your side. Nobody’s getting into that castle!',
  ],
  heights: [
    'Two houses call to you…',
    'Would you rather jump first or win the contest?',
    'Which will it be?',
    'Jump first',
    'Win the contest',
  ],
  passage: [
    'One last riddle. A secret door!',
    'Go first or bring a friend?',
    'What do you do?',
    'Go first',
    'Bring a friend',
  ],
  night: [
    'One final test. A new star lights up!',
    'Fly over or look through a telescope?',
    'How do you see the star?',
    'Fly there',
    'Use a telescope',
  ],
  captain: [
    'Hmm… One last thing.',
    'On a magic ship, would you be captain or read the map?',
    'Who are you on the ship?',
    'Be captain',
    'Read the map',
  ],
  prize: [
    'One last question.',
    'A golden cup or a day with your best friend?',
    'Which do you choose?',
    'Golden cup',
    'Day with a friend',
  ],
  book: [
    'I’ve almost got it…',
    'On a free day, do you read a new book or throw a party?',
    'What sounds best?',
    'Read a book',
    'Throw a party',
  ],
}

const other: Record<string, string> = {
  intro0: 'Hmm… So many adventures in here! May I take a closer look?',
  intro1: 'Ah, it’s you! I was wondering when you’d come.',
  intro2: 'Oh! It tickles when you think. Let’s see what’s in here.',
  intro3: 'There we go. It takes a while to smooth out a thousand years of wrinkles.',
  intro4: 'Shh… So many thoughts in one head. Where shall I start?',
  intro5: 'A thought behind your left ear. Just a moment… Got it!',
  intro6: 'Can you hear that? That’s the sound of an adventure beginning.',
  intro7: 'A star told me yesterday that I’d meet you. It was right!',
  turn0: 'Aha… I’m beginning to understand. But there’s more to discover!',
  turn1: 'I’ll remember that. Now, another thought…',
  turn2: 'How interesting… Wait! I see something else.',
  cluedive: 'Straight into the depths for treasure! That’s what I call courage.',
  cluecastle: 'You slipped into the castle unseen. Cunning, very cunning!',
  cluefuture: 'Into the future. You like to stay one step ahead of everyone else!',
  clueplanet: 'A whole unknown world and you fling the door wide open. Such curiosity!',
}
const traits = {
  gryffindor: 'Courage & adventure',
  slytherin: 'Ambition & cunning',
  hufflepuff: 'Friendship & loyalty',
  ravenclaw: 'Wisdom & imagination',
}
export function virtue(id: keyof typeof houses) {
  return t(traits[id], houses[id].virtue)
}
export function secondCaption(id: string) {
  return scenes[id]?.[1]
}

// Keep the Swedish script in stories.ts importable by the local voice tool.
// Only the page replaces what is printed, never the branching or the audio.
export function setLanguage() {
  document.documentElement.lang = sv ? 'sv' : 'en'
  if (sv) {
    document.querySelectorAll<HTMLElement>('[data-sv]').forEach((element) => {
      element.textContent = element.dataset.sv!
    })
    document.querySelectorAll<HTMLElement>('[data-sv-label]').forEach((element) => {
      element.setAttribute('aria-label', element.dataset.svLabel!)
    })
    document.title = 'Sorteringshatten · William Larsten'
    return
  }
  Object.assign(lines, other)
  for (const [id, q] of Object.entries(questions)) {
    if (!scenes[id]) continue
    const [opening, question, prompt, left, right, l, r] = scenes[id]
    q.spoken = lines[id] = opening + ' ' + question
    q.prompt = prompt
    q.choices[0].label = left
    q.choices[1].label = right
    if (l) lines[id + '0'] = l
    if (r) lines[id + '1'] = r
  }
}
