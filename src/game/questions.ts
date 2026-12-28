export interface Question {
  text: string
  isTrue: boolean
  /** Shown with the answer, mostly to say what is right when the statement was false. */
  note?: string
}

const yes = (text: string, note?: string): Question => ({ text, isTrue: true, ...(note && { note }) })
const no = (text: string, note?: string): Question => ({ text, isTrue: false, ...(note && { note }) })

/** Add a line to add a question. Keep to facts that will still be true in ten years. */
export const QUESTIONS: readonly Question[] = [
  // Animals
  yes('An octopus has three hearts.'), yes('A group of crows is called a murder.'), no('Bats are blind.', 'They can see, and many also find their way by echo.'),
  no('Spiders are insects.', 'They are arachnids, with eight legs.'), yes('Sea otters hold paws while they sleep.', 'It helps stop them drifting apart.'),
  yes('A snail can have thousands of tiny teeth.'), no('Goldfish forget everything after three seconds.', 'They can remember things for months.'),
  yes('Male seahorses carry the babies.'), no('Ostriches bury their heads in the sand.', 'They lower them to tend their nests.'),
  yes('Wombats make cube-shaped droppings.'), yes('Butterflies can taste with their feet.'), no('A camel stores water in its hump.', 'The hump is mostly fat.'),
  yes('A blue whale is the largest animal ever known to have lived.'), no('Penguins live wild at the North Pole.', 'Wild penguins live almost entirely south of the equator.'),
  yes('Hummingbirds can fly backwards.'), no('All sharks lay eggs.', 'Many give birth to live young.'), yes('Honey bees dance to tell each other where flowers are.'),
  no('A starfish is a fish.', 'It is an echinoderm, related to sea urchins.'), yes('An owl cannot move its eyes in their sockets.', 'It turns its head instead.'),
  no('Koalas are bears.', 'They are marsupials.'), yes('Cows have one stomach with four chambers.'), no('Dolphins are fish.', 'They are mammals.'),
  yes('Axolotls can regrow lost legs.'), yes('Reindeer females can grow antlers.'), no('Tortoises can leave their shells.', 'The shell is part of the skeleton.'),
  yes('Flamingos get their pink colour from their food.'), no('Frogs drink mostly with their tongues.', 'They soak water in through their skin.'), yes('A baby kangaroo is called a joey.'),
  no('Snakes have eyelids.', 'They have clear scales over their eyes.'), yes('The cheetah is the fastest land animal.'),
  // The body
  yes('Adults have fewer bones than babies.', 'Many bones join together as we grow.'), no('Humans use only ten percent of their brains.', 'We use all of it.'),
  yes('The smallest bone in the human body is in the ear.'), no('Your blood is blue until it touches air.', 'It is always red.'), yes('Skin is the largest organ of the human body.'),
  no('Shaving makes hair grow back thicker.'), yes('Your heart is a muscle.'), no('Humans have four lungs.', 'Two is the usual number.'),
  yes('The thigh bone is the longest bone in the body.'), no('Fingernails keep growing after death.', 'The skin around them shrinks.'), yes('Most adults have 32 teeth, counting wisdom teeth.'),
  no('You can catch a cold just from being cold.', 'Colds are caused by viruses.'), yes('Fingerprints form before birth.'), no('Tooth enamel is softer than bone.', 'It is the hardest thing in the body.'),
  yes('Red blood cells carry oxygen.'), no('The human eye has no blind spot.', 'There is one where the nerve leaves each eye.'), yes('Babies are born able to grip a finger.'),
  // Space
  yes('A day on Venus is longer than its year.'), no('The Sun is a planet.', 'It is a star.'), yes('Jupiter is the largest planet in our solar system.'),
  no('Sound travels through empty space.', 'There is nothing there to carry it.'), yes('Saturn is less dense than water.'), no('The Moon makes its own light.', 'It reflects sunlight.'),
  yes('Footprints on the Moon can last for millions of years.', 'There is no wind to blow them away.'), no('Mars is the closest planet to the Sun.', 'Mercury is.'),
  yes('Light from the Sun takes about eight minutes to reach Earth.'), no('Shooting stars are stars that fall.', 'They are bits of rock and dust burning up.'),
  yes('Neptune is farther from the Sun than Uranus.'), no('Earth is the only planet with a moon.', 'Mars, Jupiter and others have them too.'), yes('Mars has the tallest known volcano in the solar system.'),
  no('Summer comes when Earth is closest to the Sun.', 'Seasons come from the tilt of the Earth.'), yes('The Milky Way is a galaxy.'), yes('Uranus spins on its side.'),
  // Places
  no('The capital of Australia is Sydney.', 'It is Canberra.'), yes('Canada has the longest coastline of any country.'), yes('Africa is a continent, not a country.'),
  no('The Amazon River is in Africa.', 'It is in South America.'), yes('Iceland has active volcanoes.'), no('Venice is the capital of Italy.', 'It is Rome.'),
  yes('Russia spans eleven time zones.'), no('Mount Everest is in Europe.', 'It is in Asia, between Nepal and China.'), yes('Vatican City is the smallest country in the world.'),
  no('The capital of Canada is Toronto.', 'It is Ottawa.'), yes('The Dead Sea is so salty that people float easily.'), no('Antarctica has a permanent population of farmers.', 'Mostly scientists and staff, who come and go.'),
  yes('Istanbul lies in both Europe and Asia.'), no('Greenland is larger than Africa.', 'Some maps stretch it. Africa is about 14 times bigger.'), yes('The Great Barrier Reef is off the coast of Australia.'),
  no('Egypt is the only country with pyramids.', 'Sudan and Mexico have many too.'), yes('The Pacific is the largest ocean.'), no('Brazil is a Spanish-speaking country.', 'Its main language is Portuguese.'),
  yes('Japan is made up of thousands of islands.'), no('The capital of Turkey is Istanbul.', 'It is Ankara.'), yes('The Sahara is a hot desert in Africa.'), no('Wales is part of Scotland.'),
  yes('New Zealand has two main islands.'), no('The Nile flows into the Red Sea.', 'It flows into the Mediterranean.'), yes('Lake Superior is one of the Great Lakes.'),
  // Food
  yes('A tomato is a fruit.'), yes('Bananas are berries, but strawberries are not.', 'That is how botanists sort them.'), no('Peanuts grow on trees.', 'They grow underground.'),
  yes('Honey can keep for years without spoiling.'), no('White chocolate contains cocoa solids.', 'Only cocoa butter.'), yes('Chickpeas are the main ingredient in hummus.'),
  no('Carrots give you night vision.', 'They help keep eyes healthy, and no more.'), yes('Tofu is made from soybeans.'), no('Sushi means raw fish.', 'It refers to the seasoned rice.'),
  yes('Raisins are dried grapes.'), no('Pickles are made from courgettes.', 'Usually cucumbers.'), yes('Saffron comes from a flower.'), no('Decaf coffee has no caffeine at all.', 'It keeps a small amount.'),
  yes('Popcorn pops because of water inside the kernel.'), no('Pineapples grow on tall trees.', 'They grow from a plant close to the ground.'), yes('Vanilla comes from an orchid.'),
  yes('Apples float in water.'), no('Brown eggs are healthier than white eggs.', 'The colour depends on the hen.'), yes('Green and black tea come from the same plant.'), no('Marzipan is made from walnuts.', 'It is made from almonds.'),
  // Science
  yes('Water expands when it freezes.'), no('Lightning never strikes the same place twice.', 'Tall buildings are hit many times.'), yes('Diamonds are made of carbon.'),
  no('Glass is made from salt.', 'It is mostly made from sand.'), yes('Sound travels faster in water than in air.'), no('Gold is magnetic.'), yes('Helium is lighter than air.'),
  no('Heavy things always fall faster than light ones.', 'Without air they fall together.'), yes('Hot water can dissolve more sugar than cold water.'), no('Plants breathe in only oxygen.', 'They also take in carbon dioxide.'),
  yes('A rainbow needs both light and water drops.'), no('The chemical symbol for gold is Go.', 'It is Au.'), yes('Bamboo is a kind of grass.'), no('Magnets stick to every metal.', 'Not to copper or aluminium, for example.'),
  yes('Ice floats because it is less dense than water.'), no('Rust is a kind of mould.', 'It is iron joined with oxygen.'), yes('Mercury is a metal that is liquid at room temperature.'),
  yes('Mushrooms are not plants.', 'They are fungi.'), no('An atom is bigger than a cell.', 'A cell holds trillions of atoms.'), yes('Some trees are thousands of years old.'),
  no('Water boils at a higher temperature on top of a mountain.', 'It boils at a lower one.'), yes('The Earth has a core made mostly of iron.'), yes('Thunder is the sound lightning makes.'),
  // History
  no('Napoleon was unusually short.', 'He was about average for his time.'), yes('The first people on the Moon landed in 1969.'), no('Vikings wore horned helmets in battle.', 'There is no good evidence that they did.'),
  yes('The Titanic sank on its first voyage.'), no('The Great Wall of China is easy to see from the Moon.', 'It cannot be seen from there.'), yes('Ancient Romans used heated floors.'),
  no('Shakespeare wrote in the 1800s.', 'He died in 1616.'), yes('The ancient Olympics were held in Greece.'), no('Dinosaurs and early humans lived together.', 'They were over 60 million years apart.'),
  yes('The Berlin Wall came down starting in 1989.'), no('The pyramids at Giza are younger than the Colosseum.', 'They are over 2,000 years older.'), yes('Marie Curie won two Nobel Prizes.'),
  no('Christopher Columbus sailed the Pacific to reach the Americas.', 'He crossed the Atlantic.'), yes('Cleopatra ruled Egypt.'), no('The Wright brothers invented the car.', 'They are known for the first powered aeroplane flight.'),
  yes('The printing press came before the steam engine.'),
  // Numbers and words
  yes('A triangle\'s angles add up to 180 degrees.'), no('One is a prime number.', 'The smallest prime is two.'), yes('Zero is an even number.'), no('A hexagon has eight sides.', 'It has six.'),
  yes('There are 1,440 minutes in a day.'), no('A century is ten years.', 'That is a decade.'), yes('The word "level" reads the same backwards.'), no('A leap year has 367 days.', 'It has 366.'),
  yes('Half of a half is a quarter.'), no('Every square number is even.', 'Nine is not, for one.'), yes('A cube has twelve edges.'), no('The Roman numeral for fifty is C.', 'It is L.'),
  yes('Eleven times eleven is 121.'), no('A dozen is thirteen.', 'That is a baker\'s dozen.'), yes('"Rhythm" has no a, e, i, o or u.'), no('Seven is a factor of thirty.'), yes('A right angle is 90 degrees.'),
  no('A kilometre is longer than a mile.', 'A mile is about 1.6 kilometres.'), yes('Three quarters is the same as 75 percent.'), no('There are 100 seconds in a minute.'),
  // Games, sport and music
  yes('A chessboard has 64 squares.'), no('A football team starts with twelve players on the pitch.', 'In association football it is eleven.'), yes('A standard piano has 88 keys.'),
  no('A violin normally has six strings.', 'It has four.'), yes('Opposite sides of a normal die add up to seven.'), no('In chess, the king is the most powerful piece.', 'The queen can do the most.'),
  yes('Badminton is played with a shuttlecock.'), no('A marathon is exactly 40 kilometres.', 'It is 42.195.'), yes('The Olympic flag has five rings.'), no('A trombone has strings.', 'It is a brass instrument with a slide.'),
  yes('Ice hockey is played with a puck.'), no('Tennis scores go 15, 30, 45.', 'They go 15, 30, 40.'), yes('A deck of cards has four suits.'), no('In golf, the highest score wins.', 'The lowest does.'),
  yes('The bagpipes are a wind instrument.'), no('A basketball hoop is five metres high.', 'It is about three.'), yes('A quartet has four players.'), no('Table tennis is played to 50 points.', 'A game is usually to 11.'),
  // Odds and ends
  yes('The dot over a small i is called a tittle.'), no('Pencils are filled with lead.', 'It is graphite and clay.'), yes('Umbrellas were used for shade before rain.'), no('Black is every colour of light mixed together.', 'That makes white.'),
  yes('Velcro was inspired by burrs stuck to a dog.'), no('A blue moon is always blue.', 'It is the second full moon in a month.'), yes('Paper can be made from cotton.'), no('Mixing blue and yellow paint makes purple.', 'It makes green.'),
  yes('Some lighthouses are older than electric light.'), no('A compass needle points to the sunrise.', 'It points towards magnetic north.'), yes('Most of an iceberg is under water.'), no('Quicksand usually swallows people whole.', 'People float in it.'),
  yes('Snowflakes usually have six sides.'), no('All deserts are hot.', 'Antarctica is a desert.'), yes('Cork comes from the bark of a tree.'), no('Tides are caused mainly by the wind.', 'Mostly by the pull of the Moon.'),
]
