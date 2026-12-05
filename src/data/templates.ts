import type { DefaultCategoryId } from "@/lib/categories";
import type { MemorySource } from "@/lib/types";

/**
 * Template pools used by the generator to produce realistic filler memories.
 * Tokens in braces ({person}, {topic}, …) are replaced from the vocab below.
 */

export interface MemoryTemplate {
  title: string;
  content: string;
  tags: string[];
  source?: MemorySource;
}

export const VOCAB = {
  person: ["Sarah", "Tom", "Mum", "Dad", "Elena", "Marcus", "Priya", "James", "Aisha", "Ben", "Grandma Rose", "Hannah", "Oli", "Dr Hughes", "Kenji"],
  colleague: ["Priya", "James", "Aisha", "Ben", "Hannah", "Oli"],
  friend: ["Elena", "Marcus", "Hannah", "Oli", "Kenji", "Aisha"],
  topic: ["onboarding", "the design system", "search", "pricing", "accessibility", "the mobile app", "research ops", "notifications", "the roadmap", "hiring", "dashboards", "the billing flow"],
  book: ["Atomic Habits", "The Design of Everyday Things", "Four Thousand Weeks", "Range", "The Creative Act", "Deep Work", "Klara and the Sun", "Project Hail Mary", "Sapiens", "How to Take Smart Notes", "Shape Up", "The Overstory"],
  subject: ["typography", "colour theory", "SQL", "TypeScript", "cognitive biases", "graph databases", "bread baking", "watercolour", "negotiation", "sleep science", "vector embeddings", "urban design"],
  city: ["Edinburgh", "Copenhagen", "Bristol", "Barcelona", "Amsterdam", "Berlin", "York", "Porto", "Glasgow", "Kyoto", "Bath", "Liverpool"],
  place: ["Kinder Scout", "the Lake District", "Snowdonia", "Hebden Bridge", "Formby beach", "the Yorkshire Dales", "Malham Cove", "Ilkley Moor", "Ladybower Reservoir", "Edale"],
  venue: ["Albert's Schloss", "the Northern Quarter", "Mackie Mayor", "Kampus", "the Whitworth", "HOME cinema", "Altrincham Market", "the Peak café"],
  project: ["the allotment", "Cortex", "the bookshelf", "the photo archive", "the home server", "the sourdough starter", "the bike", "the zine"],
  idea: ["a habit tracker that forgets", "voice notes that auto-link", "a map of every conversation", "a dinner-party recipe planner", "a calmer email client", "ambient progress bars", "a family story archive", "a reading list that expires"],
  feeling: ["energised", "flat", "grateful", "restless", "quietly proud", "anxious", "content", "overwhelmed", "clear-headed", "nostalgic"],
  food: ["ramen", "a Sunday roast", "dumplings", "tapas", "pho", "a curry", "fish and chips", "homemade pizza"],
} as const;

export type VocabKey = keyof typeof VOCAB;

export const TEMPLATES: Record<DefaultCategoryId, MemoryTemplate[]> = {
  work: [
    { title: "Workshop on {topic}", content: "Ran a two-hour workshop on {topic} with {colleague}. We left with three clear problems and one bold bet. Energy in the room was good.", tags: ["workshop", "northlight"] },
    { title: "Design review: {topic}", content: "Reviewed the latest {topic} concepts. {colleague} pushed back on the density — fair point. Agreed to test two variants next week.", tags: ["design-review", "northlight"] },
    { title: "Shipped {topic} improvements", content: "Small release but users noticed: support tickets about {topic} dropped by around a third in the first week.", tags: ["shipping", "northlight"] },
    { title: "1:1 with {colleague}", content: "{colleague} wants more ownership of {topic}. Agreed they'll lead the next discovery sprint. Note to self: get out of the way.", tags: ["1:1", "leadership"], source: "note" },
    { title: "User interviews — {topic}", content: "Five interviews on {topic}. Recurring theme: people don't trust what they can't undo. Worth a principle.", tags: ["research", "users"] },
    { title: "Offsite planning with {colleague}", content: "Planned next quarter around {topic}. Whiteboard photo saved. Ambitious but doable if we cut scope early.", tags: ["planning", "northlight"], source: "photo" },
    { title: "Interviewed a design candidate", content: "Strong portfolio, great on {topic}. Less sure on collaboration. {colleague} and I disagreed — useful debate.", tags: ["hiring", "leadership"] },
    { title: "Retro after the {topic} launch", content: "What went well: pairing with engineering early. What didn't: we skipped accessibility checks until the final week.", tags: ["retro", "lessons"] },
    { title: "Mentoring session with {colleague}", content: "Talked about presenting work with confidence. Shared the trick of leading with the problem, not the solution.", tags: ["mentoring", "leadership"], source: "conversation" },
    { title: "Prototype for {topic} tested", content: "Clickable prototype tested with eight users. Six completed the task first time. Iterating on the empty states.", tags: ["prototyping", "research"] },
  ],
  people: [
    { title: "Dinner with {friend}", content: "{food} with {friend} at {venue}. Talked for hours about what we'd do if money weren't a factor. {friend} would open a bookshop.", tags: ["friendship", "food"] },
    { title: "Phone call with {person}", content: "Long call with {person}. Mostly catching up, but they mentioned feeling {feeling} lately. Will check in again next week.", tags: ["conversations", "family"], source: "conversation" },
    { title: "Sunday lunch at Mum and Dad's", content: "{food} and the usual debate about the garden. Dad has a new theory about the tomatoes. Mum sent me home with leftovers.", tags: ["family", "mum", "dad"] },
    { title: "Board games with {friend}", content: "Lost three rounds in a row. {friend} is ruthless. Agreed to make it a monthly thing.", tags: ["friendship", "games"] },
    { title: "Babysat Leo", content: "Leo discovered that spoons make noise. Tom and his partner got their first evening out in months.", tags: ["family", "leo", "tom"], source: "photo" },
    { title: "Walk with {friend} at {place}", content: "Proper conversation walking around {place}. {friend} is thinking about changing careers. I mostly listened.", tags: ["friendship", "walking"] },
    { title: "Date night with Sarah", content: "{food} at {venue} and then a film at HOME. Sarah laughed so hard at the trailer that people turned round.", tags: ["sarah", "relationship"] },
    { title: "Visited Grandma Rose", content: "Grandma Rose showed me photos from the 1960s I'd never seen. Scanned twelve of them for the family archive.", tags: ["family", "grandma-rose", "stories"], source: "photo" },
    { title: "Birthday drinks for {friend}", content: "Small group, good playlist. {friend} gave a surprisingly moving speech about the year they'd had.", tags: ["friendship", "celebration"] },
    { title: "Message from an old friend", content: "Kenji got in touch out of nowhere after four years. Picked up exactly where we left off.", tags: ["friendship", "kenji"], source: "conversation" },
  ],
  learning: [
    { title: "Finished '{book}'", content: "Key takeaway from {book}: small, consistent inputs compound far more than occasional bursts. Highlighted around forty passages.", tags: ["books", "reading"] },
    { title: "Notes on {subject}", content: "Spent the evening going deep on {subject}. Made a one-page summary — the act of compressing it is where the learning happens.", tags: ["self-study", "notes"] },
    { title: "Started a course on {subject}", content: "Week one of a short course on {subject}. Already rethinking how I'd approach a project at work.", tags: ["courses"] },
    { title: "Podcast: {subject}", content: "Great episode on {subject}. The guest argued that expertise is mostly pattern recognition over many repetitions.", tags: ["podcasts"], source: "web" },
    { title: "Re-read '{book}'", content: "Different book the second time. What I underlined at 25 is not what I underline now.", tags: ["books", "reading"] },
    { title: "Lecture on {subject}", content: "Evening lecture on {subject} at the university. Packed room. Took notes by hand, which helped.", tags: ["lectures"] },
    { title: "Practised {subject} for an hour", content: "Deliberate practice session on {subject}. Slow and frustrating, then suddenly something clicked.", tags: ["practice", "habits"] },
    { title: "Article saved: {subject}", content: "Saved a long-read on {subject}. Main idea worth keeping: constraints are a creative tool, not a limitation.", tags: ["articles"], source: "web" },
  ],
  ideas: [
    { title: "Idea: {idea}", content: "Shower thought: {idea}. Probably exists already, but the angle of making it calm rather than addictive feels new.", tags: ["product-ideas"], source: "voice" },
    { title: "What if {project} could…", content: "What if {project} documented itself? Every change logged with a photo and a sentence. Low effort, high future value.", tags: ["what-if"] },
    { title: "Sketch: {idea}", content: "Quick sketch of {idea} on the train. Three screens. The second one is the interesting one.", tags: ["sketches", "product-ideas"], source: "photo" },
    { title: "Connecting {subject} and design", content: "There's a link between {subject} and interface design that nobody talks about: both are about managing attention.", tags: ["connections", "design"] },
    { title: "Talk idea: {subject}", content: "Possible talk: 'What designers can learn from {subject}'. Need three concrete stories before it's real.", tags: ["public-speaking", "talk-ideas"] },
    { title: "Business idea from {friend}", content: "{friend} pitched {idea} over coffee. I think the real product is the community around it, not the tool.", tags: ["product-ideas", "conversations"] },
    { title: "Half-formed thought on memory", content: "We don't remember events, we remember the last time we remembered them. Memory is a chain of re-tellings.", tags: ["memory", "cortex"] },
  ],
  health: [
    { title: "{n}km run along the canal", content: "Easy {n}km along the Rochdale Canal. Felt {feeling}. Heart rate stayed low, which is progress.", tags: ["running", "canal"] },
    { title: "Run with Marcus", content: "Hill reps with Marcus. He talked the entire time; I could barely breathe. Training for the next half.", tags: ["running", "marcus"] },
    { title: "Sleep check-in", content: "Average 7h10m this week. Phone out of the bedroom is the single biggest change. Woke up {feeling}.", tags: ["sleep", "habits"] },
    { title: "Yoga class at {venue}", content: "First proper yoga class in months. Humbling. Hamstrings have opinions.", tags: ["yoga", "mobility"] },
    { title: "Check-up with Dr Hughes", content: "Annual check-up. Blood pressure fine, vitamin D low (no surprise in Manchester). Supplements from October to March.", tags: ["check-up", "dr-hughes"] },
    { title: "Hike at {place}", content: "Five hours at {place}. Low cloud, then sudden views. Legs tired, head clear.", tags: ["hiking", "outdoors"], source: "photo" },
    { title: "Meditation streak", content: "Ten minutes every morning this week. Noticing the urge to check my phone rather than just acting on it.", tags: ["meditation", "mental-health", "habits"] },
    { title: "Felt {feeling} all day", content: "No obvious reason. Went for a walk at lunch, which helped a bit. Logging it to see if there's a pattern.", tags: ["mental-health", "mood"], source: "journal" },
  ],
  travel: [
    { title: "Weekend in {city}", content: "Two days in {city}. Best moment was getting lost on purpose and finding a tiny bakery with a queue of locals.", tags: ["trip", "city-break"], source: "photo" },
    { title: "Train to {city}", content: "Window seat, coffee, three hours of uninterrupted reading. Train travel is underrated thinking time.", tags: ["trains", "trip"] },
    { title: "Day trip to {place}", content: "Drove out to {place} with Sarah. Picnic in the car because of the rain. Still lovely.", tags: ["day-trip", "outdoors", "sarah"], source: "photo" },
    { title: "Museum in {city}", content: "Spent an afternoon at a gallery in {city}. One small painting held me for twenty minutes. Didn't take a photo, just looked.", tags: ["art", "museums"] },
    { title: "Work trip to {city}", content: "Two days of meetings in {city}. Managed one evening walk by the water. Hotel room view of a car park.", tags: ["work-travel"] },
    { title: "Camping near {place}", content: "Wild camping near {place}. Stars were absurd. Cold, uncomfortable, would do it again tomorrow.", tags: ["camping", "outdoors"], source: "photo" },
    { title: "Food tour in {city}", content: "Ate far too much in {city}. The highlight was {food} from a stall with no name.", tags: ["food", "trip"] },
  ],
  projects: [
    { title: "Progress on {project}", content: "Good session on {project}. Two hours that felt like twenty minutes — the flow kind of tired.", tags: ["side-project", "making"] },
    { title: "Stuck on {project}", content: "Hit a wall with {project}. Walked away, came back, the answer was obvious. Always the way.", tags: ["side-project", "lessons"] },
    { title: "Allotment update", content: "Harvested the first courgettes. Slugs got the lettuce. Dad says I planted too early; Dad is right.", tags: ["allotment", "gardening"], source: "photo" },
    { title: "Sourdough attempt #{n}", content: "Loaf {n}. Better crumb, crust still too pale. Longer bake at a higher temperature next time.", tags: ["baking", "making"], source: "photo" },
    { title: "Photo archive: {n} scanned", content: "Scanned another batch — {n} photos digitised so far. Started tagging people and places as I go.", tags: ["photo-archive", "family"] },
    { title: "Cortex: graph prototype", content: "Rough prototype of the memory graph. Even with fake data, seeing connections spatially changes how you think about them.", tags: ["cortex", "coding", "graphs"] },
    { title: "Built a bookshelf", content: "Oak shelves for the hallway. Measured twice, still cut one too short. It now holds paperbacks only.", tags: ["woodwork", "making", "home"], source: "photo" },
  ],
  reflections: [
    { title: "Feeling {feeling}", content: "Journal: feeling {feeling} today. Writing it down made it smaller. Noticing it's often tied to how much I slept.", tags: ["mood", "journal"] },
    { title: "Weekly review", content: "Wins: shipped on time, two good runs. Misses: too much screen time, skipped a call with Mum. Next week: protect mornings.", tags: ["weekly-review", "habits"] },
    { title: "On saying no", content: "Turned down a speaking slot. Felt guilty for an hour, then relieved. Saying no to good things makes room for great ones.", tags: ["values", "boundaries"] },
    { title: "Gratitude list", content: "Sarah's laugh. A dry run. {friend}'s message. The light in the flat at 5pm. Coffee that was actually hot.", tags: ["gratitude", "journal"] },
    { title: "Thoughts after talking to {person}", content: "Something {person} said keeps coming back: 'You can't think your way into a new way of living — you have to live your way into it.'", tags: ["conversations", "values"] },
    { title: "Monthly reflection", content: "This month felt {feeling}. More time outdoors helped. Less doom-scrolling would help more.", tags: ["monthly-review"] },
    { title: "What I'm avoiding", content: "Honest list of what I'm putting off: a hard conversation, the tax return, booking the dentist. Did one of three.", tags: ["procrastination", "honesty"] },
  ],
};
