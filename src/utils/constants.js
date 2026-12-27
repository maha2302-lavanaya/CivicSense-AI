export const CATEGORIES = [
  'Roads & Potholes',
  'Water Supply',
  'Sanitation & Waste',
  'Street Lighting',
  'Drainage & Flooding',
  'Traffic & Signals',
  'Electricity & Power',
  'Public Safety',
  'Parks & Public Spaces',
  'Noise & Pollution',
];

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const INDIAN_CITIES = [
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  { city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  { city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366 },
  { city: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.391 },
  { city: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  { city: 'Vadodara', state: 'Gujarat', lat: 22.3072, lng: 73.1812 },
  { city: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394 },
];

export const INDIAN_STATES = Array.from(
  new Set([
    ...INDIAN_CITIES.map((c) => c.state),
    'Goa',
    'Himachal Pradesh',
    'Jammu & Kashmir',
    'Jharkhand',
    'Manipur',
    'Meghalaya',
    'Punjab',
    'Sikkim',
    'Uttarakhand',
  ])
).sort();

export const STATUS_COLORS = {
  Submitted: 'bg-slate-500/15 text-slate-200 border-slate-400/30',
  'Under Review': 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  Assigned: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  'In Progress': 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  Resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
};

export const PRIORITY_COLORS = {
  Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  High: 'bg-orange-500/15 text-orange-300 border-orange-400/35',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  Low: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
};

export const CHART_COLORS = [
  '#2dd4bf', // teal-400
  '#38bdf8', // sky-400
  '#818cf8', // indigo-400
  '#f59e0b', // amber-500
  '#fb7185', // rose-400
  '#10b981', // emerald-500
  '#c084fc', // purple-400
  '#f97316', // orange-500
  '#22d3ee', // cyan-400
  '#a3e635', // lime-400
];

export const STATUS_CHART_COLORS = {
  Submitted: '#94a3b8',
  'Under Review': '#38bdf8',
  Assigned: '#818cf8',
  'In Progress': '#f59e0b',
  Resolved: '#10b981',
  Rejected: '#f43f5e',
};

export const PRIORITY_CHART_COLORS = {
  Critical: '#f43f5e',
  High: '#fb923c',
  Medium: '#f59e0b',
  Low: '#2dd4bf',
};
