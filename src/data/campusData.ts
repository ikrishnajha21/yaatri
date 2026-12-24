export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';

export type SessionType = 'Lecture' | 'Lab' | 'Seminar' | 'Workshop';

export type Department =
  | 'Computer Science'
  | 'Architecture'
  | 'Literature'
  | 'Data Science'
  | 'Winter Arts';

export interface CampusCourse {
  id: string;
  code: string;
  title: string;
  department: Department;
  type: SessionType;
  day: DayOfWeek;
  startTime: string; // 24h HH:MM
  endTime: string; // 24h HH:MM
  room: string;
  building: string;
  instructor: string;
  instructorTitle: string;
  credits: number;
  seatsAvailable: number;
  capacity: number;
  description: string;
  syllabusTopics: string[];
  prerequisites: string;
  winterNote: string;
}

export interface WinterEventItem {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (inclusive, for multi-day events)
  dateLabel: string;
  timeLabel: string;
  title: string;
  location: string;
  category: string;
  summary: string;
}

export interface CampusFacility {
  id: string;
  title: string;
  hours: string;
  detail: string;
}

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export const DAY_FULL_LABELS: Record<DayOfWeek, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
};

export const DEPARTMENTS: Department[] = [
  'Computer Science',
  'Architecture',
  'Literature',
  'Data Science',
  'Winter Arts',
];

export const SESSION_TYPES: SessionType[] = [
  'Lecture',
  'Lab',
  'Seminar',
  'Workshop',
];

export const CAMPUS_COURSES: CampusCourse[] = [
  {
    id: 'cs-301-mon',
    code: 'CS 301',
    title: 'Design & Analysis of Algorithms',
    department: 'Computer Science',
    type: 'Lecture',
    day: 'Mon',
    startTime: '09:00',
    endTime: '10:30',
    room: 'Hall 204',
    building: 'Northgate Pavilion',
    instructor: 'Dr. Clara Lindholm',
    instructorTitle: 'Professor of Algorithms',
    credits: 4,
    seatsAvailable: 14,
    capacity: 120,
    description:
      'Asymptotic analysis, divide-and-conquer, dynamic programming, greedy optimization, and network flow techniques with weekly proof sessions.',
    syllabusTopics: [
      'Recurrence relations & Master theorem',
      'Dynamic programming on graphs and trees',
      'Shortest paths & maximum flow networks',
      'NP-completeness & approximation bounds',
    ],
    prerequisites: 'CS 201 Data Structures',
    winterNote: 'Hot cocoa study review held every Friday at 16:00 in Atrium B.',
  },
  {
    id: 'arc-212-mon',
    code: 'ARC 212',
    title: 'Nordic Timber & Winter Acoustics',
    department: 'Architecture',
    type: 'Seminar',
    day: 'Mon',
    startTime: '11:00',
    endTime: '12:30',
    room: 'Studio 108',
    building: 'Bell Tower Wing',
    instructor: 'Prof. Henrik Solberg',
    instructorTitle: 'Chair of Architectural Craft',
    credits: 3,
    seatsAvailable: 6,
    capacity: 28,
    description:
      'Explores structural joinery, passive winter thermal envelopes, and concert hall acoustic geometry across Northern European civic landmarks.',
    syllabusTopics: [
      'Thermal mass & double-skin glass facades',
      'Snow-load roof trusses & cantilevered eaves',
      'Reverberation modeling in timber sanctuaries',
      'Daylight capture during high-latitude winters',
    ],
    prerequisites: 'ARC 105 Drafting Studio',
    winterNote: 'Includes lantern-lit evening field walk of the Old Chapel roof frame.',
  },
  {
    id: 'cs-301l-mon',
    code: 'CS 301L',
    title: 'Algorithms Implementation Lab',
    department: 'Computer Science',
    type: 'Lab',
    day: 'Mon',
    startTime: '14:00',
    endTime: '16:00',
    room: 'Lab 3B',
    building: 'Babbage Annex',
    instructor: 'Dr. Kenji Takahashi',
    instructorTitle: 'Senior Lab Fellow',
    credits: 1,
    seatsAvailable: 9,
    capacity: 36,
    description:
      'Hands-on benchmarking of graph traversal, cache-aware sorting, and heuristic route optimization across real campus shuttle datasets.',
    syllabusTopics: [
      'Benchmarking heap and radix priority queues',
      'A* pathfinding on snowy campus walkways',
      'Profiling memory locality in C++ and Rust',
    ],
    prerequisites: 'Concurrent with CS 301',
    winterNote: 'Bring laptop with Docker; spare workstation terminals reserved.',
  },
  {
    id: 'lit-145-tue',
    code: 'LIT 145',
    title: 'Winter Folklore & Modern Fiction',
    department: 'Literature',
    type: 'Lecture',
    day: 'Tue',
    startTime: '09:30',
    endTime: '11:00',
    room: 'Auditorium A',
    building: 'Evergreen Library',
    instructor: 'Dr. Miriam Okafor',
    instructorTitle: 'Associate Professor of Literature',
    credits: 3,
    seatsAvailable: 22,
    capacity: 90,
    description:
      'Close reading of midwinter tales from Dickens and Andersen to contemporary speculative novels examining solitude, hearth, and community.',
    syllabusTopics: [
      'Victorian ghost stories & civic compassion',
      'Oral solstice myths across Northern Europe',
      'Urban winter realism in 20th-century prose',
    ],
    prerequisites: 'None',
    winterNote: 'Candlelight reading circle replaces lecture on December 17.',
  },
  {
    id: 'ds-220-tue',
    code: 'DS 220',
    title: 'Applied Probability & Forecasting',
    department: 'Data Science',
    type: 'Lecture',
    day: 'Tue',
    startTime: '10:30',
    endTime: '12:00',
    room: 'Hall 112',
    building: 'Kepler House',
    instructor: 'Dr. Mateo Alvarez',
    instructorTitle: 'Director of Statistical Modeling',
    credits: 4,
    seatsAvailable: 11,
    capacity: 80,
    description:
      'Bayesian inference, seasonal time-series forecasting, and uncertainty quantification applied to energy grids and winter weather systems.',
    syllabusTopics: [
      'Conjugate priors & Markov chain sampling',
      'Seasonal ARIMA for holiday transit demand',
      'Calibrating probabilistic snowstorm forecasts',
    ],
    prerequisites: 'MATH 180 Multivariable Calculus',
    winterNote: 'Final project uses live regional snowfall archive data.',
  },
  {
    id: 'art-118-tue',
    code: 'ART 118',
    title: 'Botanical Wreath & Letterpress Studio',
    department: 'Winter Arts',
    type: 'Workshop',
    day: 'Tue',
    startTime: '14:30',
    endTime: '17:00',
    room: 'Press Room 2',
    building: 'Conservatory Hall',
    instructor: 'Elena Rostova',
    instructorTitle: 'Master Printmaker',
    credits: 2,
    seatsAvailable: 4,
    capacity: 20,
    description:
      'Tactile printmaking workshop covering movable brass type, cotton rag stock, and hand-pressed holiday cards alongside seasonal evergreen craft.',
    syllabusTopics: [
      'Wood-block carving & gold-leaf ink mixing',
      'Hand-setting serif lead display type',
      'Botanical balance for natural cedar garlands',
    ],
    prerequisites: 'None',
    winterNote: 'All cotton paper, brass inks, and fresh pine sprigs provided.',
  },
  {
    id: 'cs-410-wed',
    code: 'CS 410',
    title: 'Real-Time 3D Graphics & Shaders',
    department: 'Computer Science',
    type: 'Lecture',
    day: 'Wed',
    startTime: '09:00',
    endTime: '10:30',
    room: 'Hall 204',
    building: 'Northgate Pavilion',
    instructor: 'Dr. Priya Nair',
    instructorTitle: 'Associate Professor of Graphics',
    credits: 4,
    seatsAvailable: 8,
    capacity: 64,
    description:
      'Physically based rendering, GLSL fragment shaders, volumetric snow particles, environment lighting, and frame-rate budgeting on GPU pipelines.',
    syllabusTopics: [
      'BRDF microfacet reflection & ACES tone mapping',
      'Instanced particle systems for atmospheric snow',
      'Shadow maps, contact shadows & soft lighting',
      'WebGL performance profiling & culling',
    ],
    prerequisites: 'MATH 210 Linear Algebra & CS 240',
    winterNote: 'Best student winter scene is showcased in the Main Quad dome.',
  },
  {
    id: 'arc-304-wed',
    code: 'ARC 304',
    title: 'Architectural Lighting Workshop',
    department: 'Architecture',
    type: 'Workshop',
    day: 'Wed',
    startTime: '11:00',
    endTime: '13:00',
    room: 'Lighting Lab 4',
    building: 'Bell Tower Wing',
    instructor: 'Prof. Henrik Solberg',
    instructorTitle: 'Chair of Architectural Craft',
    credits: 2,
    seatsAvailable: 5,
    capacity: 22,
    description:
      'Practical study of warm-to-cool twilight lighting ratios, facade grazing, glare control, and festive public courtyard illumination.',
    syllabusTopics: [
      'Kelvin color temperature & CRI evaluation',
      'Layered uplighting on historic limestone',
      'Low-power LED string topology & dimmers',
    ],
    prerequisites: 'ARC 201 Spatial Lighting',
    winterNote: 'Teams design the December lighting scheme for the South Gate arch.',
  },
  {
    id: 'ds-220l-wed',
    code: 'DS 220L',
    title: 'Forecasting Computing Lab',
    department: 'Data Science',
    type: 'Lab',
    day: 'Wed',
    startTime: '14:00',
    endTime: '16:00',
    room: 'Lab 5A',
    building: 'Kepler House',
    instructor: 'Dr. Mateo Alvarez',
    instructorTitle: 'Director of Statistical Modeling',
    credits: 1,
    seatsAvailable: 12,
    capacity: 35,
    description:
      'Interactive Python notebooks implementing Bayesian hierarchical models, cross-validation splits, and interactive uncertainty plots.',
    syllabusTopics: [
      'Posterior diagnostics & trace checking',
      'Rolling-origin evaluation for winter spikes',
      'Reproducible reporting notebooks',
    ],
    prerequisites: 'Concurrent with DS 220',
    winterNote: 'Office hours extend until 18:00 during project week.',
  },
  {
    id: 'lit-260-wed',
    code: 'LIT 260',
    title: 'Choral Poetry & Hymnody Seminar',
    department: 'Literature',
    type: 'Seminar',
    day: 'Wed',
    startTime: '16:30',
    endTime: '18:00',
    room: 'Reading Room 1',
    building: 'Evergreen Library',
    instructor: 'Dr. Thomas Gallagher',
    instructorTitle: 'Senior Fellow in Poetics',
    credits: 2,
    seatsAvailable: 10,
    capacity: 24,
    description:
      'Examines meter, refrain, and musical phrasing in historic carols and winter choral lyric poetry from the 15th through 20th centuries.',
    syllabusTopics: [
      'Latin and Middle English carol structures',
      'Meter & breath in polyphonic vocal settings',
      'Modern translations of seasonal anthems',
    ],
    prerequisites: 'One 100-level Literature course',
    winterNote: 'Joint listening session with the Atharva University Chamber Choir.',
  },
  {
    id: 'cs-410l-thu',
    code: 'CS 410L',
    title: 'Shader & WebGL Studio Lab',
    department: 'Computer Science',
    type: 'Lab',
    day: 'Thu',
    startTime: '09:30',
    endTime: '11:30',
    room: 'Lab 2C',
    building: 'Babbage Annex',
    instructor: 'Dr. Priya Nair',
    instructorTitle: 'Associate Professor of Graphics',
    credits: 1,
    seatsAvailable: 7,
    capacity: 32,
    description:
      'Weekly shader critiques building procedural brass reflections, twinkling emissive bulbs, and smooth scroll-reactive 3D cameras.',
    syllabusTopics: [
      'Custom vertex displacement & noise fields',
      'Procedural PBR roughness & bump textures',
      'Zero-allocation animation loops in TypeScript',
    ],
    prerequisites: 'Concurrent with CS 410',
    winterNote: 'GPU test machines equipped with calibrated OLED monitors.',
  },
  {
    id: 'art-240-thu',
    code: 'ART 240',
    title: 'Glassblowing & Ornament Form',
    department: 'Winter Arts',
    type: 'Workshop',
    day: 'Thu',
    startTime: '13:00',
    endTime: '15:30',
    room: 'Kiln Courtyard',
    building: 'Conservatory Hall',
    instructor: 'Marcus Lind',
    instructorTitle: 'Visiting Glass Artist',
    credits: 3,
    seatsAvailable: 3,
    capacity: 14,
    description:
      'Introductory hot-shop practice shaping fluted baubles, ribbed pendant shades, and translucent winter lanterns with metallic leaf.',
    syllabusTopics: [
      'Gathering, marvering & punty transfer safety',
      'Optic molds & fluted radial symmetry',
      'Annealing schedules for thin ornaments',
    ],
    prerequisites: 'Workshop Safety Orientation',
    winterNote: 'Cotton sleeves and safety glasses supplied at Kiln Courtyard.',
  },
  {
    id: 'ds-355-thu',
    code: 'DS 355',
    title: 'Urban Transit & Winter Logistics',
    department: 'Data Science',
    type: 'Seminar',
    day: 'Thu',
    startTime: '15:30',
    endTime: '17:00',
    room: 'Hall 118',
    building: 'Kepler House',
    instructor: 'Dr. Hannah Cho',
    instructorTitle: 'Assistant Professor of Operations',
    credits: 3,
    seatsAvailable: 15,
    capacity: 30,
    description:
      'Case studies modeling campus shuttle headways, snowplow routing graphs, and heating-plant load balancing during peak December cold snaps.',
    syllabusTopics: [
      'Vehicle routing with time-window constraints',
      'Demand elasticity under sub-zero forecasts',
      'Resilient queuing for campus dining halls',
    ],
    prerequisites: 'DS 220 or CS 301',
    winterNote: 'Guest lecture by Campus Facilities Director on Week 5.',
  },
  {
    id: 'arc-212s-fri',
    code: 'ARC 212S',
    title: 'Winter Pavilion Critique Studio',
    department: 'Architecture',
    type: 'Lab',
    day: 'Fri',
    startTime: '09:00',
    endTime: '11:30',
    room: 'Studio 108',
    building: 'Bell Tower Wing',
    instructor: 'Prof. Henrik Solberg',
    instructorTitle: 'Chair of Architectural Craft',
    credits: 2,
    seatsAvailable: 9,
    capacity: 26,
    description:
      'Collaborative scale-model studio fabricating 1:20 illuminated timber pavilions destined for the annual Courtyard Winter Exhibition.',
    syllabusTopics: [
      'Laser-cut truss tolerance testing',
      'Warm light diffusion through rice-paper screens',
      'Public jury critique & exhibition mounting',
    ],
    prerequisites: 'Concurrent with ARC 212',
    winterNote: 'Open jury viewing welcomes all campus students at 11:00.',
  },
  {
    id: 'lit-145s-fri',
    code: 'LIT 145S',
    title: 'Close Reading & Essay Seminar',
    department: 'Literature',
    type: 'Seminar',
    day: 'Fri',
    startTime: '10:30',
    endTime: '12:00',
    room: 'Room 202',
    building: 'Evergreen Library',
    instructor: 'Dr. Miriam Okafor',
    instructorTitle: 'Associate Professor of Literature',
    credits: 1,
    seatsAvailable: 13,
    capacity: 20,
    description:
      'Small-group workshop sharpening analytical argument, rhythmic prose, and archival citation methods for winter term essays.',
    syllabusTopics: [
      'Framing primary-source tension in introductions',
      'Peer line-editing for cadence and precision',
      'Archival footnote formatting',
    ],
    prerequisites: 'Concurrent with LIT 145',
    winterNote: 'Quiet tea service provided in the second-floor reading alcove.',
  },
  {
    id: 'cs-301r-fri',
    code: 'CS 301R',
    title: 'Algorithm Proof Recitation',
    department: 'Computer Science',
    type: 'Seminar',
    day: 'Fri',
    startTime: '13:30',
    endTime: '15:00',
    room: 'Room 104',
    building: 'Northgate Pavilion',
    instructor: 'Dr. Clara Lindholm',
    instructorTitle: 'Professor of Algorithms',
    credits: 1,
    seatsAvailable: 18,
    capacity: 40,
    description:
      'Worked whiteboard proofs covering induction invariants, cut properties, and dynamic programming state transitions ahead of finals week.',
    syllabusTopics: [
      'Loop invariant proof templates',
      'Exchange arguments for greedy schedules',
      'Past winter exam walkthroughs',
    ],
    prerequisites: 'Concurrent with CS 301',
    winterNote: 'Recorded whiteboard snapshots posted to the course portal.',
  },
  {
    id: 'art-310-fri',
    code: 'ART 310',
    title: 'Holiday Brass & Acoustics Lecture',
    department: 'Winter Arts',
    type: 'Lecture',
    day: 'Fri',
    startTime: '15:30',
    endTime: '17:00',
    room: 'Recital Hall',
    building: 'Conservatory Hall',
    instructor: 'Maestro Julian Brandt',
    instructorTitle: 'Director of Chamber Ensembles',
    credits: 2,
    seatsAvailable: 19,
    capacity: 110,
    description:
      'Live-demonstrated lecture unpacking harmonic brass voicings, bell flare geometry, and winter cathedral reverberation across festive repertoire.',
    syllabusTopics: [
      'Overtone series in natural and valved horns',
      'Spatial brass antiphonal seating',
      'Tempo pacing inside stone reverberation',
    ],
    prerequisites: 'None',
    winterNote: 'Concludes with a 20-minute brass quintet performance.',
  },
];

export const WINTER_EVENTS: WinterEventItem[] = [
  {
    id: 'evt-lighting',
    startDate: '2026-12-18',
    dateLabel: 'Dec 18 · 17:30',
    timeLabel: '17:30 – 19:00',
    title: 'Quad Illumination & Carousel Opening',
    location: 'Main Courtyard',
    category: 'Campus Tradition',
    summary: 'Lighting of the 40-foot cedar spruce, hot cider service, and chamber brass fanfare.',
  },
  {
    id: 'evt-finals-workshop',
    startDate: '2026-12-21',
    dateLabel: 'Dec 21 · 14:00',
    timeLabel: '14:00 – 17:00',
    title: 'Quiet Finals Strategy & Tutoring Hall',
    location: 'Evergreen Library, Floor 2',
    category: 'Academics',
    summary: 'Drop-in algorithm, statistics, and writing fellows available ahead of exam week.',
  },
  {
    id: 'evt-showcase',
    startDate: '2026-12-22',
    dateLabel: 'Dec 22 · 18:00',
    timeLabel: '18:00 – 20:30',
    title: 'Winter Studio & Shader Exhibition',
    location: 'Bell Tower Atrium',
    category: 'Showcase',
    summary: 'Public display of 1:20 timber pavilions, letterpress prints, and student WebGL scenes.',
  },
  {
    id: 'evt-exams',
    startDate: '2027-01-06',
    endDate: '2027-01-12',
    dateLabel: 'Jan 06 – 12',
    timeLabel: '08:30 – 18:30',
    title: 'Winter Term Final Examinations',
    location: 'Northgate & Kepler Halls',
    category: 'Exam Schedule',
    summary: 'Official seating rosters post 72 hours prior. Extended library hours active all week.',
  },
];

export const CAMPUS_FACILITIES: CampusFacility[] = [
  {
    id: 'fac-library',
    title: 'Library Hours',
    hours: '07:00 – 01:00',
    detail: 'Extended winter finals access with quiet reading rooms and warm tea carts.',
  },
  {
    id: 'fac-shuttle',
    title: 'Winter Shuttle',
    hours: 'Every 12 min',
    detail: 'Heated loop connecting Northgate, Evergreen Library, Babbage, and Residences.',
  },
  {
    id: 'fac-study',
    title: 'Study Lounges',
    hours: '24/7 Access',
    detail: 'Fireplace alcoves in Bell Tower Wing and group booths inside Kepler House.',
  },
  {
    id: 'fac-exams',
    title: 'Exam Prep Desk',
    hours: '09:00 – 20:00',
    detail: 'Daily TA walk-ins, printer station, and syllabus archiving before break.',
  },
];
