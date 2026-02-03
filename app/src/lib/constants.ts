import type {
  Post,
  Conversation,
  SubwayColor,
  Borough,
  AirportCode,
} from './types'

// ---------------------------------------------------------------------------
// Subway line map: color -> line letters/numbers
// ---------------------------------------------------------------------------
export const SUBWAY_LINES: Record<SubwayColor, string[]> = {
  red: ['1', '2', '3'],
  lightgreen: ['4', '5', '6'],
  blue: ['A', 'C', 'E'],
  orange: ['B', 'D', 'F', 'M'],
  green: ['G'],
  gray: ['L'],
  brown: ['J', 'Z'],
  yellow: ['N', 'Q', 'R', 'W'],
  purple: ['7'],
  cyan: ['S'],
}

// ---------------------------------------------------------------------------
// MTA color hex codes for each subway color group
// ---------------------------------------------------------------------------
export const MTA_COLORS: Record<SubwayColor, string> = {
  red: '#ee352e',
  lightgreen: '#00933c',
  blue: '#0039a6',
  orange: '#ff6319',
  green: '#6cbe45',
  gray: '#a7a9ac',
  brown: '#996633',
  yellow: '#fccc0a',
  purple: '#b933ad',
  cyan: '#808183',
}

// ---------------------------------------------------------------------------
// Rail lines
// ---------------------------------------------------------------------------
export const METRO_NORTH_LINES: string[] = ['New Haven', 'Hudson', 'Harlem']

export const LIRR_LINES: string[] = [
  'Babylon',
  'Belmont Park',
  'Far Rockaway',
  'Hempstead',
  'Long Beach',
  'Montauk',
  'Oyster Bay',
  'Port Jefferson',
  'Port Washington',
  'Ronkonkoma/Greenport',
]

// ---------------------------------------------------------------------------
// Available dates
// ---------------------------------------------------------------------------
export const AVAILABLE_DATES: string[] = [
  'Today',
  'Jan 27',
  'Jan 26',
  'Jan 25',
  'Jan 24',
]

// ---------------------------------------------------------------------------
// Boroughs (for bus routes)
// ---------------------------------------------------------------------------
export const BOROUGHS: Borough[] = [
  'Brooklyn',
  'Queens',
  'Manhattan',
  'The Bronx',
  'Staten Island',
]

// ---------------------------------------------------------------------------
// Airports
// ---------------------------------------------------------------------------
export const AIRPORTS: { code: AirportCode; name: string }[] = [
  { code: 'LGA', name: 'LaGuardia Airport' },
  { code: 'JFK', name: 'John F. Kennedy Airport' },
  { code: 'EWR', name: 'Newark Liberty Airport' },
]

// ---------------------------------------------------------------------------
// Sample posts
// ---------------------------------------------------------------------------
export const SAMPLE_POSTS: Post[] = [
  // --- Location posts: Today (1-35) ---
  { id: '1', author: 'Sarah', seeking: 'male', location: 'The Commodore', lat: 40.7141, lng: -73.9502, date: 'Today', content: "I'm the brunette that complimented your blue jacket", postType: 'location', verificationQuestion: 'What color was my jacket?' },
  { id: '2', author: 'Mike', seeking: 'female', location: 'The Commodore', lat: 40.7141, lng: -73.9502, date: 'Today', content: 'You were at the large circle table with a big group of people, we locked eyes a couple of times', postType: 'location' },
  { id: '3', author: 'Emma', seeking: 'male', location: 'Skinny Dennis', lat: 40.7154, lng: -73.9573, date: 'Today', content: 'You held the door for me but you were leaving! I think you were wearing a Yankees jersey', postType: 'location' },
  { id: '4', author: 'Alex', seeking: 'female', location: 'The Strand', lat: 40.7334, lng: -73.9908, date: 'Today', content: "I'm the one that said 'ooh Miranda July' when you past me, you laughed", postType: 'location' },
  { id: '5', author: 'Luna', seeking: 'male', location: 'Prince St Pizza', lat: 40.7229, lng: -73.9948, date: 'Today', content: 'Long line, you were with your boys, wearing a green ALD hat', postType: 'location', verificationQuestion: 'What color was my hat?' },
  { id: '6', author: 'Dom', seeking: 'female', location: "George & Jack's", lat: 40.7167, lng: -73.9595, date: 'Today', content: 'thin frames glasses, great smile, long brown hair, we had about 8.5 pints of Guinness together, I have your vape but not your number', postType: 'location' },
  { id: '7', author: 'Maya', seeking: 'male', location: 'McCarren Park', lat: 40.7197, lng: -73.9520, date: 'Today', content: 'You were jogging with your dog, a golden retriever. We smiled at each other by the track', postType: 'location', verificationQuestion: 'What breed was my dog?' },
  { id: '8', author: 'Tyler', seeking: 'female', location: 'The Narrows', lat: 40.7028, lng: -73.9237, date: 'Today', content: 'You ordered the negroni, I had the old fashioned. We talked about Brooklyn bands', postType: 'location' },
  { id: '9', author: 'Zara', seeking: 'male', location: "Bo's Bagels", lat: 40.7282, lng: -73.9815, date: 'Today', content: 'You let me have the last everything bagel. We both laughed about it', postType: 'location', verificationQuestion: 'What kind of bagel did I get?' },
  { id: '10', author: 'Jordan', seeking: 'female', location: 'Lexington Ave & 67th St', lat: 40.7654, lng: -73.9654, date: 'Today', content: 'Crosswalk light turned green but we kept talking. You had the blue headphones', postType: 'location' },
  { id: '11', author: 'Priya', seeking: 'male', location: 'Domino Park', lat: 40.7168, lng: -73.9628, date: 'Today', content: 'You were reading on the bench facing the water. I walked past you three times', postType: 'location' },
  { id: '12', author: 'Chris', seeking: 'female', location: 'The Metropolitan Museum', lat: 40.7794, lng: -73.9632, date: 'Today', content: 'We both stood in front of the Van Gogh for like 20 minutes. You noticed me noticing you', postType: 'location', verificationQuestion: 'Which painting were we standing in front of?' },
  { id: '13', author: 'Leah', seeking: 'male', location: "Scarr's Pizza", lat: 40.7172, lng: -73.9915, date: 'Today', content: "You recommended the grandma slice. Best pizza advice I've ever gotten", postType: 'location' },
  { id: '14', author: 'Marco', seeking: 'female', location: 'Trader Joes (Union Square)', lat: 40.7342, lng: -73.9909, date: 'Today', content: 'We reached for the same bag of Everything But The Bagel seasoning and laughed', postType: 'location', verificationQuestion: 'What product were we both reaching for?' },
  { id: '15', author: 'Nina', seeking: 'male', location: 'Rock Fitness', lat: 40.7198, lng: -73.9595, date: 'Today', content: 'You were doing deadlifts in the grey tank. Caught you looking between sets', postType: 'location' },
  { id: '16', author: 'Kai', seeking: 'female', location: 'Blue Bottle Coffee (Williamsburg)', lat: 40.7173, lng: -73.9568, date: 'Today', content: 'We both ordered oat milk cortados. You had the New Yorker tote bag', postType: 'location', verificationQuestion: 'What drink did we both order?' },
  { id: '17', author: 'Sophie', seeking: 'male', location: 'Tanner Smiths', lat: 40.7651, lng: -73.9799, date: 'Today', content: 'You were at the bar alone reading. I was too nervous to say hi', postType: 'location' },
  { id: '18', author: 'Diego', seeking: 'female', location: 'Washington Square Park', lat: 40.7308, lng: -73.9973, date: 'Today', content: 'You were playing guitar by the fountain. I stayed for three songs', postType: 'location' },
  { id: '19', author: 'Aria', seeking: 'male', location: 'Whole Foods (Union Square)', lat: 40.7363, lng: -73.9903, date: 'Today', content: 'You helped me reach the top shelf. We talked about kombucha flavors', postType: 'location' },
  { id: '20', author: 'Felix', seeking: 'female', location: 'Brooklyn Museum', lat: 40.6712, lng: -73.9636, date: 'Today', content: 'You were sketching in the Egyptian wing. Your drawings were incredible', postType: 'location' },
  { id: '21', author: 'Jasmine', seeking: 'male', location: 'Dead Rabbit', lat: 40.7039, lng: -74.0115, date: 'Today', content: 'You ordered the Irish coffee. We debated the best whiskey for it', postType: 'location' },
  { id: '22', author: 'Owen', seeking: 'female', location: 'McNally Jackson Books', lat: 40.7229, lng: -73.9967, date: 'Today', content: 'We both reached for the same Sally Rooney book. You let me take it', postType: 'location', verificationQuestion: 'Which author were we both looking at?' },
  { id: '23', author: 'Chloe', seeking: 'male', location: 'Le Dive', lat: 40.7211, lng: -73.9877, date: 'Today', content: 'You recommended the natural wine. We shared the anchovies', postType: 'location' },
  { id: '24', author: 'Andre', seeking: 'female', location: 'Equinox (Soho)', lat: 40.7351, lng: -74.0009, date: 'Today', content: 'You were on the stairmaster next to me. We both struggled through it', postType: 'location' },
  { id: '25', author: 'Ivy', seeking: 'male', location: 'The Randolph', lat: 40.7163, lng: -73.9571, date: 'Today', content: 'You bought me a drink after I spilled mine. So sweet', postType: 'location' },
  { id: '26', author: 'Mateo', seeking: 'female', location: 'Housing Works Bookstore', lat: 40.7262, lng: -73.9985, date: 'Today', content: 'You were browsing poetry. I should have asked what you were looking for', postType: 'location' },
  { id: '27', author: 'Ruby', seeking: 'male', location: 'Prospect Park', lat: 40.6602, lng: -73.9690, date: 'Today', content: 'You were walking your husky. Our dogs played together for like 30 minutes', postType: 'location', verificationQuestion: 'What breed was your dog?' },
  { id: '28', author: 'Elijah', seeking: 'female', location: 'The Gutter Bowling', lat: 40.7210, lng: -73.9589, date: 'Today', content: 'You got a strike on your first try. I was impressed', postType: 'location' },
  { id: '29', author: 'Sienna', seeking: 'male', location: 'Carbone', lat: 40.7254, lng: -74.0026, date: 'Today', content: 'You were at the table next to us. We kept making eye contact', postType: 'location' },
  { id: '30', author: 'Luca', seeking: 'female', location: 'Attaboy', lat: 40.7207, lng: -73.9884, date: 'Today', content: 'You ordered the mezcal drink. We talked about Mexico City', postType: 'location' },
  { id: '31', author: 'Willow', seeking: 'male', location: 'Juniper Valley Park', lat: 40.7183, lng: -73.8766, date: 'Today', content: 'You were playing basketball. I was pretending to read on the bench', postType: 'location' },
  { id: '32', author: 'Noah', seeking: 'female', location: 'Maison Pickle', lat: 40.7873, lng: -73.9754, date: 'Today', content: "We waited 40 minutes for a table together. Should have asked for your number", postType: 'location' },
  { id: '33', author: 'Luna', seeking: 'male', location: 'Bohemian Hall & Beer Garden', lat: 40.7698, lng: -73.9223, date: 'Today', content: 'You were with friends at the picnic table. We kept looking at each other', postType: 'location' },
  { id: '34', author: 'Sage', seeking: 'female', location: 'Devocion', lat: 40.7173, lng: -73.9559, date: 'Today', content: 'You had the iced cascara. We talked about coffee roasting', postType: 'location' },
  { id: '35', author: 'Mila', seeking: 'male', location: 'Mount Sinai Hospital', lat: 40.7903, lng: -73.9524, date: 'Today', content: 'You helped me find the right elevator. Thanks for being kind in a stressful moment', postType: 'location' },

  // --- Location posts: Jan 27 (36-60) ---
  { id: '36', author: 'Theo', seeking: 'female', location: 'Dante', lat: 40.7303, lng: -74.0016, date: 'Jan 27', content: 'You ordered the negroni sbagliato. We debated Italian vs Spanish vermouth', postType: 'location' },
  { id: '37', author: 'Iris', seeking: 'male', location: 'Whitney Museum', lat: 40.7396, lng: -74.0089, date: 'Jan 27', content: 'We were looking at the same Hopper painting. You made a joke about diners', postType: 'location', verificationQuestion: 'Which artist were we looking at?' },
  { id: '38', author: 'Finn', seeking: 'female', location: "Rolo's", lat: 40.6995, lng: -73.9336, date: 'Jan 27', content: 'You got the burger, I got the pasta. We shared everything', postType: 'location' },
  { id: '39', author: 'Hazel', seeking: 'male', location: 'Guggenheim Museum', lat: 40.7829, lng: -73.9589, date: 'Jan 27', content: 'We walked the spiral together. You explained abstract expressionism to me', postType: 'location' },
  { id: '40', author: 'Ezra', seeking: 'female', location: 'The Garret', lat: 40.7319, lng: -74.0037, date: 'Jan 27', content: 'Rooftop bar, you had the margarita. We watched the sunset', postType: 'location' },
  { id: '41', author: 'Stella', seeking: 'male', location: 'Balthazar', lat: 40.7226, lng: -73.9974, date: 'Jan 27', content: 'You were eating oysters at the bar. I was one seat over', postType: 'location' },
  { id: '42', author: 'Miles', seeking: 'female', location: 'Elsewhere', lat: 40.7100, lng: -73.9298, date: 'Jan 27', content: 'We danced near the DJ booth. You had the silver jacket', postType: 'location', verificationQuestion: 'What color was my jacket?' },
  { id: '43', author: 'Freya', seeking: 'male', location: 'Thai Diner', lat: 40.7224, lng: -73.9960, date: 'Jan 27', content: 'You recommended the khao soi. Life changing', postType: 'location' },
  { id: '44', author: 'Leo', seeking: 'female', location: 'La Colombe (Soho)', lat: 40.7234, lng: -73.9948, date: 'Jan 27', content: 'We both worked on our laptops for hours. Should have said something', postType: 'location' },
  { id: '45', author: 'Nora', seeking: 'male', location: 'Tompkins Square Park', lat: 40.7267, lng: -73.9815, date: 'Jan 27', content: 'You were playing with your pitbull. Sweetest dog ever', postType: 'location' },
  { id: '46', author: 'Rowan', seeking: 'female', location: 'Jupiter Disco', lat: 40.7018, lng: -73.9170, date: 'Jan 27', content: 'You were dancing by the mirror ball. Electric energy', postType: 'location' },
  { id: '47', author: 'Olive', seeking: 'male', location: "Raoul's", lat: 40.7246, lng: -74.0008, date: 'Jan 27', content: 'You ordered the steak au poivre. We talked about Paris', postType: 'location' },
  { id: '48', author: 'Asher', seeking: 'female', location: 'Book Culture', lat: 40.8070, lng: -73.9654, date: 'Jan 27', content: 'You were in the fiction section. I saw you buy three novels', postType: 'location' },
  { id: '49', author: 'Harper', seeking: 'male', location: 'Ear Inn', lat: 40.7260, lng: -74.0094, date: 'Jan 27', content: 'Oldest bar in NYC. You told me the history. Wish we kept talking', postType: 'location' },
  { id: '50', author: 'Jasper', seeking: 'female', location: "Mano's Pizzeria", lat: 40.7026, lng: -73.9287, date: 'Jan 27', content: 'You got the grandma slice. We argued about NY vs New Haven pizza', postType: 'location' },
  { id: '51', author: 'Eden', seeking: 'male', location: 'Overthrow Boxing', lat: 40.7262, lng: -73.9931, date: 'Jan 27', content: 'You were hitting the heavy bag. Impressive combos', postType: 'location' },
  { id: '52', author: 'Atlas', seeking: 'female', location: 'The Palace', lat: 40.7024, lng: -73.9289, date: 'Jan 27', content: 'You ordered the fried chicken. Best in Brooklyn honestly', postType: 'location' },
  { id: '53', author: 'Wren', seeking: 'male', location: 'Lucien', lat: 40.7246, lng: -73.9901, date: 'Jan 27', content: 'You were reading Didion at the bar. I wanted to ask what you thought', postType: 'location' },
  { id: '54', author: 'Crew', seeking: 'female', location: 'Minnows Bar', lat: 40.7009, lng: -73.9310, date: 'Jan 27', content: 'You played the best songs on the jukebox. We bonded over indie rock', postType: 'location' },
  { id: '55', author: 'Sage', seeking: 'male', location: "Walker's", lat: 40.7196, lng: -74.0089, date: 'Jan 27', content: "You were with coworkers. We kept catching each other's eye", postType: 'location' },
  { id: '56', author: 'River', seeking: 'female', location: 'Bowery Ballroom', lat: 40.7207, lng: -73.9935, date: 'Jan 27', content: 'We were at the same show. You crowd surfed. Legend', postType: 'location' },
  { id: '57', author: 'Ivy', seeking: 'male', location: "Baby's All Right", lat: 40.7117, lng: -73.9570, date: 'Jan 27', content: 'You were dancing alone to the opener. Confident energy', postType: 'location' },
  { id: '58', author: 'August', seeking: 'female', location: 'Capri Social Club', lat: 40.7023, lng: -73.9289, date: 'Jan 27', content: 'You got the espresso martini. We talked about speakeasies', postType: 'location' },
  { id: '59', author: 'Pearl', seeking: 'male', location: 'Blink Fitness', lat: 40.7186, lng: -73.9899, date: 'Jan 27', content: 'You were stretching after your run. We smiled at each other', postType: 'location' },
  { id: '60', author: 'Fox', seeking: 'female', location: 'Littlefield', lat: 40.6781, lng: -73.9812, date: 'Jan 27', content: 'We were at the comedy show. You laughed at all the same jokes', postType: 'location' },

  // --- Location posts: Jan 26 (61-80) ---
  { id: '61', author: 'Blaze', seeking: 'male', location: 'Union Hall', lat: 40.6759, lng: -73.9807, date: 'Jan 26', content: 'You destroyed me at bocce ball. Rematch?', postType: 'location' },
  { id: '62', author: 'Phoenix', seeking: 'female', location: 'Cafe Mogador', lat: 40.7281, lng: -73.9862, date: 'Jan 26', content: 'You ordered the shakshuka. We talked about Tel Aviv', postType: 'location', verificationQuestion: 'What dish did you order?' },
  { id: '63', author: 'Skye', seeking: 'male', location: 'Oak & Iron', lat: 40.7017, lng: -73.9297, date: 'Jan 26', content: 'You were at the bar with your friend. We played pool together', postType: 'location' },
  { id: '64', author: 'Bodhi', seeking: 'female', location: 'Agnanti', lat: 40.7745, lng: -73.9130, date: 'Jan 26', content: 'Greek restaurant in Astoria. You recommended the octopus', postType: 'location' },
  { id: '65', author: 'Marlowe', seeking: 'male', location: 'Montauk Club', lat: 40.6637, lng: -73.9766, date: 'Jan 26', content: 'You were at the reading. Loved your question during Q&A', postType: 'location' },
  { id: '66', author: 'Nico', seeking: 'female', location: 'Hamburger America', lat: 40.7301, lng: -74.0018, date: 'Jan 26', content: 'You got the classic burger. We debated best burger toppings', postType: 'location' },
  { id: '67', author: 'Indigo', seeking: 'male', location: 'The Lowery', lat: 40.7213, lng: -73.9877, date: 'Jan 26', content: 'You were at the end of the bar. We talked about whiskey', postType: 'location' },
  { id: '68', author: 'Jet', seeking: 'female', location: 'Cellar Dog', lat: 40.7269, lng: -73.9896, date: 'Jan 26', content: 'Best hot dog spot. You got it with everything on it', postType: 'location' },
  { id: '69', author: 'Storm', seeking: 'male', location: "Pete's Tavern", lat: 40.7371, lng: -73.9851, date: 'Jan 26', content: 'Historic tavern vibes. You told me about O. Henry writing there', postType: 'location' },
  { id: '70', author: 'Bay', seeking: 'female', location: "Lloyd's Carrot Cake", lat: 40.6846, lng: -73.9781, date: 'Jan 26', content: 'You got the coconut cake. I got carrot. We shared', postType: 'location' },
  { id: '71', author: 'Dash', seeking: 'male', location: 'Valla Table', lat: 40.7172, lng: -73.9569, date: 'Jan 26', content: 'Mediterranean brunch spot. You had the Turkish eggs', postType: 'location' },
  { id: '72', author: 'Grey', seeking: 'female', location: 'Bedford Ave & N 7th St', lat: 40.7157, lng: -73.9615, date: 'Jan 26', content: 'We waited for the light together. You had the tote with the cat on it', postType: 'location' },
  { id: '73', author: 'Rain', seeking: 'male', location: 'Blue Bottle (Chelsea)', lat: 40.7434, lng: -74.0069, date: 'Jan 26', content: 'We both got the New Orleans iced coffee. You had the poetry book', postType: 'location' },
  { id: '74', author: 'Onyx', seeking: 'female', location: 'Trader Joes (Brooklyn)', lat: 40.6881, lng: -73.9914, date: 'Jan 26', content: 'We were in the frozen section forever. Helped each other decide', postType: 'location' },
  { id: '75', author: 'Wolf', seeking: 'male', location: "Carmelo's", lat: 40.7020, lng: -73.9294, date: 'Jan 26', content: 'You were singing karaoke. Your voice was incredible', postType: 'location' },
  { id: '76', author: 'Meadow', seeking: 'female', location: 'Spring St & Broadway', lat: 40.7220, lng: -73.9972, date: 'Jan 26', content: 'We were both waiting for the 6 train. You had the green jacket', postType: 'location' },
  { id: '77', author: 'Arrow', seeking: 'male', location: 'La Colombe (Tribeca)', lat: 40.7215, lng: -74.0065, date: 'Jan 26', content: 'You were on a work call. I waited to order until you were done', postType: 'location' },
  { id: '78', author: 'Echo', seeking: 'female', location: 'Bodega (2nd Ave & 9th St)', lat: 40.7295, lng: -73.9877, date: 'Jan 26', content: 'You bought the last Arizona iced tea. We laughed about it', postType: 'location' },
  { id: '79', author: 'Zephyr', seeking: 'male', location: 'Bedford Ave L Train Platform', lat: 40.7171, lng: -73.9563, date: 'Jan 26', content: 'Manhattan-bound platform. You had the Yankees cap on', postType: 'location' },
  { id: '80', author: 'Ember', seeking: 'female', location: 'Essex St Market', lat: 40.7179, lng: -73.9879, date: 'Jan 26', content: 'We were both at the cheese shop. You recommended the aged cheddar', postType: 'location' },

  // --- Location posts: Jan 25 (81-95) ---
  { id: '81', author: 'Canyon', seeking: 'male', location: 'Rock Fitness (Greenpoint)', lat: 40.7284, lng: -73.9522, date: 'Jan 25', content: 'You were doing pull-ups. Impressive strength', postType: 'location' },
  { id: '82', author: 'Piper', seeking: 'female', location: 'Whole Foods (Gowanus)', lat: 40.6735, lng: -73.9923, date: 'Jan 25', content: "We were in the wine section. You helped me pick a rose", postType: 'location' },
  { id: '83', author: 'Ridge', seeking: 'male', location: 'Grand St L Train Platform', lat: 40.7119, lng: -73.9403, date: 'Jan 25', content: 'Brooklyn-bound. You were reading Murakami', postType: 'location' },
  { id: '84', author: 'Fern', seeking: 'female', location: 'Laundromat (Graham Ave)', lat: 40.7202, lng: -73.9422, date: 'Jan 25', content: 'We both forgot quarters. Shared a laugh about it', postType: 'location' },
  { id: '85', author: 'Cove', seeking: 'male', location: 'Equinox (Williamsburg)', lat: 40.7115, lng: -73.9577, date: 'Jan 25', content: 'You were in the spin class. We made eye contact through the glass', postType: 'location' },
  { id: '86', author: 'Wren', seeking: 'female', location: 'Dog park (McCarren)', lat: 40.7207, lng: -73.9505, date: 'Jan 25', content: 'Your corgi played with my dachshund. We should do a playdate', postType: 'location', verificationQuestion: 'What breed was my dog?' },
  { id: '87', author: 'Stone', seeking: 'male', location: 'Diner (Williamsburg)', lat: 40.7106, lng: -73.9634, date: 'Jan 25', content: 'Classic diner vibes. You got the pancakes', postType: 'location' },
  { id: '88', author: 'Brook', seeking: 'female', location: 'Bedford Ave & N 4th St', lat: 40.7143, lng: -73.9621, date: 'Jan 25', content: 'We bumped into each other on the sidewalk. You apologized but I should have', postType: 'location' },
  { id: '89', author: 'Flint', seeking: 'male', location: 'Blue Bottle (Rockefeller)', lat: 40.7587, lng: -73.9787, date: 'Jan 25', content: 'You got the pour over. We talked about single origin beans', postType: 'location' },
  { id: '90', author: 'Jade', seeking: 'female', location: 'Regal Cinemas (Union Square)', lat: 40.7359, lng: -73.9909, date: 'Jan 25', content: 'We saw the same movie. You cried during the ending', postType: 'location' },
  { id: '91', author: 'Vale', seeking: 'male', location: 'Strand Books (Sale Section)', lat: 40.7333, lng: -73.9908, date: 'Jan 25', content: 'We both dug through the $1 books. You found a first edition', postType: 'location' },
  { id: '92', author: 'Coral', seeking: 'female', location: 'Washington Square Dog Park', lat: 40.7306, lng: -73.9980, date: 'Jan 25', content: 'Your terrier loved my lab. They played for an hour', postType: 'location' },
  { id: '93', author: 'Cliff', seeking: 'male', location: 'Citibike Station (Kent Ave)', lat: 40.7190, lng: -73.9644, date: 'Jan 25', content: 'We both waited for bikes. You helped me unlock mine', postType: 'location' },
  { id: '94', author: 'Maple', seeking: 'female', location: 'Target (Atlantic Terminal)', lat: 40.6840, lng: -73.9767, date: 'Jan 25', content: 'We were in the home goods section. You talked me out of buying that lamp', postType: 'location' },
  { id: '95', author: 'Ridge', seeking: 'male', location: 'Subway Car (L Train)', lat: 40.7171, lng: -73.9563, date: 'Jan 25', content: 'Manhattan-bound at rush hour. We were pressed against the door together', postType: 'location' },

  // --- Location posts: Jan 24 (96-100) ---
  { id: '96', author: 'Sparrow', seeking: 'female', location: 'CVS (Bedford Ave)', lat: 40.7171, lng: -73.9597, date: 'Jan 24', content: 'We were both buying the same cough drops. Flu season solidarity', postType: 'location' },
  { id: '97', author: 'Lake', seeking: 'male', location: 'MTA Subway Entrance (1st Ave)', lat: 40.7308, lng: -73.9812, date: 'Jan 24', content: "You held the door for me when my MetroCard wasn't working. Thank you", postType: 'location' },
  { id: '98', author: 'Summit', seeking: 'female', location: 'Key Food (Lorimer St)', lat: 40.7150, lng: -73.9600, date: 'Jan 24', content: 'We were both in the produce section. You recommended the avocados', postType: 'location' },
  { id: '99', author: 'Azure', seeking: 'male', location: '7-Eleven (Houston St)', lat: 40.7342, lng: -74.0003, date: 'Jan 24', content: 'You got the Big Gulp. I got Slurpee. Late night snack run', postType: 'location' },
  { id: '100', author: 'Orion', seeking: 'female', location: 'Smorgasburg (Prospect Park)', lat: 40.6615, lng: -73.9694, date: 'Jan 24', content: 'You got the ramen burger. We ate on the grass together', postType: 'location' },

  // --- Transit subway posts (101-123) ---
  { id: '101', author: 'Riley', seeking: 'male', location: 'L Train', transit: 'gray', line: 'L', header: 'Carhartt Jacket', lat: 40.7307, lng: -73.9501, date: 'Today', content: 'Manhattan-bound around 1am. We were the only two in the car, you smiled when I got off at Bedford', postType: 'transit', verificationQuestion: 'What stop did I get off at?' },
  { id: '102', author: 'Sam', seeking: 'female', location: 'L Train', transit: 'gray', line: 'L', header: 'Green Eyes, Green Beanie', lat: 40.7143, lng: -73.9562, date: 'Today', content: "Brooklyn-bound from Union Square, 7pm. You had the green beanie and we kept catching each other's eyes", postType: 'transit' },
  { id: '103', author: 'Alex', seeking: 'male', location: 'L Train', transit: 'gray', line: 'L', header: 'Yankees Cap', lat: 40.7307, lng: -73.9501, date: 'Jan 27', content: 'Heading to Williamsburg around 9pm. You helped someone pick up their dropped phone', postType: 'transit' },
  { id: '104', author: 'Jordan', seeking: 'female', location: 'L Train', transit: 'gray', line: 'L', header: 'Black Leather Jacket', lat: 40.7143, lng: -73.9562, date: 'Jan 27', content: 'Morning rush to Manhattan. We both rolled our eyes at the delay announcement', postType: 'transit' },
  { id: '105', author: 'Casey', seeking: 'male', location: 'L Train', transit: 'gray', line: 'L', header: 'Coffee Spill', lat: 40.7307, lng: -73.9501, date: 'Jan 26', content: 'You helped me when I almost spilled coffee during a sudden stop. Bedford Ave around 8am', postType: 'transit' },
  { id: '106', author: 'Morgan', seeking: 'female', location: 'L Train', transit: 'gray', line: 'L', header: 'Red Headphones', lat: 40.7143, lng: -73.9562, date: 'Jan 25', content: 'We kept making eye contact while listening to music. You got off at 1st Ave', postType: 'transit' },
  { id: '107', author: 'Taylor', seeking: 'male', location: '4 Train', transit: 'lightgreen', line: '4', header: 'Random House Tote', lat: 40.7489, lng: -73.9680, date: 'Today', content: 'Brooklyn-bound around 11am. You had the book tote and were reading. I wanted to ask what you were reading', postType: 'transit' },
  { id: '108', author: 'Avery', seeking: 'female', location: '6 Train', transit: 'lightgreen', line: '6', header: 'Miss Red Puffer', lat: 40.7903, lng: -73.9596, date: 'Today', content: 'Uptown to UES around 5pm. Red puffer jacket, you got on at Union Square with grocery bags', postType: 'transit', verificationQuestion: 'What color was my jacket?' },
  { id: '109', author: 'Quinn', seeking: 'male', location: '5 Train', transit: 'lightgreen', line: '5', header: 'Brooklyn Nets Hat', lat: 40.7489, lng: -73.9680, date: 'Jan 27', content: 'Heading downtown, afternoon. We talked about the game last night when the train was stuck', postType: 'transit' },
  { id: '110', author: 'Sage', seeking: 'female', location: '6 Train', transit: 'lightgreen', line: '6', header: 'Headphones Guy', lat: 40.7614, lng: -73.9776, date: 'Jan 26', content: 'Downtown towards Brooklyn Bridge, morning. You were standing by the doors, we kept almost bumping into each other when train stopped', postType: 'transit' },
  { id: '111', author: 'Blake', seeking: 'male', location: 'E Train', transit: 'blue', line: 'E', header: 'Crossword Queen', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Queens-bound, 8:30am. You were doing the crossword in pen. I was impressed', postType: 'transit' },
  { id: '112', author: 'Reese', seeking: 'female', location: 'A Train', transit: 'blue', line: 'A', header: 'Gave Up Seat', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Uptown to Washington Heights, afternoon. You gave up your seat for someone. We talked about the weekend', postType: 'transit' },
  { id: '113', author: 'Parker', seeking: 'male', location: 'C Train', transit: 'blue', line: 'C', header: 'Blue Headphones', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Brooklyn-bound, evening rush. You had the blue wireless headphones and we made eye contact multiple times', postType: 'transit' },
  { id: '114', author: 'River', seeking: 'female', location: 'A Train', transit: 'blue', line: 'A', header: 'Long Island City', lat: 40.7614, lng: -73.9776, date: 'Jan 26', content: 'Late night train, heading uptown. You were sketching in a notebook', postType: 'transit' },
  { id: '115', author: 'Dakota', seeking: 'male', location: 'F Train', transit: 'orange', line: 'F', header: 'Gray Nike Hoodie', lat: 40.6895, lng: -73.9811, date: 'Today', content: 'Manhattan-bound, morning rush. Gray hoodie, you were reading a book about architecture', postType: 'transit' },
  { id: '116', author: 'Finley', seeking: 'female', location: 'D Train', transit: 'orange', line: 'D', header: 'Coffee Moment', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Uptown to Bronx around 6pm. I almost spilled my coffee on you when train lurched. We laughed about it', postType: 'transit' },
  { id: '117', author: 'Phoenix', seeking: 'male', location: 'N Train', transit: 'yellow', line: 'N', header: 'Astoria Nights', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Heading to Astoria around 10pm. You were with your friends but we kept making eye contact', postType: 'transit' },
  { id: '118', author: 'Skylar', seeking: 'female', location: 'Q Train', transit: 'yellow', line: 'Q', header: 'Yellow Rain Jacket', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Manhattan-bound, rainy afternoon. Your yellow jacket was impossible to miss. We smiled at each other', postType: 'transit' },
  { id: '119', author: 'Cameron', seeking: 'male', location: '1 Train', transit: 'red', line: '1', header: 'Sketchbook Artist', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Downtown to South Ferry, lunchtime. You were sketching in your notebook. I wanted to ask what you were drawing', postType: 'transit' },
  { id: '120', author: 'Elliot', seeking: 'female', location: '7 Train', transit: 'purple', line: '7', header: 'Pole Moment', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Queens-bound to Flushing, evening. We both reached for the pole at the same time and laughed', postType: 'transit' },
  { id: '121', author: 'Harper', seeking: 'male', location: 'G Train', transit: 'green', line: 'G', header: 'Greenpoint Guy', lat: 40.7259, lng: -73.9545, date: 'Today', content: 'Heading to Greenpoint, afternoon. You had the messenger bag with all the patches', postType: 'transit' },
  { id: '122', author: 'Rowan', seeking: 'female', location: 'J Train', transit: 'brown', line: 'J', header: 'Brooklyn Bound', lat: 40.7027, lng: -73.9387, date: 'Today', content: 'Brooklyn-bound from Manhattan, morning. We both got on at Essex. You were reading The New Yorker', postType: 'transit' },
  { id: '123', author: 'Sage', seeking: 'male', location: 'S Train', transit: 'cyan', line: 'S', header: 'Shuttle Rush', lat: 40.7527, lng: -73.9772, date: 'Today', content: "Grand Central shuttle, morning rush. We were squished together and you apologized even though it wasn't your fault", postType: 'transit' },

  // --- Bus posts (124-135) ---
  { id: '124', author: 'Alex', seeking: 'female', location: 'B48 Bus', transit: 'bus', busNumber: 'B48', borough: 'Brooklyn', header: 'Girl with the Navy Puffer', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Heading towards Brooklyn, morning route. You had the navy puffer jacket and were reading', postType: 'transit' },
  { id: '125', author: 'Jordan', seeking: 'male', location: 'Q54 Bus', transit: 'bus', busNumber: 'Q54', borough: 'Queens', header: 'Lidl Bag', lat: 40.7614, lng: -73.9776, date: 'Today', content: "Afternoon bus, you had the Lidl shopping bag. We made eye contact when someone's phone rang loudly", postType: 'transit' },
  { id: '126', author: 'Taylor', seeking: 'female', location: 'B67 Bus', transit: 'bus', busNumber: 'B67', borough: 'Brooklyn', header: 'Sandals??', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Evening route, you were wearing sandals in January! We both laughed about it', postType: 'transit' },
  { id: '127', author: 'Morgan', seeking: 'male', location: 'B49 Bus', transit: 'bus', busNumber: 'B49', borough: 'Brooklyn', header: 'Helped with Crossword', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Morning commute, I was stuck on a crossword clue and you helped me figure it out', postType: 'transit' },
  { id: '128', author: 'Riley', seeking: 'female', location: 'Q38 Bus', transit: 'bus', busNumber: 'Q38', borough: 'Queens', header: 'Coffee Cup Drop', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Afternoon route, you dropped your coffee cup and I grabbed it before it rolled away. We both laughed', postType: 'transit' },
  { id: '129', author: 'Cameron', seeking: 'male', location: 'Q67 Bus', transit: 'bus', busNumber: 'Q67', borough: 'Queens', header: 'Trader Joes Bags', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: "Evening bus, you had three Trader Joe's bags. We talked about the cauliflower gnocchi", postType: 'transit' },
  { id: '130', author: 'Avery', seeking: 'female', location: 'M14 Bus', transit: 'bus', busNumber: 'M14', borough: 'Manhattan', header: 'NYU Sweatshirt', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Crosstown bus around 2pm. You had the purple NYU sweatshirt and were FaceTiming someone', postType: 'transit' },
  { id: '131', author: 'Quinn', seeking: 'male', location: 'M7 Bus', transit: 'bus', busNumber: 'M7', borough: 'Manhattan', header: 'Gave Me Directions', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Uptown bus, I asked for directions and you were super helpful. You got off at Lincoln Center', postType: 'transit' },
  { id: '132', author: 'Blake', seeking: 'female', location: 'Bx5 Bus', transit: 'bus', busNumber: 'Bx5', borough: 'The Bronx', header: 'Scrubs and Sneakers', lat: 40.7614, lng: -73.9776, date: 'Today', content: "Morning route, you were in scrubs heading to work. We made eye contact when someone's alarm went off", postType: 'transit' },
  { id: '133', author: 'Sage', seeking: 'male', location: 'Bx34 Bus', transit: 'bus', busNumber: 'Bx34', borough: 'The Bronx', header: 'Yankees Jacket', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: 'Late afternoon, you had the vintage Yankees jacket. We both reached for the pole at the same time', postType: 'transit' },
  { id: '134', author: 'Dakota', seeking: 'female', location: 'SIM10 Bus', transit: 'bus', busNumber: 'SIM10', borough: 'Staten Island', header: 'Express to Manhattan', lat: 40.7614, lng: -73.9776, date: 'Today', content: 'Morning express bus. You were reading The Atlantic and had the coolest tote bag', postType: 'transit' },
  { id: '135', author: 'Reese', seeking: 'male', location: 'S66 Bus', transit: 'bus', busNumber: 'S66', borough: 'Staten Island', header: 'Dog Walker', lat: 40.7614, lng: -73.9776, date: 'Jan 27', content: "You were talking about your dog walking business. I wanted to ask more but didn't want to be weird", postType: 'transit' },

  // --- Rail posts (136-145) ---
  { id: '136', author: 'Jordan', seeking: 'female', location: 'Metro-North', transit: 'rail', station: 'Grand Central Terminal', line: 'New Haven', header: 'Connecticut Commute', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Evening train to Connecticut. You had the black briefcase and were on a work call. We made eye contact when you hung up', postType: 'transit' },
  { id: '137', author: 'Taylor', seeking: 'male', location: 'Metro-North', transit: 'rail', station: 'Grand Central Terminal', line: 'Hudson', header: 'North to Poughkeepsie', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Morning Hudson line. You offered me your phone charger when mine died. Total lifesaver', postType: 'transit' },
  { id: '138', author: 'Alex', seeking: 'female', location: 'Metro-North', transit: 'rail', station: 'Grand Central Terminal', line: 'Harlem', header: 'Knitting on Train', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Afternoon Harlem line. You were knitting something purple and it looked so cozy. We chatted about yarn', postType: 'transit' },
  { id: '139', author: 'Riley', seeking: 'male', location: 'Metro-North', transit: 'rail', station: 'Grand Central Terminal', line: 'New Haven', header: 'Coffee Spill Save', lat: 40.7527, lng: -73.9772, date: 'Jan 27', content: "Morning rush to New Haven. You saved my laptop when someone's coffee almost spilled on it", postType: 'transit' },
  { id: '140', author: 'Morgan', seeking: 'female', location: 'Metro-North', transit: 'rail', station: 'Grand Central Terminal', line: 'Hudson', header: 'Smiled at Dog', lat: 40.7527, lng: -73.9772, date: 'Jan 27', content: 'You smiled at my dog when we boarded. Hudson line heading north, afternoon train', postType: 'transit' },
  { id: '141', author: 'Casey', seeking: 'male', location: 'LIRR', transit: 'rail', station: 'LIRR', line: 'Belmont Park', header: 'Racing Day', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Belmont Park line after the races. You had the racing form and we talked about which horse should have won', postType: 'transit' },
  { id: '142', author: 'Avery', seeking: 'female', location: 'LIRR', transit: 'rail', station: 'LIRR', line: 'Long Beach', header: 'Beach Towel', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Long Beach line heading home from the beach. Your towel fell and I grabbed it before it hit the floor', postType: 'transit' },
  { id: '143', author: 'Quinn', seeking: 'male', location: 'LIRR', transit: 'rail', station: 'LIRR', line: 'Babylon', header: 'Laptop Charger', lat: 40.7527, lng: -73.9772, date: 'Today', content: 'Babylon line evening train. You let me borrow your laptop charger when mine died. Literally saved my presentation', postType: 'transit' },
  { id: '144', author: 'Blake', seeking: 'female', location: 'LIRR', transit: 'rail', station: 'LIRR', line: 'Montauk', header: 'Weekend Getaway', lat: 40.7527, lng: -73.9772, date: 'Jan 27', content: 'Montauk line Friday evening. You had the oversized duffle and we talked about weekend plans at the beach', postType: 'transit' },
  { id: '145', author: 'River', seeking: 'male', location: 'LIRR', transit: 'rail', station: 'LIRR', line: 'Babylon', header: 'Coffee in Hand', lat: 40.7527, lng: -73.9772, date: 'Jan 27', content: 'Early morning Babylon line. You were juggling coffee and a briefcase. We laughed when the train lurched', postType: 'transit' },
]

// ---------------------------------------------------------------------------
// Sample conversations
// ---------------------------------------------------------------------------
export const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    otherPerson: 'Finn',
    location: 'Amsterdam Billiards',
    lastMessage: 'what can I say, this happens all the time ;) were you in the denim buttondown? Send a photo pls',
    isFromMe: true,
    timestamp: '2 hours ago',
    unreadCount: 0,
    originalPost: {
      author: 'Finn',
      content: 'to the brunette I saw crushing it, black tube top, wow, I was at table next to you, just wanted to say hey',
    },
    messages: [
      { id: '1', text: 'to the brunette I saw crushing it, black tube top, wow, I was at table next to you, just wanted to say hey', isFromMe: false, timestamp: '4 hours ago' },
      { id: '2', text: 'what can I say, this happens all the time ;) were you in the denim buttondown? Send a photo pls', isFromMe: true, timestamp: '2 hours ago' },
    ],
  },
  {
    id: '2',
    otherPerson: 'JM',
    location: 'Quad Cinema',
    lastMessage: "I wasn't focusing much on Marty because I was going over and over our convo!",
    isFromMe: false,
    timestamp: '5 hours ago',
    unreadCount: 0,
    originalPost: {
      author: 'Jenny',
      content: "we were in line for popcorn and you asked which movie I was there to see, but you went to see Marty Supreme instead. You should've asked for my number!",
    },
    messages: [
      { id: '1', text: "we were in line for popcorn and you asked which movie I was there to see, but you went to see Marty Supreme instead. You should've asked for my number!", isFromMe: true, timestamp: '8 hours ago' },
      { id: '2', text: "I wasn't focusing much on Marty because I was going over and over our convo!", isFromMe: false, timestamp: '5 hours ago' },
    ],
  },
]
