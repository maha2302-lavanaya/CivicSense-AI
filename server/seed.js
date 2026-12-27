import { getDb } from './db.js';
import { hashPassword } from './auth.js';
import { classifyRuleBased } from './ai.js';
import { CATEGORY_TO_DEPT_CODE } from './config.js';
import { fileURLToPath } from 'node:url';

const DEPARTMENTS = [
  { code: 'PWD', name: 'Roads & PWD', description: 'Potholes, resurfacing, footpaths, and road engineering.', sla_hours: 72, contact_email: 'pwd@civicsense.gov.in' },
  { code: 'WSB', name: 'Water & Sewerage Board', description: 'Drinking water supply, pipeline leaks, and contamination checks.', sla_hours: 36, contact_email: 'water@civicsense.gov.in' },
  { code: 'SWM', name: 'Sanitation & SWM', description: 'Garbage collection, waste dumps, sweeping, and public hygiene.', sla_hours: 24, contact_email: 'swm@civicsense.gov.in' },
  { code: 'ELE', name: 'Street Lighting & Electrical', description: 'Streetlights, exposed wiring, transformers, and power poles.', sla_hours: 24, contact_email: 'electrical@civicsense.gov.in' },
  { code: 'SWD', name: 'Storm Water Drainage', description: 'Clogged drains, waterlogging, culverts, and monsoon readiness.', sla_hours: 48, contact_email: 'drainage@civicsense.gov.in' },
  { code: 'TRF', name: 'Traffic & Transport', description: 'Traffic signals, road signage, crossings, and congestion hotspots.', sla_hours: 48, contact_email: 'traffic@civicsense.gov.in' },
  { code: 'PRK', name: 'Parks & Horticulture', description: 'Public parks, playgrounds, benches, and avenue tree pruning.', sla_hours: 96, contact_email: 'parks@civicsense.gov.in' },
  { code: 'SAF', name: 'Public Safety & Enforcement', description: 'Hazard barriers, stray dog mitigation, and structural safety.', sla_hours: 24, contact_email: 'safety@civicsense.gov.in' },
  { code: 'ENV', name: 'Environment & Pollution', description: 'Noise violations, open waste burning, and air/dust compliance.', sla_hours: 48, contact_email: 'environment@civicsense.gov.in' },
];

const CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, localities: ['Andheri West', 'Bandra East', 'Dadar', 'Powai', 'Borivali'], pin: '400053' },
  { city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209, localities: ['Dwarka Sector 12', 'Lajpat Nagar', 'Rohini Sector 7', 'Karol Bagh', 'Vasant Kunj'], pin: '110075' },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, localities: ['Koramangala', 'Whitefield', 'Indiranagar', 'HSR Layout', 'Electronic City'], pin: '560034' },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, localities: ['Velachery', 'T. Nagar', 'Adyar', 'Anna Nagar', 'Tambaram'], pin: '600042' },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, localities: ['Madhapur', 'Gachibowli', 'Kukatpally', 'Banjara Hills', 'Secunderabad'], pin: '500081' },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, localities: ['Salt Lake Sector V', 'Ballygunge', 'Howrah Station Rd', 'Park Street', 'New Town'], pin: '700091' },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, localities: ['Hinjewadi', 'Kothrud', 'Wakad', 'Viman Nagar', 'Baner'], pin: '411057' },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, localities: ['Navrangpura', 'Satellite', 'Maninagar', 'SG Highway', 'Bopal'], pin: '380009' },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, localities: ['Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'C-Scheme', 'Tonk Road'], pin: '302017' },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, localities: ['Gomti Nagar', 'Hazratganj', 'Indira Nagar', 'Aliganj', 'Alambagh'], pin: '226010' },
  { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, localities: ['Edappally', 'Kakkanad', 'Fort Kochi', 'Vyttila', 'MG Road'], pin: '682024' },
  { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126, localities: ['Arera Colony', 'MP Nagar', 'Kolar Road', 'Habibganj', 'Shahpura'], pin: '462016' },
  { city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, localities: ['GS Road', 'Dispur', 'Panbazar', 'Zoo Road', 'Maligaon'], pin: '781005' },
  { city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794, localities: ['Sector 17', 'Sector 22', 'Sector 35', 'Sector 43', 'Manimajra'], pin: '160017' },
  { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376, localities: ['Kankarbagh', 'Boring Road', 'Bailey Road', 'Rajendra Nagar', 'Patliputra'], pin: '800020' },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, localities: ['Vijay Nagar', 'Palasia', 'Bhawarkua', 'Rajwada', 'AB Road'], pin: '452010' },
  { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311, localities: ['Adajan', 'Vesu', 'Varachha', 'Athwa', 'Katargam'], pin: '395009' },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882, localities: ['Dharampeth', 'Sitabuldi', 'Wardha Road', 'Manish Nagar', 'Sadar'], pin: '440010' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, localities: ['MVP Colony', 'Gajuwaka', 'Madhurawada', 'Dwaraka Nagar', 'Rushikonda'], pin: '530017' },
  { city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245, localities: ['Patia', 'Saheed Nagar', 'Nayapalli', 'Khandagiri', 'Chandrasekharpur'], pin: '751024' },
];

const TEMPLATES = [
  {
    category: 'Roads & Potholes',
    title: 'Deep potholes on main arterial road causing accidents',
    description: 'Multiple deep potholes have developed along the main road near the primary school and bus stop, causing two-wheelers to skid daily since last two weeks.',
    statusWeights: ['Resolved', 'In Progress', 'Assigned', 'Submitted'],
  },
  {
    category: 'Roads & Potholes',
    title: 'Open manhole without safety barricade on footpath',
    description: 'An open manhole cover is missing right beside the busy pedestrian crossing near the hospital gate. Extremely dangerous at night for elderly citizens.',
    statusWeights: ['Resolved', 'In Progress', 'Under Review'],
  },
  {
    category: 'Water Supply',
    title: 'Contaminated muddy drinking water from morning supply',
    description: 'Households across the entire sector are receiving foul-smelling muddy drinking water for the past 4 days, likely due to sewage mixing into a leaking pipeline.',
    statusWeights: ['In Progress', 'Assigned', 'Resolved'],
  },
  {
    category: 'Water Supply',
    title: 'Main water pipeline burst flooding lane',
    description: 'A major drinking water pipeline burst early morning causing massive water wastage and low pressure across surrounding apartments.',
    statusWeights: ['Resolved', 'In Progress'],
  },
  {
    category: 'Sanitation & Waste',
    title: 'Uncollected overflowing garbage dump near market',
    description: 'Municipal waste collection van has not arrived for 5 days. Overflowing garbage dump is causing severe foul smell and stray cattle hazard.',
    statusWeights: ['Resolved', 'Resolved', 'Assigned', 'Submitted'],
  },
  {
    category: 'Sanitation & Waste',
    title: 'Illegal construction debris dumped on public road',
    description: 'Large piles of concrete debris and plastic waste are blocking half the lane and obstructing daily school bus movement.',
    statusWeights: ['Resolved', 'Under Review', 'Assigned'],
  },
  {
    category: 'Street Lighting',
    title: 'Stretch of 14 streetlights non-functional causing pitch dark road',
    description: 'The entire stretch leading to the metro station has had no street lighting for over 10 days, making evening commutes unsafe for women and students.',
    statusWeights: ['Resolved', 'In Progress', 'Assigned'],
  },
  {
    category: 'Street Lighting',
    title: 'Flickering LED lamp post near residential junction',
    description: 'Two streetlight poles are flickering intermittently and one lamp glass cover hangs loosely above the footpath.',
    statusWeights: ['Resolved', 'Submitted'],
  },
  {
    category: 'Drainage & Flooding',
    title: 'Blocked storm water drain causing severe waterlogging',
    description: 'Choked drainage culverts have caused stagnant rainwater up to knee height across the main intersection, triggering traffic jams and mosquito breeding.',
    statusWeights: ['In Progress', 'Resolved', 'Assigned', 'Submitted'],
  },
  {
    category: 'Drainage & Flooding',
    title: 'Overflowing sewer line entering residential lane',
    description: 'Dirty sewer water is overflowing continuously from the chamber behind the community park, creating a severe hygiene crisis for residents.',
    statusWeights: ['Resolved', 'In Progress', 'Under Review'],
  },
  {
    category: 'Traffic & Signals',
    title: 'Traffic signal not working at four-way junction',
    description: 'The main traffic light at the busy four-way intersection has been completely dead since yesterday morning, creating severe peak-hour gridlock.',
    statusWeights: ['Resolved', 'In Progress', 'Assigned'],
  },
  {
    category: 'Traffic & Signals',
    title: 'Faded zebra crossing and missing school zone signage',
    description: 'Vehicles speed past the school gate because both the zebra crossing paint and warning signboards have worn away completely.',
    statusWeights: ['Resolved', 'Under Review', 'Submitted'],
  },
  {
    category: 'Electricity & Power',
    title: 'Sparking exposed live wire hanging over footpath',
    description: 'A dangling live wire from an overloaded electric pole is sparking periodically after rain showers. Urgent life-threatening hazard near the bus shelter.',
    statusWeights: ['In Progress', 'Resolved', 'Submitted'],
  },
  {
    category: 'Electricity & Power',
    title: 'Frequent voltage fluctuations damaging appliances',
    description: 'The local transformer has been tripping repeatedly every evening with severe voltage fluctuation affecting the entire colony.',
    statusWeights: ['Resolved', 'Assigned', 'Under Review'],
  },
  {
    category: 'Public Safety',
    title: 'Leaning old tree branch threatening power lines and commuters',
    description: 'A heavy cracked tree branch hangs dangerously over the main carriageway and could collapse during strong winds.',
    statusWeights: ['Resolved', 'In Progress', 'Submitted'],
  },
  {
    category: 'Public Safety',
    title: 'Rising stray dog bite incidents near evening park',
    description: 'Multiple dog bite incidents were reported this week near the colony entrance; residents request humane sterilization and safety patrol.',
    statusWeights: ['Under Review', 'Assigned', 'Resolved'],
  },
  {
    category: 'Parks & Public Spaces',
    title: 'Broken playground swings and overgrown jogging track',
    description: 'Community park benches and kids playground swings are rusted and broken with overgrown bushes blocking the walking track.',
    statusWeights: ['Resolved', 'Resolved', 'Assigned'],
  },
  {
    category: 'Noise & Pollution',
    title: 'Open garbage burning creating toxic evening smoke',
    description: 'Waste is being burned openly along the boundary wall almost every evening, releasing thick toxic smoke affecting nearby homes and asthma patients.',
    statusWeights: ['Resolved', 'In Progress', 'Submitted'],
  },
  {
    category: 'Noise & Pollution',
    title: 'Late-night construction noise exceeding permissible limits',
    description: 'Heavy drilling and generator noise continues past midnight in a residential zone, disturbing elderly citizens and students preparing for exams.',
    statusWeights: ['Under Review', 'Resolved', 'Assigned'],
  },
];

const OFFICERS = [
  'R. Kulkarni', 'S. Iyer', 'M. Verma', 'P. Nair', 'A. Chatterjee',
  'K. Reddy', 'N. Patel', 'D. Joshi', 'V. Deshmukh', 'T. Sengupta',
];

function deterministicRand(seed) {
  let x = seed % 2147483647;
  if (x <= 0) x += 2147483646;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

export function seedDatabase({ force = false } = {}) {
  const db = getDb();
  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count;
  if (existingCount > 0 && !force) {
    return { seeded: false, complaints: existingCount };
  }

  if (force) {
    db.exec('DELETE FROM notifications;');
    db.exec('DELETE FROM complaint_updates;');
    db.exec('DELETE FROM complaint_images;');
    db.exec('DELETE FROM complaints;');
    db.exec('DELETE FROM users;');
    db.exec('DELETE FROM departments;');
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('notifications','complaint_updates','complaint_images','complaints','users','departments');");
  }

  // Insert departments
  const deptInsert = db.prepare(`
    INSERT OR IGNORE INTO departments (code, name, description, sla_hours, contact_email)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const d of DEPARTMENTS) {
    deptInsert.run(d.code, d.name, d.description, d.sla_hours, d.contact_email);
  }
  const deptRows = db.prepare('SELECT id, code, name FROM departments').all();
  const deptByCode = new Map(deptRows.map((d) => [d.code, d]));

  // Insert users (1 admin + 6 realistic citizens)
  const userInsert = db.prepare(`
    INSERT OR IGNORE INTO users (full_name, email, password_hash, role, phone, city, state, department_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  userInsert.run(
    'Ananya Deshmukh',
    'admin@civicsense.in',
    hashPassword('Admin@1234'),
    'admin',
    '+91 98200 11223',
    'New Delhi',
    'Delhi',
    deptByCode.get('PWD')?.id || null
  );

  const citizens = [
    ['Aarav Sharma', 'aarav.sharma@example.in', '+91 98111 22334', 'Mumbai', 'Maharashtra'],
    ['Priya Nair', 'priya.nair@example.in', '+91 98450 33445', 'Bengaluru', 'Karnataka'],
    ['Rohan Kulkarni', 'rohan.k@example.in', '+91 98231 44556', 'Pune', 'Maharashtra'],
    ['Meera Iyer', 'meera.iyer@example.in', '+91 98401 55667', 'Chennai', 'Tamil Nadu'],
    ['Kabir Verma', 'kabir.verma@example.in', '+91 98102 66778', 'New Delhi', 'Delhi'],
    ['Sneha Chatterjee', 'sneha.c@example.in', '+91 98301 77889', 'Kolkata', 'West Bengal'],
  ];

  for (const [name, email, phone, city, state] of citizens) {
    userInsert.run(name, email, hashPassword('Citizen@1234'), 'citizen', phone, city, state, null);
  }

  const citizenIds = db.prepare("SELECT id, full_name FROM users WHERE role = 'citizen'").all();
  const adminUser = db.prepare("SELECT id, full_name FROM users WHERE role = 'admin' LIMIT 1").get();

  const rand = deterministicRand(20260421);
  const now = Date.now();
  const totalComplaints = 64;

  const insertComplaint = db.prepare(`
    INSERT INTO complaints (
      ticket_code, citizen_id, title, description, category, ai_suggested_category,
      priority, ai_priority_score, ai_priority_factors, ai_summary, ai_analysis_json, ai_provider,
      status, state, city, locality, address, pincode, latitude, longitude,
      department_id, assigned_officer, resolution_note, duplicate_of_id, duplicate_score, upvotes,
      created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertUpdate = db.prepare(`
    INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const createdIds = [];
  const sampleDupRefs = new Map();

  for (let i = 0; i < totalComplaints; i++) {
    const cityInfo = CITIES[i % CITIES.length];
    const template = TEMPLATES[Math.floor(rand() * TEMPLATES.length)];
    const locality = cityInfo.localities[Math.floor(rand() * cityInfo.localities.length)];
    const citizen = citizenIds[Math.floor(rand() * citizenIds.length)];

    // Spread dates smoothly over the past 165 days (weighted slightly toward recent months for realistic SaaS trends)
    const monthBucket = Math.floor(Math.pow(rand(), 0.72) * 165);
    const createdMs = now - monthBucket * 24 * 60 * 60 * 1000 - Math.floor(rand() * 14) * 3600 * 1000;
    const createdDate = new Date(createdMs);

    const status = template.statusWeights[Math.floor(rand() * template.statusWeights.length)];
    const isResolved = status === 'Resolved';
    const resolvedHours = 10 + Math.floor(rand() * 98);
    const resolvedDate = isResolved
      ? new Date(Math.min(now - 3600 * 1000, createdMs + resolvedHours * 3600 * 1000))
      : null;
    const updatedDate = resolvedDate
      ? resolvedDate
      : new Date(Math.min(now - 1800 * 1000, createdMs + Math.floor(rand() * 48 + 2) * 3600 * 1000));

    const latJitter = (rand() - 0.5) * 0.08;
    const lngJitter = (rand() - 0.5) * 0.08;

    const title = `${template.title} — ${locality}`;
    const description = `${template.description} Reported location: near ${locality}, ${cityInfo.city}, ${cityInfo.state}.`;
    const analysis = classifyRuleBased(title, description, template.category);
    const deptCode = CATEGORY_TO_DEPT_CODE[template.category] || 'PWD';
    const dept = deptByCode.get(deptCode);
    const officer = ['Assigned', 'In Progress', 'Resolved'].includes(status)
      ? OFFICERS[Math.floor(rand() * OFFICERS.length)]
      : null;

    // Make 3 deliberate linked duplicates so duplicate metrics & UI badges shine
    let dupOfId = null;
    let dupScore = null;
    const dupKey = `${cityInfo.city}:${template.category}`;
    if (sampleDupRefs.has(dupKey) && createdIds.length > 10 && i % 19 === 0) {
      dupOfId = sampleDupRefs.get(dupKey);
      dupScore = 72 + Math.floor(rand() * 18);
    }

    const ticketCode = `CS-${createdDate.getFullYear()}-${String(i + 1).padStart(5, '0')}`;
    const resolutionNote = isResolved
      ? `Field crew from ${dept?.name || 'Municipal Team'} inspected ${locality}, completed corrective repair, and verified site clearance with photo log.`
      : null;

    const result = insertComplaint.run(
      ticketCode,
      citizen.id,
      title,
      description,
      template.category,
      analysis.suggestedCategory,
      analysis.priority,
      analysis.priorityScore,
      JSON.stringify(analysis.priorityFactors),
      analysis.summary,
      JSON.stringify(analysis),
      'rule-based',
      status,
      cityInfo.state,
      cityInfo.city,
      locality,
      `${locality} Main Cross, ${cityInfo.city}`,
      cityInfo.pin,
      Number((cityInfo.lat + latJitter).toFixed(5)),
      Number((cityInfo.lng + lngJitter).toFixed(5)),
      dept?.id || null,
      officer,
      resolutionNote,
      dupOfId,
      dupScore,
      Math.floor(rand() * 34) + 1,
      createdDate.toISOString(),
      updatedDate.toISOString(),
      resolvedDate ? resolvedDate.toISOString() : null
    );

    const complaintId = Number(result.lastInsertRowid);
    createdIds.push(complaintId);
    if (!sampleDupRefs.has(dupKey)) sampleDupRefs.set(dupKey, complaintId);

    // Timeline updates
    insertUpdate.run(
      complaintId,
      citizen.id,
      'citizen',
      citizen.full_name,
      null,
      'Submitted',
      `Complaint registered by citizen for ${locality}, ${cityInfo.city}. AI triaged as ${analysis.priority} priority (${analysis.priorityScore}/100).`,
      createdDate.toISOString()
    );

    if (status !== 'Submitted') {
      const reviewDate = new Date(Math.min(updatedDate.getTime(), createdMs + 4 * 3600 * 1000));
      insertUpdate.run(
        complaintId,
        adminUser.id,
        'admin',
        adminUser.full_name,
        'Submitted',
        'Under Review',
        `Routed to ${dept?.name || 'Municipal Desk'} for verification and SLA scheduling.`,
        reviewDate.toISOString()
      );
    }

    if (['Assigned', 'In Progress', 'Resolved'].includes(status)) {
      const assignDate = new Date(Math.min(updatedDate.getTime(), createdMs + 10 * 3600 * 1000));
      insertUpdate.run(
        complaintId,
        adminUser.id,
        'admin',
        adminUser.full_name,
        'Under Review',
        'Assigned',
        `Assigned to field officer ${officer} (${dept?.name || 'Department Team'}).`,
        assignDate.toISOString()
      );
    }

    if (['In Progress', 'Resolved'].includes(status)) {
      const progDate = new Date(Math.min(updatedDate.getTime(), createdMs + 22 * 3600 * 1000));
      insertUpdate.run(
        complaintId,
        adminUser.id,
        'admin',
        adminUser.full_name,
        'Assigned',
        'In Progress',
        `Inspection team dispatched to ${locality}. Work order actively underway.`,
        progDate.toISOString()
      );
    }

    if (isResolved) {
      insertUpdate.run(
        complaintId,
        adminUser.id,
        'admin',
        adminUser.full_name,
        'In Progress',
        'Resolved',
        resolutionNote,
        resolvedDate.toISOString()
      );
    }

    // Notifications for the primary demo citizen account
    if (citizen.id === citizenIds[0].id) {
      insertNotif.run(
        citizen.id,
        complaintId,
        ticketCode,
        `Status updated to ${status}`,
        `Your report "${title.slice(0, 56)}" is now ${status}.`,
        isResolved ? 'resolved' : 'status',
        isResolved ? 0 : 1,
        updatedDate.toISOString()
      );
    }
  }

  return { seeded: true, complaints: totalComplaints };
}

// Allow running directly via `node server/seed.js --force`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const force = process.argv.includes('--force');
  const res = seedDatabase({ force });
  console.log('[CivicSense Seed]', res);
}
