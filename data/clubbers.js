// Demo people for the prototype, taken from the Clubbers design. They are only
// loaded when ENABLE_DEMO_DATA=true. Event ids refer to data/events.js.
// Their pictures are drawn stand-ins; lib/demoPhotos.js swaps in real photos.

const picture = (key, number) => `/images/placeholders/people/${key}-${number}.webp`;

function extrasFor(key) {
  const [work = "", hometown = "", languages = "", drinks = "", smokes = "", prompts = []] = details[key] || [];
  return { work, hometown, languages, drinks, smokes, prompts: prompts.map(([question, answer]) => ({ question, answer })) };
}

const person = ([key, name, age, pronouns, area, uploads, music, events, bio, willMatch = false, { city = "Dehradun", showInClubbers = true } = {}]) => ({
  id: `demo-${key}`,
  name,
  age,
  gender: pronouns === "he/him" ? "Man" : "Woman",
  pronouns,
  city,
  area,
  image: picture(key, 1),
  media: Array.from({ length: uploads }, (_, index) => ({
    id: `demo-${key}-${index + 1}`,
    type: "image",
    src: picture(key, index + 1),
    alt: `Illustration of ${name}, picture ${index + 1}`,
  })),
  music,
  events: events.map(([eventId, status]) => ({ eventId, status })),
  bio,
  willMatch,
  showInClubbers,
  ...extrasFor(key),
});

const going = [[10, "going"]];

// The hand-written parts of each demo profile: work, hometown, languages,
// drinking, smoking, and prompts as [question, answer]. Some are left short on
// purpose, so cards with fewer tiles show too.
const MY_NIGHT = "My ideal night out";
const SONG = "The song that gets me on the floor";
const FIND = "Find me at the party";
const AFTER = "After the party, we're getting";
const FLAG = "A green flag in a party buddy";
const SET = "The best set I've ever heard";
const ALONG = "We'll get along if";
const MOVE = "My go-to dance move";
const details = {
  ananya: ["Architect", "Lucknow", "Hindi, English", "Sometimes", "No", [[FIND, "Front left, right by the speaker, mouthing the drop before it lands."], [SET, "A four-hour closing set in a Goa warehouse. Nobody left."], [AFTER, "Maggi from the stall outside, no debate."]]],
  kabir: ["Product designer", "Dehradun", "Hindi, English, Punjabi", "Yes", "No", [[SONG, "Anything with a rolling bassline after midnight."], [ALONG, "You don't mind leaving at 4 and getting chai at 4:30."]]],
  ishita: ["Content writer", "Mussoorie", "Hindi, English", "Sometimes", "No", [[MY_NIGHT, "A long warm-up set, a small crowd and a terrace to cool off on."], [FLAG, "Checks everyone has a ride home before the last song."]]],
  rohan: ["Physiotherapist", "Delhi", "Hindi, English", "Yes", "Sometimes", [[MOVE, "The two-step that turns into a full routine by the second chorus."]]],
  meher: ["Masters student", "Chandigarh", "Punjabi, Hindi, English", "Sometimes", "No", [[ALONG, "You're new in town too and want a weekend crew."], [FIND, "Near the bar, asking strangers what the opener just played."]]],
  tanvi: ["Dance teacher", "Haridwar", "Hindi, English", "No", "No", [[MOVE, "I teach this for a living. Ask and I will show you."], [SONG, "Any Bollywood remix with a horn section."]]],
  vihaan: ["Backend engineer", "Pune", "Marathi, Hindi, English", "Sometimes", "No", [[SET, "A sunrise techno set that ended with the whole room clapping."], [AFTER, "Filter coffee and a long drive up to the viewpoint."]]],
  naina: ["Photographer", "Shimla", "Hindi, English", "Sometimes", "No", [[FIND, "Wherever the light is good, camera forgotten in my bag."], [MY_NIGHT, "Deep house, low lights, people who actually dance."]]],
  zoya: ["Graphic designer", "Aligarh", "Urdu, Hindi, English", "Yes", "No", [[ALONG, "You think the loudest room is the best room."]]],
  sanya: ["Hotel manager", "Rishikesh", "Hindi, English", "Sometimes", "No", [[SONG, "The one everyone pretends not to know but sings anyway."], [AFTER, "Parathas at the place that opens at five."]]],
  dev: ["Jazz pianist", "Kolkata", "Bengali, Hindi, English", "Sometimes", "Sometimes", [[MY_NIGHT, "A small room, a good sound system and a slow build."]]],
  aarav: ["Sound engineer", "Dehradun", "Hindi, English", "Yes", "No", [[FLAG, "Wears earplugs and offers you a pair."], [SET, "Any set where the low end is tuned properly. Rarer than you think."]]],
  myra: ["Nutritionist", "Jaipur", "Hindi, English", "No", "No", [[FIND, "Dancing with a water bottle and handing out spares."], [MOVE, "Shoulders first, feet follow."]]],
  arjun: ["Photography student", "Roorkee", "Hindi, English", "Sometimes", "No", [[ALONG, "You're happy to find a quiet corner between sets."]]],
  diya: ["UX researcher", "Bengaluru", "Kannada, Hindi, English", "Sometimes", "No", [[MY_NIGHT, "Melodic house until sunrise, then chai and a walk."], [SONG, "Anything that builds for three minutes before it drops."]]],
  kiara: ["Pilates instructor", "Mumbai", "Hindi, English", "No", "No", [[MOVE, "Perfect balance, terrible rhythm. I own it."]]],
  aditya: ["Chef", "Dehradun", "Hindi, English, Garhwali", "Yes", "No", [[AFTER, "Back to mine. I'm cooking for everyone."], [FLAG, "Eats before going out. Respect."]]],
  riya: ["Design student", "Indore", "Hindi, English", "Sometimes", "No", [[FIND, "Under the lights, filming the visuals for my portfolio."]]],
  ishaan: ["Financial analyst, weekend DJ", "Dehradun", "Hindi, English", "Sometimes", "No", [[SET, "My own, obviously. Ask me about the transition at 1:40."], [ALONG, "You request a song and actually dance when I play it."]]],
  anika: ["Teacher", "Nainital", "Hindi, English", "No", "No", [[FIND, "Always early, always at the front. Say hi."], [MY_NIGHT, "Doors at ten, dancing by ten past."]]],
  samar: ["Coffee cart owner", "Dehradun", "Hindi, English", "Sometimes", "No", [[AFTER, "Coffee. I bring the beans."]]],
  tara: ["Journalist", "Allahabad", "Hindi, English", "Sometimes", "No", [[SONG, "Anything I can sing along to, badly."]]],
  nikhil: ["Software developer", "Hyderabad", "Telugu, Hindi, English", "Yes", "No", [[FIND, "In the bar queue making friends."]]],
  simran: ["Event planner", "Amritsar", "Punjabi, Hindi, English", "Sometimes", "No", [[FLAG, "Keeps track of the group without being asked."]]],
  yash: ["Logistics coordinator", "Dehradun", "Hindi, English", "No", "No", [[ALONG, "You need a lift. I've got a car and a playlist."]]],
  varun: ["Civil engineer", "Meerut", "Hindi, English", "Sometimes", "No", [[ALONG, "You can talk me into Boiler Room this weekend."], [SONG, "Melodic techno with a long breakdown."]]],
  ira: ["Yoga teacher", "Goa", "Konkani, Hindi, English", "No", "No", [[MY_NIGHT, "A sunset set outdoors, barefoot if they let me."]]],
  rhea: ["Fashion student", "Ludhiana", "Punjabi, Hindi, English", "Sometimes", "No", [[MOVE, "Full bhangra the second the dhol comes in."], [FIND, "Front row at Desi Bass, voice gone by midnight."]]],
  kunal: ["Architect", "Ahmedabad", "Gujarati, Hindi, English", "Sometimes", "No", [[SET, "A tiny jazz-house set in a basement in Bengaluru."]]],
  neha: ["Marketing associate", "Dehradun", "Hindi, English", "Sometimes", "No", [[ALONG, "You'll come to Desi Bass with me so I'm not going alone."]]],
  kavya: ["Data analyst", "Pauri", "Hindi, English, Garhwali", "Sometimes", "No", [[MY_NIGHT, "No plan, a good group, and whichever room is loudest."], [FLAG, "Says yes to last-minute plans."]]],
  aryan: ["Mechanical engineer", "Kanpur", "Hindi, English", "Yes", "No", [[ALONG, "You show me where the good nights in Dehradun are."]]],
  pooja: ["Doctor", "Haldwani", "Hindi, English", "No", "No", [[FIND, "Near the opener, before it gets crowded."]]],
  rehan: ["Sound designer", "Srinagar", "Kashmiri, Urdu, Hindi, English", "Sometimes", "Sometimes", [[SET, "A UK garage set in a Delhi basement that I still think about."], [AFTER, "Kahwa and a long talk about the set."]]],
};

export const clubbers = [
  ["ananya", "Ananya", 24, "she/her", "Rajpur Road", 4, ["Techno", "Melodic house", "Afro house", "Hindi indie", "Disco"], going, "Architect by day, front-left of the dance floor by night. Usually the one who knows the opener's set. Looking for people who stay till the last track.", true],
  ["kabir", "Kabir", 26, "he/him", "Jakhan", 3, ["Techno", "Drum and bass"], [...going, [13, "going"]], "Always near the speakers and happy to share a ride home.", true],
  ["ishita", "Ishita", 23, "she/her", "Dalanwala", 5, ["Melodic house", "Disco"], [...going, [12, "going"]], "Here for long warm-up sets and good company.", true],
  ["rohan", "Rohan", 25, "he/him", "Vasant Vihar", 3, ["Hip-hop", "UK Garage"], [...going, [13, "going"]], "I come for the music and stay for the people.", true],
  ["meher", "Meher", 22, "she/her", "Sahastradhara Road", 4, ["Afro house", "R&B"], [...going, [11, "going"], [14, "going"]], "New in town and building a crew for weekends.", true],
  ["tanvi", "Tanvi", 24, "she/her", "Race Course", 2, ["Bollywood nights", "Disco"], [...going, [13, "going"], [14, "going"]], "Dancing first, introductions later.", true],
  ["vihaan", "Vihaan", 25, "he/him", "Clement Town", 3, ["Techno", "Electronic"], [...going, [11, "going"], [12, "going"]], "Warehouse sets, filter coffee and late drives.", true],
  ["naina", "Naina", 23, "she/her", "Hathibarkala", 4, ["Deep house", "Indie"], [...going, [11, "going"], [12, "going"]], "Photographer who forgets to take photos once the set starts.", true],
  ["zoya", "Zoya", 26, "she/her", "Prem Nagar", 3, ["Techno", "Electronic"], [[10, "interested"], [11, "going"], [14, "going"]], "Looking for a friendly crowd and a loud floor.", true],
  ["sanya", "Sanya", 24, "she/her", "Kishan Nagar", 4, ["Disco", "Pop"], [[10, "interested"], [13, "going"], [14, "interested"]], "Sunsets, terraces and anyone who will sing along."],
  ["dev", "Dev", 28, "he/him", "Mussoorie Road", 3, ["Deep house", "Jazz"], [[12, "going"]], "Slow sets, small rooms, good conversation.", true],
  ["aarav", "Aarav", 27, "he/him", "Ballupur", 3, ["Techno", "House"], [...going, [11, "going"]], "Sound engineer. I will tell you which speaker is slightly out of phase."],
  ["myra", "Myra", 24, "she/her", "Dalanwala", 4, ["Afro house", "Disco"], [...going, [14, "going"]], "Dance floor regular, usually with a water bottle and a plan.", true],
  ["arjun", "Arjun", 25, "he/him", "Rajpur Road", 3, ["Techno", "Drum and bass"], [...going, [13, "going"]], "Photography student. Finds the best corner of every venue.", true],
  ["diya", "Diya", 23, "she/her", "Jakhan", 4, ["Melodic house", "Indie"], [...going, [12, "going"]], "Here for the sunrise set and the chai after.", true],
  ["kiara", "Kiara", 25, "she/her", "Race Course", 3, ["Deep house", "R&B"], [...going, [12, "going"]], "Pilates teacher, late-night dancer. Balance, apparently."],
  ["aditya", "Aditya", 29, "he/him", "Mussoorie Road", 3, ["Jazz", "Deep house"], [...going, [12, "going"]], "Chef. Will feed the whole group before the doors open."],
  ["riya", "Riya", 22, "she/her", "Clement Town", 4, ["Techno", "Electronic"], [...going, [11, "going"]], "Design student chasing loud rooms and good lighting.", true],
  ["ishaan", "Ishaan", 26, "he/him", "Vasant Vihar", 3, ["Hip-hop", "Techno"], [...going, [13, "going"]], "Weekend DJ, weekday spreadsheet person.", true],
  ["anika", "Anika", 24, "she/her", "Hathibarkala", 4, ["Techno", "Melodic house"], [...going, [11, "going"], [14, "going"]], "Always early, always at the front. Say hi.", true],
  ["samar", "Samar", 27, "he/him", "Premnagar", 3, ["Afro house", "UK Garage"], [...going, [14, "going"]], "Runs a small coffee cart. Knows everyone by their order."],
  ["tara", "Tara", 25, "she/her", "Sahastradhara Road", 3, ["Disco", "Bollywood nights"], [...going, [13, "going"]], "Singing along to every word, usually off-key."],
  ["nikhil", "Nikhil", 28, "he/him", "Dalanwala", 3, ["Techno", "Indie"], [...going, [11, "going"]], "Software by day, queue-for-the-bar by night."],
  ["simran", "Simran", 23, "she/her", "Kishan Nagar", 3, ["Pop", "R&B"], [...going, [14, "going"]], "Collects wristbands. Has a drawer full of them."],
  ["yash", "Yash", 26, "he/him", "Ballupur", 3, ["Hip-hop", "Electronic"], [[10, "interested"], [13, "going"]], "Ride organiser: tell me where you live and I will sort a lift."],

  // One or more of each City case. The demo account goes to Saturday Tribe (10)
  // and is interested in Boiler Room 3.0 (11) and Sunset Sessions (14).
  // Interests: linked to one of the demo account's other nights.
  ["varun", "Varun", 27, "he/him", "Race Course", 3, ["Techno", "Melodic house"], [[11, "interested"]], "Still deciding on Boiler Room. Convince me."],
  ["ira", "Ira", 24, "she/her", "Rajpur Road", 3, ["Afro house", "Disco"], [[14, "going"]], "Sunset sets are the whole point of weekends."],
  // City: only at Dehradun parties the demo account is not on.
  ["rhea", "Rhea", 25, "she/her", "Jakhan", 3, ["Hip-hop", "Bollywood nights"], [[13, "going"]], "Desi Bass every time. I know all the words.", true],
  ["kunal", "Kunal", 28, "he/him", "Vasant Vihar", 3, ["Deep house", "Jazz"], [[12, "interested"]], "Architect. Prefers small rooms with a good sound system."],
  ["neha", "Neha", 23, "she/her", "Dalanwala", 3, ["Pop", "Hip-hop"], [[13, "interested"]], "Thinking about Desi Bass if I can find a crew."],
  // City, last: in Dehradun with no plans yet.
  ["kavya", "Kavya", 24, "she/her", "Hathibarkala", 3, ["Techno", "Indie"], [], "No plans this weekend yet. Open to whatever is loudest."],
  ["aryan", "Aryan", 26, "he/him", "Ballupur", 3, ["Afro house", "House"], [], "New to Dehradun and looking for people to go out with."],
  ["pooja", "Pooja", 25, "she/her", "Clement Town", 3, ["Melodic house", "Disco"], [], "Will go anywhere with a good opener and a friendly crowd."],
  ["rehan", "Rehan", 29, "he/him", "Mussoorie Road", 3, ["Deep house", "UK Garage"], [], "Weekends are free. Tell me where the good room is."],
  // Never shown: "Show me in Clubbers" turned off.
  ["mira", "Mira", 24, "she/her", "Race Course", 2, ["Disco"], [], "Hidden from Clubbers.", false, { showInClubbers: false }],
  ["rahul", "Rahul", 27, "he/him", "Jakhan", 2, ["Techno"], going, "Hidden from Clubbers.", false, { showInClubbers: false }],
  // Never shown on a Dehradun night: they live in Mumbai.
  ["omar", "Omar", 26, "he/him", "", 2, ["Hip-hop"], [], "Mumbai, no plans yet.", false, { city: "Mumbai" }],
  ["leela", "Leela", 25, "she/her", "", 2, ["Techno"], [[1, "going"]], "Mumbai regular.", false, { city: "Mumbai" }],
].map(person);

// Sample door check-ins for demo people, who have no real ones: ever, and in
// the last 90 days. Shows each band of lib/nightsOut.mjs; everyone else has
// fewer than 3, so no badge.
export const demoNightsOut = {
  "demo-ananya": { total: 14, recent: 9 },
  "demo-anika": { total: 6, recent: 4 },
  "demo-kabir": { total: 4, recent: 1 },
  "demo-aarav": { total: 11, recent: 8 },
  "demo-varun": { total: 5, recent: 3 },
};

// Who is already connected to a new demo account. "vibe" is a mutual vibe that
// nobody has messaged yet; "chat" already has a conversation (them: 1 means
// they sent the last message and it has not been read).
export const connections = {
  tara: { type: "vibe", event: "Saturday Tribe" },
  aditya: { type: "vibe", event: "Saturday Tribe" },
  simran: { type: "vibe", event: "Saturday Tribe" },
  kiara: { type: "chat", event: "Saturday Tribe", unread: true, messages: [["them", "Hey! Saw you are going to Saturday Tribe too", 190], ["me", "Yes! Do you know the lineup yet?", 175], ["them", "Opener starts at 10. Want to meet by the bar around 9:30?", 20]] },
  samar: { type: "chat", event: "Saturday Tribe", messages: [["me", "Hey Samar, are you doing Saturday Tribe?", 1500], ["them", "Always. I will bring the good coffee for after", 1440], ["me", "Perfect, see you there", 1430]] },
  nikhil: { type: "chat", event: "Saturday Tribe", unread: true, messages: [["them", "Techno fan too? Who are you most excited for?", 55], ["them", "I am saving a spot near the speakers", 50]] },
  yash: { type: "chat", event: "Saturday Tribe", messages: [["them", "Need a ride from Rajpur Road?", 4300], ["me", "That would be great, thank you", 4200], ["them", "Done. Leaving at 9, message me your pin", 4180]] },
  aarav: { type: "chat", event: "Saturday Tribe", messages: [["me", "Your sound tip about standing left of centre, is that real?", 300], ["them", "100%. The mix is cleanest there.", 280]] },
};
