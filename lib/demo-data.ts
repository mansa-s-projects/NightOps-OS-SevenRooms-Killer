import type { Venue, VenueKey } from "./types";

export interface DepartmentDef {
  id: string;
  name: string;
  description: string;
  headcount: number;
}

export interface StaffRoleDef {
  id: string;
  title: string;
  department: string;
  description: string;
}

export const workforceDepartments: DepartmentDef[] = [
  { id: "dept-leadership", name: "Leadership", description: "General management and shift leadership", headcount: 5 },
  { id: "dept-hostess", name: "Hostess", description: "Front-of-house greeting and seating", headcount: 4 },
  { id: "dept-table-service", name: "Table Service", description: "Floor waitstaff and runner service", headcount: 8 },
  { id: "dept-bar", name: "Bar", description: "Bartenders, bar backs, and mixologists", headcount: 5 },
  { id: "dept-vip", name: "VIP Presentation", description: "VIP bottle service and setup", headcount: 3 },
  { id: "dept-security", name: "Security", description: "Door, floor, and entrance security", headcount: 5 },
  { id: "dept-housekeeping", name: "Housekeeping", description: "Cleaning and restroom upkeep", headcount: 4 },
  { id: "dept-kitchen", name: "Kitchen", description: "Culinary and food prep staff", headcount: 5 },
  { id: "dept-reservations", name: "Reservations", description: "Booking management and guest lists", headcount: 3 },
  { id: "dept-finance", name: "Finance", description: "Cashiering and end-of-night settlement", headcount: 3 },
];

export const staffRoles: StaffRoleDef[] = [
  // Leadership
  { id: "role-gm", title: "General Manager", department: "Leadership", description: "Overall venue management" },
  { id: "role-am", title: "Assistant Manager", department: "Leadership", description: "Shift operations management" },
  { id: "role-dm", title: "Duty Manager", department: "Leadership", description: "Floor duty oversight" },
  // Hostess
  { id: "role-hh", title: "Head Hostess", department: "Hostess", description: "Hostess team lead" },
  { id: "role-hos", title: "Hostess", department: "Hostess", description: "Guest greeting and seating" },
  // Table Service
  { id: "role-hw", title: "Head Waiter", department: "Table Service", description: "Waitstaff supervisor" },
  { id: "role-sw", title: "Senior Waiter", department: "Table Service", description: "Senior floor service" },
  { id: "role-w", title: "Waiter", department: "Table Service", description: "General floor service" },
  { id: "role-runner", title: "Runner", department: "Table Service", description: "Food and drink runner" },
  // Bar
  { id: "role-bl", title: "Bar Lead", department: "Bar", description: "Bar team supervisor" },
  { id: "role-bt", title: "Bartender", department: "Bar", description: "Drink preparation and service" },
  { id: "role-bb", title: "Bar Back", department: "Bar", description: "Bar support and stocking" },
  // VIP
  { id: "role-vip-host", title: "VIP Host", department: "VIP Presentation", description: "VIP guest management" },
  { id: "role-vip-setup", title: "VIP Setup", department: "VIP Presentation", description: "VIP table preparation" },
  // Security
  { id: "role-sl", title: "Security Lead", department: "Security", description: "Security team lead" },
  { id: "role-so", title: "Security Officer", department: "Security", description: "Floor and door security" },
  // Housekeeping
  { id: "role-hk", title: "Housekeeper", department: "Housekeeping", description: "Cleaning and maintenance" },
  // Kitchen
  { id: "role-chef", title: "Chef", department: "Kitchen", description: "Food preparation" },
  { id: "role-kitchen", title: "Kitchen Staff", department: "Kitchen", description: "Kitchen support" },
  // Reservations
  { id: "role-res", title: "Reservations Agent", department: "Reservations", description: "Booking management" },
  // Finance
  { id: "role-cashier", title: "Cashier", department: "Finance", description: "POS and cash handling" },
];

export const venues: Record<VenueKey,Venue> = {
  group:{name:"NightOps Group",short:"N",accent:"#d8aa55",location:"Dubai, UAE"},
  ora:{name:"ORA Club Dubai",short:"O",accent:"#d9ad61",location:"Al Habtoor City"},
  avenue:{name:"Avenue Club",short:"A",accent:"#d64949",location:"Shangri-La Dubai"},
  tape:{name:"Black Tape",short:"T",accent:"#c9cbd0",location:"Hilton Al Habtoor City"},
};
export const nights = {
 group:{event:"Dubai After Dark · Group Session",date:"Monday, 13 July 2026",occupancy:87,guests:1482,revenue:924680,target:92,tablesActive:83,tablesTotal:96,tablesPending:9,staffPresent:142,staffTotal:149,staffLate:4,staffAbsent:3},
 ora:{event:"Khaleeji Nights",date:"Monday, 13 July 2026",occupancy:94,guests:536,revenue:378420,target:108,tablesActive:31,tablesTotal:34,tablesPending:2,staffPresent:49,staffTotal:51,staffLate:1,staffAbsent:1},
 avenue:{event:"Avenue Mondays",date:"Monday, 13 July 2026",occupancy:76,guests:418,revenue:241860,target:78,tablesActive:24,tablesTotal:31,tablesPending:5,staffPresent:44,staffTotal:47,staffLate:2,staffAbsent:1},
 tape:{event:"Urban Diaries",date:"Monday, 13 July 2026",occupancy:91,guests:528,revenue:304400,target:96,tablesActive:28,tablesTotal:31,tablesPending:2,staffPresent:49,staffTotal:51,staffLate:1,staffAbsent:1},
};
export const alerts=[
 {level:"critical",title:"Security escalation",detail:"ORA · Main entrance · Assistance requested",time:"2m"},
 {level:"warning",title:"Service delay · Table 14",detail:"Black Tape · Bottle delivery exceeds 9 min",time:"4m"},
 {level:"approval",title:"AED 1,200 refund",detail:"Avenue · Manager approval required",time:"7m"},
 {level:"warning",title:"Staff coverage gap",detail:"ORA · VIP East requires one runner",time:"9m"},
 {level:"info",title:"VIP arrival approaching",detail:"Amir Al Khalifa · ORA · Table V04",time:"12m"},
 {level:"info",title:"Occupancy threshold",detail:"Black Tape has passed 90% occupancy",time:"16m"},
];
export const reservations=[
 {id:"r1",time:"00:35",guest:"Amir Al Khalifa",phone:"+971 50 821 4490",venue:"ora" as const,table:"V04",pax:8,minimum:18000,source:"Concierge",host:"Nadia",status:"Arriving"},
 {id:"r2",time:"00:45",guest:"Leila Moreau",phone:"+33 6 18 44 2011",venue:"tape" as const,table:"T17",pax:6,minimum:12000,source:"Instagram",host:"Rami",status:"Confirmed"},
 {id:"r3",time:"00:50",guest:"Omar Benali",phone:"+971 55 482 1134",venue:"avenue" as const,table:"A08",pax:10,minimum:15000,source:"Promoter",host:"Youssef",status:"Deposit paid"},
 {id:"r4",time:"01:00",guest:"Sofia Martins",phone:"+351 91 288 3184",venue:"ora" as const,table:"V11",pax:5,minimum:10000,source:"Website",host:"Nadia",status:"Confirmed"},
 {id:"r5",time:"01:15",guest:"Khaled Mansour",phone:"+971 52 667 8411",venue:"tape" as const,table:"T03",pax:12,minimum:22000,source:"WhatsApp",host:"Rami",status:"Arriving"},
 {id:"r6",time:"01:30",guest:"Maya Haddad",phone:"+971 58 711 0284",venue:"avenue" as const,table:"A14",pax:7,minimum:9000,source:"Promoter",host:"Lina",status:"Pending"},
 {id:"r7",time:"01:45",guest:"James Coleman",phone:"+44 770 112 8820",venue:"ora" as const,table:"M22",pax:4,minimum:7000,source:"Google",host:"Nadia",status:"Confirmed"},
];
export const staff=[
 {name:"Nadia Rahal",role:"Head Hostess",venue:"ORA",section:"Arrival",status:"online"},{name:"Karim Jaber",role:"Senior Waiter",venue:"ORA",section:"VIP East",status:"online"},
 {name:"Rami Nasser",role:"Host",venue:"Tape",section:"Entrance",status:"online"},{name:"David M.",role:"Security Lead",venue:"ORA",section:"Door",status:"alert"},
 {name:"Lina Saad",role:"Hostess",venue:"Avenue",section:"Reception",status:"online"},{name:"Hassan Ali",role:"Waiter",venue:"Tape",section:"T10—T18",status:"break"},
 {name:"Yousef Kamal",role:"Bar Lead",venue:"Avenue",section:"Main Bar",status:"online"},{name:"Marco Silva",role:"Runner",venue:"ORA",section:"Unassigned",status:"late"},
 {name:"Sara B.",role:"Cashier",venue:"Tape",section:"POS 2",status:"online"},{name:"Moe Hariri",role:"Bartender",venue:"ORA",section:"VIP Bar",status:"online"},
 {name:"Alex D.",role:"Security",venue:"Avenue",section:"Floor",status:"online"},{name:"Imane L.",role:"Waitress",venue:"Avenue",section:"A01—A08",status:"online"},
];
export const approvals=[
 {id:"a1",type:"refund",venue:"AVENUE",title:"Card payment reversal",requester:"Duty Manager · Samir",time:"7 min ago",reason:"Duplicate card charge confirmed by cashier and POS receipt.",value:"AED 1,200"},
 {id:"a2",type:"discount",venue:"ORA",title:"VIP service recovery · 15%",requester:"Supervisor · Mouna",time:"11 min ago",reason:"Guest experienced 18 minute bottle service delay.",value:"AED 2,340"},
 {id:"a3",type:"comp",venue:"BLACK TAPE",title:"Complimentary premium bottle",requester:"Host · Rami",time:"16 min ago",reason:"High value returning guest celebrating a birthday.",value:"AED 950"},
 {id:"a4",type:"discount",venue:"AVENUE",title:"Promoter table adjustment",requester:"Promoter · Jad",time:"22 min ago",reason:"Approved group arrived with two fewer guests.",value:"10%"},
];
export const promoterRows=[
 {name:"Jad Khoury",venue:"ORA",list:148,arrived:106,tables:9,revenue:86400,conversion:71.6,commission:6912},{name:"Yasmine B.",venue:"Black Tape",list:121,arrived:82,tables:7,revenue:74100,conversion:67.8,commission:5928},
 {name:"Malik Jones",venue:"Avenue",list:112,arrived:69,tables:6,revenue:62800,conversion:61.6,commission:5024},{name:"Nour Haddad",venue:"ORA",list:96,arrived:64,tables:5,revenue:58400,conversion:66.7,commission:4672},
 {name:"Daniel Cruz",venue:"Black Tape",list:91,arrived:52,tables:4,revenue:47600,conversion:57.1,commission:3808},{name:"Sarah K.",venue:"Avenue",list:84,arrived:49,tables:4,revenue:42100,conversion:58.3,commission:3368},
];
export const calendarEvents=[
 {day:2,time:"23:00",title:"Urban Diaries",venue:"tape"},{day:3,time:"18:00",title:"Staff training",venue:"ops"},{day:4,time:"23:00",title:"Khaleeji Night",venue:"ora"},
 {day:6,time:"23:00",title:"Avenue Sundays",venue:"avenue"},{day:7,time:"23:00",title:"Arabic Night",venue:"ora"},{day:9,time:"23:00",title:"Playground",venue:"tape"},
 {day:10,time:"16:00",title:"Content shoot",venue:"ops"},{day:11,time:"23:00",title:"Khaleeji Night",venue:"ora"},{day:13,time:"23:00",title:"Avenue Mondays",venue:"avenue"},
 {day:14,time:"23:00",title:"Urban Diaries",venue:"tape"},{day:16,time:"14:00",title:"Group review",venue:"ops"},{day:17,time:"23:00",title:"ORA Fridays",venue:"ora"},
 {day:18,time:"23:00",title:"Black Tape Live",venue:"tape"},{day:20,time:"23:00",title:"English Night",venue:"avenue"},{day:23,time:"20:00",title:"DJ soundcheck",venue:"ops"},
 {day:24,time:"23:00",title:"Khaleeji Night",venue:"ora"},{day:25,time:"23:00",title:"Tape Saturdays",venue:"tape"},{day:27,time:"23:00",title:"Avenue Mondays",venue:"avenue"},
];
export const socialRows=[
 {network:"Instagram",account:"@oraclubdubai",venue:"ORA",followers:"184K",leads:486},{network:"Instagram",account:"@tapedubai",venue:"Black Tape",followers:"126K",leads:341},
 {network:"Instagram",account:"@avenueclubdubai",venue:"Avenue",followers:"98K",leads:284},{network:"TikTok",account:"NightOps Dubai",venue:"Group",followers:"214K",leads:137},
];

export const promotersData = [
  // ORA Club Dubai
  {
    id: "p1",
    name: "Jad Khoury",
    email: "jad@nightops.ae",
    phone: "+971 50 511 2847",
    instagram: "@jadkhoury",
    venue: "ora" as const,
    guestListCount: 148,
    arrived: 106,
    tables: 9,
    revenue: 86400,
    conversionRate: 71.6,
    commission: 6912,
    status: "Active",
  },
  {
    id: "p2",
    name: "Nour Haddad",
    email: "nour@nightops.ae",
    phone: "+971 55 234 5678",
    instagram: "@nourhaddad",
    venue: "ora" as const,
    guestListCount: 96,
    arrived: 64,
    tables: 5,
    revenue: 58400,
    conversionRate: 66.7,
    commission: 4672,
    status: "Active",
  },
  {
    id: "p3",
    name: "Rashid Al Maktoum",
    email: "rashid@nightops.ae",
    phone: "+971 52 789 0123",
    instagram: "@rashalm",
    venue: "ora" as const,
    guestListCount: 82,
    arrived: 51,
    tables: 4,
    revenue: 48200,
    conversionRate: 62.2,
    commission: 3856,
    status: "Active",
  },
  {
    id: "p4",
    name: "Leila Al Mansouri",
    email: "leila@nightops.ae",
    phone: "+971 58 345 6789",
    instagram: "@leilamansouri",
    venue: "ora" as const,
    guestListCount: 67,
    arrived: 39,
    tables: 3,
    revenue: 35600,
    conversionRate: 58.2,
    commission: 2848,
    status: "Pending",
  },

  // Avenue Club
  {
    id: "p5",
    name: "Malik Jones",
    email: "malik@nightops.ae",
    phone: "+971 50 987 6543",
    instagram: "@maliksj",
    venue: "avenue" as const,
    guestListCount: 112,
    arrived: 69,
    tables: 6,
    revenue: 62800,
    conversionRate: 61.6,
    commission: 5024,
    status: "Active",
  },
  {
    id: "p6",
    name: "Sarah K.",
    email: "sarah@nightops.ae",
    phone: "+971 55 654 3210",
    instagram: "@sarahknight",
    venue: "avenue" as const,
    guestListCount: 84,
    arrived: 49,
    tables: 4,
    revenue: 42100,
    conversionRate: 58.3,
    commission: 3368,
    status: "Active",
  },
  {
    id: "p7",
    name: "Marco Silva",
    email: "marco@nightops.ae",
    phone: "+971 52 456 7890",
    instagram: "@marcosilva",
    venue: "avenue" as const,
    guestListCount: 73,
    arrived: 44,
    tables: 3,
    revenue: 38900,
    conversionRate: 60.3,
    commission: 3112,
    status: "Active",
  },

  // Black Tape
  {
    id: "p8",
    name: "Yasmine B.",
    email: "yasmine@nightops.ae",
    phone: "+971 50 222 3456",
    instagram: "@yasmineb",
    venue: "tape" as const,
    guestListCount: 121,
    arrived: 82,
    tables: 7,
    revenue: 74100,
    conversionRate: 67.8,
    commission: 5928,
    status: "Active",
  },
  {
    id: "p9",
    name: "Daniel Cruz",
    email: "daniel@nightops.ae",
    phone: "+971 55 111 2222",
    instagram: "@dancruz",
    venue: "tape" as const,
    guestListCount: 91,
    arrived: 52,
    tables: 4,
    revenue: 47600,
    conversionRate: 57.1,
    commission: 3808,
    status: "Active",
  },
  {
    id: "p10",
    name: "Amira Ezzat",
    email: "amira@nightops.ae",
    phone: "+971 52 333 4444",
    instagram: "@amiraezzat",
    venue: "tape" as const,
    guestListCount: 58,
    arrived: 31,
    tables: 2,
    revenue: 28900,
    conversionRate: 53.4,
    commission: 2312,
    status: "Inactive",
  },
];

// ============================================================================
// WORKFORCE COMMAND DEMO DATA
// ============================================================================

export interface WorkforceStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  venue: VenueKey;
  department: string;
  role: string;
  employmentType: "full_time" | "part_time" | "temporary" | "contractor" | "performer";
  employeeCode: string;
  hireDate: string;
  status: "scheduled" | "confirmed" | "checked_in" | "on_floor" | "on_break" | "late" | "absent";
  shiftStart: string;
  shiftEnd: string;
  checkInTime: string | null;
  assignedZone: string | null;
  manager: string;
}

const generateWorkforceStaff = (venue: VenueKey): WorkforceStaffMember[] => {
  const departments: Record<string, string[]> = {
    leadership: ["General Manager", "Venue Manager", "Operations Manager", "Night Manager", "Duty Manager"],
    hostess: ["Head Hostess", "Senior Hostess", "Hostess", "VIP Hostess", "Reception Hostess"],
    table_service: ["Head Waiter", "Captain Waiter", "Senior Waiter", "Waiter", "Runner", "Busser"],
    bar: ["Bar Manager", "Head Bartender", "Senior Bartender", "Bartender", "Barback"],
    vip: ["Champagne Presenter", "VIP Service Performer", "Dancer", "Performer"],
    security: ["Head of Security", "Security Supervisor", "Door Security", "Floor Security", "CCTV Operator"],
    housekeeping: ["Housekeeping Supervisor", "Senior Cleaner", "Cleaner", "Restroom Attendant"],
    kitchen: ["Executive Chef", "Head Chef", "Sous Chef", "Chef de Partie", "Kitchen Porter"],
    reservations: ["Reservations Manager", "Reservations Agent", "VIP Sales Manager"],
    finance: ["Finance Manager", "Accountant", "Cashier", "Night Auditor"],
  };

  const firstNames = [
    "Ahmed", "Ali", "Mohammed", "Hassan", "Omar", "Khalid", "Rashid", "Karim", "Ibrahim",
    "Nadia", "Layla", "Amira", "Leila", "Sara", "Yasmine", "Fatima", "Hana", "Ria",
    "Marco", "Antonio", "Giovanni", "Rosa", "Sofia", "Isabella", "Maria",
    "David", "James", "Robert", "Michael", "Kevin", "Alex", "Chris",
    "Emma", "Jessica", "Jennifer", "Lisa", "Michelle", "Rachel", "Olivia"
  ];

  const lastNames = [
    "Al-Mansouri", "Al-Maktoum", "Al-Qahtani", "Al-Shammari", "Al-Dosari",
    "Rahal", "Jaber", "Nasser", "Saad", "Hariri", "Kamal", "Silva", "Alba",
    "Moreau", "Martins", "Benali", "Coleman", "Khoury", "Haddad", "Ezzat"
  ];

  const timeSlots = [
    { start: "18:00", end: "02:00" },
    { start: "19:00", end: "03:00" },
    { start: "20:00", end: "04:00" },
    { start: "21:00", end: "05:00" },
    { start: "22:00", end: "06:00" },
  ];

  const zones = ["Entrance", "Reception", "VIP East", "VIP West", "Main Floor", "Dance Floor", "Bar", "Kitchen", "Back Office"];

  let staffId = 0;
  const staff: WorkforceStaffMember[] = [];

  Object.entries(departments).forEach(([dept, roles]) => {
    const deptCount = Math.ceil(60 / Object.keys(departments).length);
    for (let i = 0; i < deptCount; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const role = roles[i % roles.length];
      const timeSlot = timeSlots[Math.floor(Math.random() * timeSlots.length)];
      const status = Math.random() > 0.2 ?
        (Math.random() > 0.1 ?
          (Math.random() > 0.3 ? "checked_in" : "on_floor")
          : "on_break"
        )
        : (Math.random() > 0.5 ? "late" : "absent");

      staff.push({
        id: `staff-${venue}-${++staffId}`,
        name: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@nightops.ae`,
        phone: `+971 ${50 + Math.floor(Math.random() * 5)} ${Math.floor(Math.random() * 9999) + 1000}`,
        venue,
        department: dept,
        role,
        employmentType: Math.random() > 0.8 ? "contractor" : (Math.random() > 0.7 ? "part_time" : "full_time"),
        employeeCode: `${venue.substring(0, 3).toUpperCase()}-${String(staffId).padStart(4, "0")}`,
        hireDate: new Date(2024 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split("T")[0],
        status,
        shiftStart: timeSlot.start,
        shiftEnd: timeSlot.end,
        checkInTime: status !== "absent" && status !== "late" ? `${timeSlot.start.split(":")[0]}:${Math.floor(Math.random() * 60).toString().padStart(2, "0")}` : null,
        assignedZone: Math.random() > 0.2 ? zones[Math.floor(Math.random() * zones.length)] : null,
        manager: "Duty Manager · Mouna",
      });
    }
  });

  return staff.slice(0, 60);
};

export const oraStaff = generateWorkforceStaff("ora");
export const avenueStaff = generateWorkforceStaff("avenue");
export const tapeStaff = generateWorkforceStaff("tape");

export const getWorkforceStaff = (venue: VenueKey): WorkforceStaffMember[] => {
  switch (venue) {
    case "ora":
      return oraStaff;
    case "avenue":
      return avenueStaff;
    case "tape":
      return tapeStaff;
    default:
      return [...oraStaff, ...avenueStaff, ...tapeStaff];
  }
};

/* workforceDepartments and staffRoles are defined above with proper types */

export const venueZones = {
  ora: [
    { id: "zone-1", name: "Main Entrance", type: "entrance", required: 2 },
    { id: "zone-2", name: "Reception Desk", type: "reception", required: 2 },
    { id: "zone-3", name: "VIP East", type: "vip_section", required: 3 },
    { id: "zone-4", name: "VIP West", type: "vip_section", required: 3 },
    { id: "zone-5", name: "Main Floor", type: "main_floor", required: 4 },
    { id: "zone-6", name: "Dance Floor", type: "dance_floor", required: 2 },
    { id: "zone-7", name: "Main Bar", type: "bar", required: 3 },
    { id: "zone-8", name: "VIP Bar", type: "bar", required: 2 },
    { id: "zone-9", name: "Kitchen", type: "kitchen", required: 5 },
    { id: "zone-10", name: "Restrooms", type: "restroom", required: 1 },
  ],
  avenue: [
    { id: "zone-11", name: "Main Entrance", type: "entrance", required: 2 },
    { id: "zone-12", name: "Reception Desk", type: "reception", required: 2 },
    { id: "zone-13", name: "VIP Section", type: "vip_section", required: 3 },
    { id: "zone-14", name: "Main Floor", type: "main_floor", required: 3 },
    { id: "zone-15", name: "Lounge Area", type: "lounge", required: 2 },
    { id: "zone-16", name: "Main Bar", type: "bar", required: 2 },
    { id: "zone-17", name: "Kitchen", type: "kitchen", required: 4 },
  ],
  tape: [
    { id: "zone-18", name: "Main Entrance", type: "entrance", required: 2 },
    { id: "zone-19", name: "VIP Area", type: "vip_section", required: 2 },
    { id: "zone-20", name: "Main Floor", type: "main_floor", required: 4 },
    { id: "zone-21", name: "Bar Area", type: "bar", required: 3 },
    { id: "zone-22", name: "Dance Floor", type: "dance_floor", required: 2 },
    { id: "zone-23", name: "Kitchen", type: "kitchen", required: 3 },
  ],
};

export const departmentCoverageKPI = {
  ora: [
    { department: "Leadership", required: 5, scheduled: 5, checkedIn: 5, shortage: 0 },
    { department: "Hostess", required: 4, scheduled: 4, checkedIn: 3, shortage: 1 },
    { department: "Table Service", required: 8, scheduled: 8, checkedIn: 7, shortage: 1 },
    { department: "Bar", required: 5, scheduled: 5, checkedIn: 5, shortage: 0 },
    { department: "VIP Presentation", required: 3, scheduled: 3, checkedIn: 3, shortage: 0 },
    { department: "Security", required: 5, scheduled: 5, checkedIn: 5, shortage: 0 },
    { department: "Housekeeping", required: 4, scheduled: 3, checkedIn: 3, shortage: 1 },
    { department: "Kitchen", required: 5, scheduled: 5, checkedIn: 5, shortage: 0 },
    { department: "Reservations", required: 3, scheduled: 3, checkedIn: 3, shortage: 0 },
    { department: "Finance", required: 3, scheduled: 3, checkedIn: 3, shortage: 0 },
  ],
  avenue: [
    { department: "Leadership", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "Hostess", required: 3, scheduled: 3, checkedIn: 2, shortage: 1 },
    { department: "Table Service", required: 7, scheduled: 7, checkedIn: 6, shortage: 1 },
    { department: "Bar", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "VIP Presentation", required: 2, scheduled: 2, checkedIn: 2, shortage: 0 },
    { department: "Security", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "Housekeeping", required: 3, scheduled: 3, checkedIn: 2, shortage: 1 },
    { department: "Kitchen", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
  ],
  tape: [
    { department: "Leadership", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "Hostess", required: 3, scheduled: 3, checkedIn: 3, shortage: 0 },
    { department: "Table Service", required: 6, scheduled: 6, checkedIn: 5, shortage: 1 },
    { department: "Bar", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "VIP Presentation", required: 2, scheduled: 2, checkedIn: 2, shortage: 0 },
    { department: "Security", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
    { department: "Housekeeping", required: 3, scheduled: 2, checkedIn: 2, shortage: 1 },
    { department: "Kitchen", required: 4, scheduled: 4, checkedIn: 4, shortage: 0 },
  ],
};
