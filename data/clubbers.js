// Demo people for the prototype, taken from the Clubbers design. They are only
// loaded when ENABLE_DEMO_DATA=true. Event ids refer to data/events.js.
// Their pictures are drawn stand-ins; lib/demoPhotos.js swaps in real photos.

const picture = (key, number) => `/images/placeholders/people/${key}-${number}.webp`;

const person = ([key, name, age, pronouns, area, uploads, music, events, bio, willMatch = false]) => ({
  id: `demo-${key}`,
  name,
  age,
  gender: pronouns === "he/him" ? "Man" : "Woman",
  pronouns,
  city: "Dehradun",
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
});

const going = [[10, "going"]];

export const clubbers = [
  ["ananya", "Ananya", 24, "she/her", "Rajpur Road", 4, ["Techno", "Melodic house", "Afro house", "Hindi indie", "Disco"], going, "Architect by day, front-left of the dance floor by night. Usually the one who knows the opener's set. Looking for people who stay till the last track.", true],
  ["kabir", "Kabir", 26, "he/him", "Jakhan", 3, ["Techno", "Drum and bass"], [...going, [13, "going"]], "Always near the speakers and happy to share a ride home."],
  ["ishita", "Ishita", 23, "she/her", "Dalanwala", 5, ["Melodic house", "Disco"], [...going, [12, "going"]], "Here for long warm-up sets and good company."],
  ["rohan", "Rohan", 25, "he/him", "Vasant Vihar", 3, ["Hip-hop", "UK Garage"], [...going, [13, "going"]], "I come for the music and stay for the people."],
  ["meher", "Meher", 22, "she/her", "Sahastradhara Road", 4, ["Afro house", "R&B"], [...going, [11, "going"], [14, "going"]], "New in town and building a crew for weekends.", true],
  ["tanvi", "Tanvi", 24, "she/her", "Race Course", 2, ["Bollywood nights", "Disco"], [...going, [13, "going"], [14, "going"]], "Dancing first, introductions later."],
  ["vihaan", "Vihaan", 25, "he/him", "Clement Town", 3, ["Techno", "Electronic"], [...going, [11, "going"], [12, "going"]], "Warehouse sets, filter coffee and late drives."],
  ["naina", "Naina", 23, "she/her", "Hathibarkala", 4, ["Deep house", "Indie"], [...going, [11, "going"], [12, "going"]], "Photographer who forgets to take photos once the set starts."],
  ["zoya", "Zoya", 26, "she/her", "Prem Nagar", 3, ["Techno", "Electronic"], [[10, "interested"], [11, "going"], [14, "going"]], "Looking for a friendly crowd and a loud floor."],
  ["sanya", "Sanya", 24, "she/her", "Kishan Nagar", 4, ["Disco", "Pop"], [[10, "interested"], [13, "going"], [14, "interested"]], "Sunsets, terraces and anyone who will sing along."],
  ["dev", "Dev", 28, "he/him", "Mussoorie Road", 3, ["Deep house", "Jazz"], [[12, "going"]], "Slow sets, small rooms, good conversation."],
].map(person);
