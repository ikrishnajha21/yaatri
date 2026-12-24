export type Season = 'Winter' | 'Spring' | 'Monsoon' | 'Autumn';
export type TravelPace = 'Relaxed' | 'Balanced' | 'Packed';
export type TravelStyle =
  | 'Heritage & Culture'
  | 'Snow & Mountains'
  | 'Food & Markets'
  | 'Festive Christmas'
  | 'Eco & Slow Travel';

export type ActivityCategory =
  | 'Sightseeing'
  | 'Dining'
  | 'Experience'
  | 'Transit'
  | 'Stay'
  | 'Hidden Gem';

export type EcoScore = 'Low Carbon' | 'Moderate' | 'High Carbon';

export interface ItineraryItem {
  id: string;
  title: string;
  category: ActivityCategory;
  startTime: string; // 24h HH:MM
  endTime: string; // 24h HH:MM
  openTime: string; // 24h HH:MM
  closeTime: string; // 24h HH:MM
  location: string;
  lat: number;
  lon: number;
  costInr: number;
  indoor: boolean;
  description: string;
  travelTip: string;
  ecoScore: EcoScore;
  votes?: string[]; // traveler IDs who upvoted
  notes?: string;
}

export interface TripDay {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  city: string;
  theme: string;
  items: ItineraryItem[];
}

export interface DestinationInfo {
  name: string;
  country: string;
  lat: number;
  lon: number;
  currencyCode: string;
  emergencyPolice: string;
  emergencyMedical: string;
  safetyNote: string;
  bestMonths: string;
}

export interface BudgetCaps {
  totalInr: number;
  flightsInr: number;
  staysInr: number;
  foodInr: number;
  activitiesInr: number;
  localTransitInr: number;
}

export interface TravelerMember {
  id: string;
  name: string;
  role: 'Organizer' | 'Co-planner' | 'Member';
}

export interface ExpenseEntry {
  id: string;
  title: string;
  category: 'Flights' | 'Stays' | 'Food' | 'Activities' | 'Transit' | 'Other';
  amountInr: number;
  paidById: string;
  splitAmongIds: string[];
  dayNumber?: number;
}

export interface PackingItem {
  id: string;
  label: string;
  category: 'Clothing' | 'Footwear' | 'Health' | 'Tech' | 'Winter Gear';
  reason: string;
  packed: boolean;
}

export interface ChecklistDocItem {
  id: string;
  label: string;
  kind: 'Document' | 'Booking' | 'Safety' | 'Task';
  done: boolean;
  note?: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  city: string;
  category: ActivityCategory;
  costInr: number;
  lat: number;
  lon: number;
  description: string;
  indoor: boolean;
  imageUrl?: string;
  imageCredit?: string;
}

export interface TripPlan {
  id: string;
  title: string;
  summary: string;
  originCity: string;
  destinations: string[];
  destinationInfo: DestinationInfo[];
  startDate: string;
  endDate: string;
  season: Season;
  pace: TravelPace;
  style: TravelStyle;
  interests: string[];
  dietary: string;
  days: TripDay[];
  budget: BudgetCaps;
  travelers: TravelerMember[];
  expenses: ExpenseEntry[];
  packingList: PackingItem[];
  checklist: ChecklistDocItem[];
  wishlist: WishlistItem[];
  ecoTips: string[];
  weatherNote: string;
  source: 'sample' | 'ai';
  shareId?: string;
}

export interface WeatherForecastData {
  current?: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
}

export interface ProposedChatAction {
  type: 'add_item' | 'remove_item' | 'reschedule_item';
  summary: string;
  targetItemId?: string;
  targetDay?: number;
  newStartTime?: string;
  newEndTime?: string;
  newItem?: {
    title: string;
    category: ActivityCategory;
    dayNumber: number;
    startTime: string;
    endTime: string;
    openTime?: string;
    closeTime?: string;
    location: string;
    lat?: number;
    lon?: number;
    costInr: number;
    indoor?: boolean;
    description?: string;
  };
}

export interface ExploreEntry {
  id: string;
  kind: 'hidden_gem' | 'alternative' | 'restaurant' | 'experience' | 'sustainable';
  title: string;
  city: string;
  tagline: string;
  description: string;
  bestTime: string;
  costInr: number;
  lat: number;
  lon: number;
  indoor: boolean;
  ecoScore: EcoScore;
  imageUrl: string;
  imageCredit: string;
  insteadOf?: string;
  openTime: string;
  closeTime: string;
}

export interface CompanionNotification {
  id: string;
  severity: 'info' | 'warning' | 'alert';
  title: string;
  detail: string;
  sectionId: string;
}
