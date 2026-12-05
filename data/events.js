// Demo house parties for the prototype. Dates are set relative to today so the
// listing never goes stale; replace this file with real events before launch.
import { addDays, longDate, shortDate, todayISO } from "@/lib/eventDates";

const samples = [
  {
    id: 1,
    title: "Night Signal: Basement House Party",
    shortTitle: "Night Signal",
    category: "NIGHTLIFE",
    city: "Mumbai",
    inDays: 0,
    venue: "Basement flat, Lower Parel",
    time: "10:00 PM - 4:00 AM",
    price: "₹1,499",
    description:
      "A low-lit basement house party with driving electronic sets from two local DJs. Music starts at eleven and the floor stays full until late. 18+. Partywear.",
    entryConditions: "Carry a government ID. Last entry is at 1:00 AM.",
    image:
      "https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 2,
    title: "Future State: Synth Night at the Loft",
    shortTitle: "Future State",
    category: "NIGHTLIFE",
    city: "Delhi NCR",
    inDays: 1,
    venue: "Private loft, Hauz Khas",
    time: "8:00 PM - 1:00 AM",
    price: "₹999",
    description:
      "A loft party with live synth sets, coloured light and a small dance floor. Come early to claim a corner and meet people before it fills up. 18+. Come as you are.",
    entryConditions: "Show your pass at the door. No re-entry after midnight.",
    image:
      "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 3,
    title: "Rooftop Sessions: Sunset and Wine",
    shortTitle: "Rooftop Sessions",
    category: "NIGHTLIFE",
    city: "Goa",
    inDays: 2,
    venue: "Terrace villa, Assagao",
    time: "6:00 PM - 10:00 PM",
    price: "₹1,999",
    description:
      "A sunset terrace get-together with acoustic music, wine and small plates. Seating is limited, so arrive early for the best spot. 21+. Smart casual.",
    entryConditions: "Carry a government ID. Seating is limited.",
    image:
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 4,
    title: "Late Set: Friends of Friends",
    shortTitle: "Late Set",
    category: "NIGHTLIFE",
    city: "Bengaluru",
    inDays: 4,
    venue: "Terrace flat, Indiranagar",
    time: "8:00 PM - 12:00 AM",
    price: "Free",
    description:
      "A relaxed free hangout for people new to the city. Bring a snack to share, pick a song for the queue and stay as long as you like. 18+. Casual.",
    entryConditions: "Arrive by 9:00 PM. Be kind to the neighbours.",
    image:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 5,
    title: "Blue Hour: Jazz in the Living Room",
    shortTitle: "Blue Hour",
    category: "NIGHTLIFE",
    city: "Pune",
    inDays: 6,
    venue: "Apartment, Koregaon Park",
    time: "8:00 PM - 12:00 AM",
    price: "₹1,750",
    description:
      "A living-room jazz night with a live horn player, a short cocktail menu and room for only a few guests. 21+. Smart casual.",
    entryConditions: "Carry a government ID. Last entry is at 10:00 PM.",
    image:
      "https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 6,
    title: "After Dark: House and Techno",
    shortTitle: "After Dark",
    category: "NIGHTLIFE",
    city: "Mumbai",
    inDays: 9,
    venue: "Studio house, Mahalaxmi",
    time: "10:00 PM - 4:00 AM",
    price: "₹2,499",
    description:
      "A late house party with two rooms of house and techno. Expect a big sound system, minimal lighting and a crowd that stays until the end. 18+. Partywear.",
    entryConditions: "Carry a government ID. No re-entry after 2:00 AM.",
    image:
      "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 7,
    title: "Neon Garden: Lawn Party",
    shortTitle: "Neon Garden",
    category: "NIGHTLIFE",
    city: "Goa",
    inDays: 13,
    venue: "Garden bungalow, Anjuna",
    time: "7:00 PM - 1:00 AM",
    price: "₹5,500",
    description:
      "A garden party with neon decor, confetti at midnight and DJs out on the lawn. Come in a group and make a night of it. 18+. Wear something bright.",
    entryConditions: "Carry a government ID. No outside drinks.",
    image:
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 8,
    title: "Supper Club: Dinner and Vinyl",
    shortTitle: "Supper Club",
    category: "NIGHTLIFE",
    city: "Mumbai",
    inDays: 20,
    venue: "Heritage home, Bandra",
    time: "7:30 PM - 11:00 PM",
    price: "Free",
    description:
      "A home dinner at a long shared table, with vinyl playing through the evening. Courses are served together, so please arrive on time. 21+. Smart casual.",
    entryConditions: "Share dietary needs when you request your spot. Seating starts at 7:30 PM.",
    image:
      "https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 9,
    title: "Frequency: Open House Rave",
    shortTitle: "Frequency",
    category: "NIGHTLIFE",
    city: "Hyderabad",
    inDays: 30,
    venue: "Duplex, Jubilee Hills",
    time: "9:00 PM - 3:00 AM",
    price: "₹3,499",
    description:
      "A high-energy open house with a rotating line-up of friends on the decks. Loud, friendly and easy to join even if you come alone. 18+. Come as you are.",
    entryConditions: "Carry a government ID. Last entry is at midnight.",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=90",
  },
  {
    id: 10,
    title: "Saturday Tribe: Techno at The Vault",
    shortTitle: "Saturday Tribe",
    category: "NIGHTLIFE",
    city: "Dehradun",
    inDays: 0,
    venue: "The Vault, Rajpur Road",
    time: "10:00 PM - 3:00 AM",
    price: "₹999",
    description:
      "A Saturday house party with techno and melodic house from local DJs. 18+. Come as you are.",
    entryConditions: "Carry a government ID.",
    image: "/images/placeholders/f1.svg",
  },
  {
    id: 11,
    title: "Boiler Room 3.0: Hangar Session",
    shortTitle: "Boiler Room 3.0",
    category: "NIGHTLIFE",
    city: "Dehradun",
    inDays: 0,
    venue: "Hangar 9, Sahastradhara Road",
    time: "11:00 PM - 4:00 AM",
    price: "₹1,499",
    description:
      "A late session with the decks in the middle of the room. 18+. Wear something comfortable.",
    entryConditions: "Carry a government ID.",
    image: "/images/placeholders/f2.svg",
  },
  {
    id: 12,
    title: "Deep Hours: Loft Session",
    shortTitle: "Deep Hours",
    category: "NIGHTLIFE",
    city: "Dehradun",
    inDays: 0,
    venue: "Loft 33, Jakhan",
    time: "10:30 PM - 3:00 AM",
    price: "₹799",
    description:
      "Slow, warm deep house in a small loft. 21+. Smart casual.",
    entryConditions: "Carry a government ID.",
    image: "/images/placeholders/f3.svg",
  },
  {
    id: 13,
    title: "Desi Bass: Basement Social",
    shortTitle: "Desi Bass",
    category: "NIGHTLIFE",
    city: "Dehradun",
    inDays: 0,
    venue: "Basement Social, Dalanwala",
    time: "10:30 PM - 3:00 AM",
    price: "₹699",
    description:
      "Desi bass and Bollywood edits in a friendly basement room. 18+. Casual.",
    entryConditions: "Carry a government ID.",
    image: "/images/placeholders/f4.svg",
  },
  {
    id: 14,
    title: "Sunset Sessions: Terrace Party",
    shortTitle: "Sunset Sessions",
    category: "NIGHTLIFE",
    city: "Dehradun",
    inDays: 1,
    venue: "Terrace 21, Malsi",
    time: "5:00 PM - 10:00 PM",
    price: "Free",
    description:
      "An early terrace party that winds down after dark. 18+. Bring a layer.",
    entryConditions: "Carry a government ID.",
    image: "/images/placeholders/f5.svg",
  },
];

const today = todayISO();

export const events = samples.map(({ inDays, ...event }) => {
  const dateISO = addDays(today, inDays);
  return { ...event, dateISO, date: shortDate(dateISO), fullDate: longDate(dateISO) };
});

// The date and photo of a sample event, for demo groups and clubbers that mention it.
export function sampleEvent(shortTitle) {
  return events.find((event) => event.shortTitle === shortTitle);
}

export const eventCities = [
  "Dehradun",
  "Mumbai",
  "Delhi NCR",
  "Bengaluru",
  "Goa",
  "Pune",
  "Hyderabad",
  "Kolkata",
  "Chennai",
];
