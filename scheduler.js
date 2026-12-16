export const todayISO = () => new Date().toISOString().slice(0, 10);
export const tomorrowISO = () => { const date = new Date(); date.setDate(date.getDate() + 1); return date.toISOString().slice(0, 10); };
export const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const normalise = (value) => String(value || "").trim().toLowerCase();

const number = (value) => Math.max(0, Number(value) || 0);
const textList = (value) => [...new Map((Array.isArray(value) ? value : String(value || "").split(/[\n,;]+/)).map((item) => String(item || "").trim()).filter(Boolean).map((item) => [normalise(item), item])).values()];
const sourceSeed = [
  ["src-ml", "MingLiong Mados", "Sandpit"], ["src-gsl", "GuanSengLee", "Sandpit"], ["src-gd", "GD Linggiu", "Sandpit"],
  ["src-kl", "KL Building", "Quarry"], ["src-bj", "BJ", "Quarry"], ["src-qcp", "QCP Manufacturing Kg Sawah", "Supplier"],
];
const materialSeed = [
  ["mat-ml-1x", "src-ml", "1x cuci", "Sand", "Near"], ["mat-gsl-1x", "src-gsl", "1x cuci", "Sand", "Near"],
  ["mat-ml-2x", "src-ml", "2x cuci", "Sand", "Near"], ["mat-gsl-2x", "src-gsl", "2x cuci", "Sand", "Near"],
  ["mat-ml-kasar", "src-ml", "Pasir Kasar", "Sand", "Near"], ["mat-gsl-kasar", "src-gsl", "Pasir Kasar", "Sand", "Near"],
  ["mat-ml-serdang", "src-ml", "Pasir Serdang", "Sand", "Near"], ["mat-ml-halus", "src-ml", "Pasir Halus", "Sand", "Near"],
  ["mat-gsl-halus", "src-gsl", "Pasir Halus", "Sand", "Near"], ["mat-ml-jagung", "src-ml", "Pasir Jagung", "Sand", "Near"],
  ["mat-kl-cr", "src-kl", "Crusher Run", "Stone", "Stone"], ["mat-kl-20", "src-kl", "20mm", "Stone", "Stone"],
  ["mat-qcp-jagung", "src-qcp", "Pasir Jagung", "Sand", "Far"], ["mat-bj-20", "src-bj", "20mm", "Stone", "Stone"], ["mat-bj-cr", "src-bj", "Crusher Run", "Stone", "Stone"],
];
const truckSeed = [
  ["1349", "JSE", "Off", 4, 3, 1, 0], ["1390", "JRM", "Off", 4, 3, 1, 0], ["1867", "JYJ", "Available", 5, 3, 1, 1],
  ["3726", "JRR", "Off", 4, 3, 1, 0], ["3772", "ANS", "Available", 5, 4, 0, 1], ["4460", "JSN", "Off", 3, 3, 1, 1],
  ["5274", "JYY", "Available", 5, 4, 0, 1], ["6128", "JJY", "Off", 4, 3, 1, 0], ["6307", "JSH", "Available", 4, 3, 1, 0],
  ["7914", "JYM", "Available", 5, 3, 1, 1], ["7962", "JYF", "Available", 5, 4, 0, 1], ["9465", "PRL", "Available", 5, 4, 0, 1],
];

function zoneKey(zone) { const item = normalise(zone); return item === "stone" || item === "batu" ? "stone" : item === "far" || item === "jauh" ? "far" : "near"; }
function profileKey(profile) { return `${number(profile.near)}|${number(profile.far)}|${number(profile.stone)}`; }
function profileTotal(profile) { return number(profile.near) + number(profile.far) + number(profile.stone); }
function normaliseProfiles(profiles, fallback = []) {
  const cleaned = (Array.isArray(profiles) ? profiles : fallback).map((profile, index) => ({ id: profile.id || `cap-${index + 1}`, near: number(profile.near), far: number(profile.far), stone: number(profile.stone) })).filter((profile) => profileTotal(profile) > 0);
  const unique = [...new Map(cleaned.map((profile) => [profileKey(profile), profile])).values()];
  return unique.length ? unique : [{ id: "cap-1", near: 1, far: 0, stone: 0 }];
}
// The first Smart Fleet upgrade treated a Far trip as merely one of five
// interchangeable slots.  That is not how the sand routes work: a Far route
// consumes enough time that the normal full-day pattern is 3 Near + 1 Far.
// Keep the earlier converter only to recognise and safely correct generated
// v7 profiles during the v8 migration below.
function legacyProfilesV7(truck) {
  const daily = number(truck.dailyMax || 3); const far = number(truck.farMax); const stone = number(truck.stoneMax);
  const profiles = [{ id: "cap-near", near: daily, far: 0, stone: 0 }];
  if (far) profiles.push({ id: "cap-far", near: Math.max(0, daily - far), far, stone: 0 });
  if (stone) profiles.push({ id: "cap-stone", near: Math.max(0, daily - stone), far: 0, stone });
  if (far && stone && far + stone <= daily) profiles.push({ id: "cap-mixed", near: Math.max(0, daily - far - stone), far, stone });
  return normaliseProfiles(profiles);
}
function legacyProfiles(truck) {
  const daily = number(truck.dailyMax || 3); const far = number(truck.farMax); const stone = number(truck.stoneMax);
  const profiles = [{ id: "cap-near", near: daily, far: 0, stone: 0 }];
  // A Far route is deliberately capped at 3 Near + Far, even when a truck can
  // make five Near loads.  With a Stone route on top, 3 Near + Far + Stone is
  // the normal five-load combination.
  if (far) profiles.push({ id: "cap-far", near: Math.min(3, Math.max(0, daily - far)), far, stone: 0 });
  if (stone) profiles.push({ id: "cap-stone", near: Math.max(0, daily - stone), far: 0, stone });
  if (far && stone && far + stone <= daily) profiles.push({ id: "cap-mixed", near: Math.min(3, Math.max(0, daily - far - stone)), far, stone });
  return normaliseProfiles(profiles);
}
function profilesMatch(left, right) {
  const keys = (items) => normaliseProfiles(items).map(profileKey).sort().join(",");
  return keys(left) === keys(right);
}
function capabilitiesFromLegacy(daily, near, far, stone) { return legacyProfiles({ dailyMax: daily, nearMax: near, farMax: far, stoneMax: stone }); }

export function truckLabel(truck) { return [truck?.prefix, truck?.number].filter(Boolean).join(" ") || "Unknown truck"; }
export function driverById(state, driverId) { return (state.drivers || []).find((item) => item.id === driverId); }
// A daily pairing can temporarily move a driver to another vehicle. An empty
// daily pairing deliberately means that this truck has no driver for that date.
export function driverForTruckOnDate(state, truckId, date) {
  const drivers = (state.drivers || []).filter((driver) => driver.active !== false);
  const daily = (state.dailyDriverAssignments || []).find((entry) => entry.date === date && entry.truckId === truckId);
  if (daily) return driverById(state, daily.driverId) || null;
  const movedDriverIds = new Set((state.dailyDriverAssignments || []).filter((entry) => entry.date === date && entry.driverId).map((entry) => entry.driverId));
  return drivers.find((driver) => driver.defaultTruckId === truckId && !movedDriverIds.has(driver.id)) || null;
}
export function driverIdForTruckOnDate(state, truckId, date) { return driverForTruckOnDate(state, truckId, date)?.id || ""; }
function recordedDriverId(state, item) { return driverById(state, item?.driverId)?.id || driverIdForTruckOnDate(state, item?.truckId, item?.date); }
export function sourceById(state, sourceId) { return state.sources.find((item) => item.id === sourceId); }
export function materialById(state, materialId) { return state.materials.find((item) => item.id === materialId); }
export function sourceShort(sourceName) { const name = normalise(sourceName); if (name.includes("ming")) return "ML"; if (name.includes("guan")) return "GSL"; if (name.includes("linggiu") || name === "gd") return "GD"; if (name.includes("qcp")) return "QCP"; return sourceName || "-"; }
export function materialLabel(state, materialId) { const material = materialById(state, materialId); return material ? `${material.name} — ${sourceById(state, material.sourceId)?.name || "Unknown source"}` : "Material not set"; }
export function materialFields(state, materialId) { const material = materialById(state, materialId); const source = material && sourceById(state, material.sourceId); return { materialId: material?.id || "", sourceId: source?.id || "", source: source?.name || "", product: material?.name || "", productLabel: material ? `${material.name} ${sourceShort(source?.name)}` : "" }; }
export function activeProfiles(truck) {
  if (normalise(truck?.status) === "scheduled repair") { const repair = { id: "repair", ...(truck.repairCapacity || {}) }; return profileTotal(repair) ? [{ ...repair, near: number(repair.near), far: number(repair.far), stone: number(repair.stone) }] : []; }
  const plate=String(truck?.number||truck?.registration||"").replace(/\s/g,"");
  // Latest operator-confirmed capacity for both older trucks.
  if(["4460","6307"].includes(plate))return [
    {id:"cap-near",near:4,far:0,stone:0},
    {id:"cap-far",near:2,far:1,stone:0},
    {id:"cap-conditional-stone",near:3,far:0,stone:1}
  ];
  return normaliseProfiles(truck?.capabilities, legacyProfiles(truck || {}));
}
export function maximumTruckTrips(truck) { return Math.max(0, ...activeProfiles(truck).map(profileTotal)); }
export function comfortableTruckTrips(truck) {
  const maximum = maximumTruckTrips(truck);
  // Newer five-load trucks normally work four loads. Older four-load trucks
  // normally work three; the dispatcher may still use their saved maximum when
  // demand is genuinely high.
  const fallback = maximum >= 5 ? 4 : Math.min(3, maximum);
  return Math.min(maximum, Math.max(1, number(truck?.comfortableLoads) || fallback));
}
export function capabilitySummary(truck) { return activeProfiles(truck).map((profile) => [profile.near ? `${profile.near}N` : "", profile.far ? `${profile.far}F` : "", profile.stone ? `${profile.stone}S` : ""].filter(Boolean).join(" + ")).join("  |  "); }
export function isDispatchable(truck) { return ["available", "active", "scheduled repair", "quarry only"].includes(normalise(truck?.status)) && maximumTruckTrips(truck) > 0; }
// Availability is date-specific: yesterday's Off/Breakdown never blocks a
// truck from tomorrow's planning unless it is marked unavailable again.
export function dailyTruckStatusForDate(state, truck, date) {
  const saved = (state.dailyTruckStatuses || []).find((entry) => entry.date === date && entry.truckId === truck?.id);
  // Only explicitly persistent breakdowns carry forward; historical daily records retain their meaning.
  const repairEvent = (state.dailyTruckStatuses || []).filter(entry=>entry.truckId===truck?.id && entry.date<=date && typeof entry.persistentBreakdown==="boolean").sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(repairEvent?.persistentBreakdown && saved?.persistentBreakdown!==false) return {status:"Breakdown",statusReason:repairEvent.statusReason||"Awaiting repair clearance",repairTime:"Morning",earlyRepair:false,persistentBreakdown:true};
  if (saved) return { status: saved.status, statusReason: saved.statusReason || "", repairTime: saved.repairTime === "Afternoon" ? "Afternoon" : "Morning", earlyRepair: Boolean(saved.earlyRepair) };
  return { status: "Available", statusReason: "", repairTime: truck?.repairTime === "Afternoon" ? "Afternoon" : "Morning", earlyRepair: false };
}

// Driver availability is deliberately permanent, while the operational
// status above is deliberately date-specific. This keeps a truck with no
// driver out of every plan until it is switched back on, without making a
// previous day's Off or Breakdown status follow it into tomorrow.
export function effectiveDailyTruckStatus(state, truck, date) {
  const daily = dailyTruckStatusForDate(state, truck, date);
  if (["off", "breakdown"].includes(normalise(daily.status))) return daily;
  const hasDefaultDriver = (state.drivers || []).some((driver) => driver.active !== false && driver.defaultTruckId === truck?.id);
  const assignedDriver = driverForTruckOnDate(state, truck?.id, date);
  const explicitlyNoDriver = (state.dailyDriverAssignments || []).some((entry) => entry.date === date && entry.truckId === truck?.id && !entry.driverId);
  if (explicitlyNoDriver || (truck?.driverAvailability === "No driver" && !assignedDriver) || (hasDefaultDriver && !assignedDriver)) return { ...daily, status: "No Driver", statusReason: daily.statusReason || "No driver assigned" };
  return daily;
}

export function customerAllowedMaterialIds(state, customer) {
  if (!customer) return [];
  const rules = Array.isArray(customer.materialRules) ? customer.materialRules : [];
  if (!rules.length) return (customer.materialIds || []).filter((id) => materialById(state, id));
  return state.materials.filter((material) => rules.some((rule) => normalise(rule.materialName) === normalise(material.name) && (rule.sourceMode === "Any" || (rule.sourceIds || []).includes(material.sourceId)))).map((material) => material.id);
}
export function defaultCustomerMaterialId(state, customer) { return customerAllowedMaterialIds(state, customer)[0] || ""; }
export function customerRuleSummary(state, customer) {
  const rules = customer?.materialRules || [];
  return rules.length ? rules.map((rule) => {
    const sourceIds = state.materials
      .filter((material) => normalise(material.name) === normalise(rule.materialName) && (rule.sourceMode === "Any" || (rule.sourceIds || []).includes(material.sourceId)))
      .map((material) => material.sourceId);
    const sources = [...new Set(sourceIds)].map((id) => sourceShort(sourceById(state, id)?.name)).filter(Boolean).join("/");
    return `${rule.materialName} (${sources || (rule.sourceMode === "Any" ? "any saved source" : "choose source")})`;
  }).join("; ") : "No material rule";
}
export function makeOrderFromMaterial(order, state) {
  const target = state.customers.find((item) => item.id === order.customerId); const materialId = order.materialId || defaultCustomerMaterialId(state, target); const details = materialFields(state, materialId);
  return { ...order, ...details, kind: materialById(state, materialId)?.kind || order.kind || target?.kind || "Sand", zone: order.zone || target?.defaultZone || materialById(state, materialId)?.defaultZone || "Near", updatedAt: new Date().toISOString() };
}

function customerSeed(materials) {
  const rules = (name, kind, defaultZone, materialRules, notes = "") => ({ id: `customer-${name.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`, name, kind, defaultZone, materialRules: materialRules.map((rule, index) => ({ id: `rule-${name.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${index + 1}`, ...rule })), marginPerLoad: 0, notes, updatedAt: new Date().toISOString() });
  const customers = [
    rules("Durable Kempas", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Durable Senai", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Durable Ulu Choh", "Sand", "Far", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Top Mix JB City", "Sand", "Near", [{ materialName: "2x cuci", sourceMode: "Specific", sourceIds: ["src-gsl"] }], "Hantar Palong C GuanSengLee sahaja!"),
    rules("Top Mix Kota Puteri", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Prima Precast", "Sand", "Near", [{ materialName: "2x cuci", sourceMode: "Specific", sourceIds: ["src-gsl"] }]),
    rules("CK Plentong", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("CK Ulu Tiram", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Specific", sourceIds: ["src-gsl"] }]),
    rules("Zhin Heng Saleng", "Sand", "Near", [{ materialName: "Pasir Kasar", sourceMode: "Any", sourceIds: [] }, { materialName: "Pasir Serdang", sourceMode: "Specific", sourceIds: ["src-ml"] }, { materialName: "Pasir Halus", sourceMode: "Any", sourceIds: [] }]),
    rules("Ginson Kulai", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Ginson Seelong", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Kulai Chuan Seng", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Yong Seng Hardware", "Sand", "Near", [{ materialName: "Pasir Kasar", sourceMode: "Any", sourceIds: [] }, { materialName: "Pasir Serdang", sourceMode: "Specific", sourceIds: ["src-ml"] }]),
    rules("Lim & Lam Hardware", "Sand", "Near", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("IPS Precast", "Sand", "Far", [{ materialName: "2x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Aurum Precast", "Sand", "Far", [{ materialName: "2x cuci", sourceMode: "Specific", sourceIds: ["src-gsl"] }]),
    rules("CK Mutiara Bestari", "Sand", "Far", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("CK Lima Kedai", "Sand", "Far", [{ materialName: "1x cuci", sourceMode: "Any", sourceIds: [] }]),
    rules("Sudi Bina Bukit Amber", "Sand", "Far", [{ materialName: "Pasir Jagung", sourceMode: "Specific", sourceIds: ["src-qcp"] }]),
    rules("Infraway Kong Kong", "Stone", "Stone", [{ materialName: "Crusher Run", sourceMode: "Specific", sourceIds: ["src-kl"] }]),
  ];
  return customers.map((customer) => ({ ...customer, materialIds: stateMaterialIds({ materials, sources: sourceSeed.map(([id, name, type]) => ({ id, name, type })) }, customer) }));
}
function stateMaterialIds(state, customer) { return customerAllowedMaterialIds({ ...state, customers: [] }, customer); }
function sourcePermitDefaults(source) {
  if (source.type !== "Sandpit") return { permitScheme: "None", permitCostPerDay: 0 };
  const name = normalise(source.name);
  if (name.includes("ming")) return { permitScheme: "Daily", permitCostPerDay: 130 };
  if (name.includes("guan") || name.includes("linggiu") || name === "gd") return { permitScheme: "Period", permitCostPerDay: 0 };
  return { permitScheme: "Daily", permitCostPerDay: 0 };
}

export function defaultState() {
  const date = tomorrowISO(); const now = new Date().toISOString();
  const sources = sourceSeed.map(([id, name, type]) => ({ id, name, type, notes: "", weighbridgeContact: "", quarryNote: "", quarryCustomers: [], ...sourcePermitDefaults({ name, type }), updatedAt: now }));
  const materials = materialSeed.map(([id, sourceId, name, kind, defaultZone]) => ({ id, sourceId, name, kind, defaultZone, notes: "", updatedAt: now }));
  const trucks = truckSeed.map(([plate, prefix, status, daily, near, far, stone]) => ({ id: `truck-${plate}`, prefix, number: plate, frontTippingDirection: initialTippingDirection({number:plate}), status, driverAvailability: "Driver available", capabilities: capabilitiesFromLegacy(daily, near, far, stone), comfortableLoads: daily >= 5 ? 4 : Math.min(3, daily), repairCapacity: { near: 0, far: 0, stone: 0 }, repairTime: "Morning", earlyRepair: false, dailyMax: daily, nearMax: near, farMax: far, stoneMax: stone, notes: "", updatedAt: now }));
  const customers = customerSeed(materials);
  const byName = new Map(customers.map((item) => [item.name, item]));
  const orderRows = [["Durable Kempas", 8], ["Durable Senai", 8], ["Top Mix JB City", 4], ["Top Mix Kota Puteri", 3], ["Zhin Heng Saleng", 2, "", true], ["IPS Precast", 2], ["Infraway Kong Kong", 2]];
  const orders = orderRows.map(([name, loads, notes = "", early = false]) => { const target = byName.get(name); return makeOrderFromMaterial({ id: uid("order"), date, customerId: target.id, loads, zone: target.defaultZone, kind: target.kind, materialId: defaultCustomerMaterialId({ sources, materials, customers }, target), early, notes }, { sources, materials, customers }); });
  return { schemaVersion: 19, companyName: "My Transport Dispatch", notices: ["Operasi JPJ: check documents, tyre condition and load cover before moving."], trucks, drivers: [], sources, materials, customers, orders, assignments: [], tripLogs: [], extraTripLogs: [], quarryTripLogs: [], quarryEnquiries: [], quarryRequests: [], quarryOnlyEntries: [], sandpitEntries: [], sandpitPermits: [], dailyFleetPlans: [], dailyTruckStatuses: [], dailyDriverAssignments: [], messageRemarks: [], driverAbsences: [], planLocks: [], makeUps: [], settings: { storageMode: "phone-only", lastBackupAt: "", lastBackupDate: "", sandpitPermitCost: 0, themePreference: "system", screenOrientation: "auto" }, updatedAt: now };
}

export function ensureState(raw) {
  const seed = defaultState(); if (!raw || !Array.isArray(raw.trucks)) return seed;
  const state = {
    ...seed, ...raw, settings: { ...seed.settings, ...(raw.settings || {}), lastBackupAt: raw.settings?.lastBackupAt || "", lastBackupDate: raw.settings?.lastBackupDate || "", sandpitPermitCost: number(raw.settings?.sandpitPermitCost), screenOrientation: Number(raw.schemaVersion || 0) < 11 ? "auto" : (raw.settings?.screenOrientation || "auto") }, notices: Array.isArray(raw.notices) ? raw.notices : seed.notices,
    sources: Array.isArray(raw.sources) && raw.sources.length ? raw.sources : seed.sources, materials: Array.isArray(raw.materials) && raw.materials.length ? raw.materials : seed.materials,
    customers: Array.isArray(raw.customers) ? raw.customers : seed.customers, orders: Array.isArray(raw.orders) ? raw.orders : [], assignments: Array.isArray(raw.assignments) ? raw.assignments : [], tripLogs: Array.isArray(raw.tripLogs) ? raw.tripLogs : [], extraTripLogs: Array.isArray(raw.extraTripLogs) ? raw.extraTripLogs : [], quarryTripLogs: Array.isArray(raw.quarryTripLogs) ? raw.quarryTripLogs : [], quarryEnquiries: Array.isArray(raw.quarryEnquiries) ? raw.quarryEnquiries : [], quarryRequests: Array.isArray(raw.quarryRequests) ? raw.quarryRequests : [], quarryOnlyEntries: Array.isArray(raw.quarryOnlyEntries) ? raw.quarryOnlyEntries : [], sandpitEntries: Array.isArray(raw.sandpitEntries) ? raw.sandpitEntries : [], sandpitPermits: Array.isArray(raw.sandpitPermits) ? raw.sandpitPermits : [], dailyFleetPlans: Array.isArray(raw.dailyFleetPlans) ? raw.dailyFleetPlans : [], dailyTruckStatuses: Array.isArray(raw.dailyTruckStatuses) ? raw.dailyTruckStatuses : [], dailyDriverAssignments: Array.isArray(raw.dailyDriverAssignments) ? raw.dailyDriverAssignments : [], drivers: Array.isArray(raw.drivers) ? raw.drivers : [], messageRemarks: Array.isArray(raw.messageRemarks) ? raw.messageRemarks : [], driverAbsences: Array.isArray(raw.driverAbsences) ? raw.driverAbsences : [], planLocks: Array.isArray(raw.planLocks) ? raw.planLocks : [], makeUps: Array.isArray(raw.makeUps) ? raw.makeUps : [],
  };
  state.sources = state.sources.map((source) => { const type = source.id === "src-qcp" || normalise(source.name).includes("qcp") ? "Supplier" : (source.type || "Sandpit"); const normalisedSource = { ...source, type }; const defaults = sourcePermitDefaults(normalisedSource); return { ...normalisedSource, weighbridgeContact: source.weighbridgeContact || source.timbangContact || "", quarryNote: source.quarryNote || "", quarryCustomers: textList(source.quarryCustomers || source.quarryCustomerList), ...defaults, permitScheme: type === "Sandpit" ? (source.permitScheme || defaults.permitScheme) : "None", permitCostPerDay: type === "Sandpit" ? (source.permitCostPerDay === undefined ? defaults.permitCostPerDay : number(source.permitCostPerDay)) : 0 }; });
  state.trucks = raw.trucks.map((truck) => {
    const oldGeneratedProfiles = legacyProfilesV7(truck); const shouldCorrectGeneratedV7Profiles = Number(raw.schemaVersion || 0) < 8 && Array.isArray(truck.capabilities) && profilesMatch(truck.capabilities, oldGeneratedProfiles);
    const capabilities = shouldCorrectGeneratedV7Profiles ? legacyProfiles(truck) : normaliseProfiles(truck.capabilities, legacyProfiles(truck)); const repairCapacity = { near: number(truck.repairCapacity?.near), far: number(truck.repairCapacity?.far), stone: number(truck.repairCapacity?.stone) };
    const active = normalise(truck.status) === "scheduled repair" && profileTotal(repairCapacity) ? [{ ...repairCapacity, id: "repair" }] : normalise(truck.status) === "scheduled repair" ? [] : capabilities;
    const maximum = Math.max(0, ...active.map(profileTotal)); const fallbackComfort = maximum >= 5 ? 4 : Math.min(3, maximum);
    return { ...truck, prefix: truck.prefix || "", number: truck.number || truck.registration || "", frontTippingDirection: truck.frontTippingDirection ?? initialTippingDirection(truck), status: truck.status || "Available", driverAvailability: truck.driverAvailability === "No driver" ? "No driver" : "Driver available", statusReason: truck.statusReason || "", capabilityModel: "sand-v2", capabilities, comfortableLoads: Math.min(maximum || 1, Math.max(1, number(truck.comfortableLoads) || fallbackComfort)), repairCapacity, repairTime: truck.repairTime === "Afternoon" ? "Afternoon" : "Morning", earlyRepair: Boolean(truck.earlyRepair), dailyMax: maximum, nearMax: Math.max(0, ...active.map((profile) => profile.near)), farMax: Math.max(0, ...active.map((profile) => profile.far)), stoneMax: Math.max(0, ...active.map((profile) => profile.stone)), notes: truck.notes || "", updatedAt: truck.updatedAt || new Date().toISOString() };
  });
  state.drivers = state.drivers.filter((driver) => String(driver?.name || "").trim()).map((driver) => ({ id: driver.id || uid("driver"), name: String(driver.name).trim(), phone: driver.phone || "", notes: driver.notes || "", active: driver.active !== false, defaultTruckId: state.trucks.some((truck) => truck.id === driver.defaultTruckId) ? driver.defaultTruckId : "", sequence: number(driver.sequence) || 0, updatedAt: driver.updatedAt || new Date().toISOString() }));
  state.dailyDriverAssignments = state.dailyDriverAssignments.filter((entry) => entry?.date && state.trucks.some((truck) => truck.id === entry.truckId) && (!entry.driverId || state.drivers.some((driver) => driver.id === entry.driverId))).map((entry) => ({ id: entry.id || uid("daily-driver"), date: entry.date, truckId: entry.truckId, driverId: entry.driverId || "", updatedAt: entry.updatedAt || new Date().toISOString() }));
  state.dailyFleetPlans = state.dailyFleetPlans.filter((plan) => plan?.date && state.trucks.some((truck) => truck.id === plan.truckId)).map((plan) => ({ id: plan.id || uid("daily-fleet-plan"), date: plan.date, truckId: plan.truckId, near: number(plan.near), far: number(plan.far), stone: number(plan.stone), updatedAt: plan.updatedAt || new Date().toISOString() }));
  state.dailyTruckStatuses = state.dailyTruckStatuses.filter((entry) => entry?.date && state.trucks.some((truck) => truck.id === entry.truckId)).map((entry) => ({ id: entry.id || uid("daily-truck-status"), date: entry.date, truckId: entry.truckId, status: ["Available", "Quarry Only", "Off", "Breakdown", "Scheduled Repair"].includes(entry.status) ? entry.status : "Available", statusReason: entry.statusReason || "", repairTime: entry.repairTime === "Afternoon" ? "Afternoon" : "Morning", earlyRepair: Boolean(entry.earlyRepair), ...(typeof entry.persistentBreakdown === "boolean" ? { persistentBreakdown: entry.persistentBreakdown } : {}), updatedAt: entry.updatedAt || new Date().toISOString() }));
  state.sandpitEntries = state.sandpitEntries.filter((entry) => entry?.date && state.trucks.some((truck) => truck.id === entry.truckId) && sourceById(state, entry.sourceId)?.type === "Sandpit").map((entry) => ({ id: entry.id || uid("sandpit-entry"), date: entry.date, truckId: entry.truckId, sourceId: entry.sourceId, updatedAt: entry.updatedAt || new Date().toISOString() }));
  state.quarryTripLogs = state.quarryTripLogs.filter((entry) => entry?.date && state.trucks.some((truck) => truck.id === entry.truckId)).map((entry) => ({ id: entry.id || uid("quarry-log"), date: entry.date, truckId: entry.truckId, driverId: driverById(state, entry.driverId)?.id || driverIdForTruckOnDate(state, entry.truckId, entry.date), sourceId: sourceById(state, entry.sourceId)?.type === "Quarry" ? entry.sourceId : "", materialId: materialById(state, entry.materialId)?.sourceId === entry.sourceId ? entry.materialId : "", customerName: entry.customerName || entry.destination || "", loads: number(entry.loads), remark: entry.remark || "", updatedAt: entry.updatedAt || new Date().toISOString() }));
  const findLegacyMaterial = (candidate, fallback = []) => {
    const supplied = normalise(candidate?.source || candidate?.supplier); const product = normalise(candidate?.product || candidate?.productLabel);
    return state.materials.find((material) => { const source = sourceById(state, material.sourceId); return (!supplied || normalise(source?.name).includes(supplied) || supplied.includes(normalise(source?.name))) && (!product || normalise(material.name) === product || normalise(candidate?.productLabel).includes(normalise(material.name))); })?.id || fallback[0] || "";
  };
  state.customers = state.customers.map((customer) => {
    let materialIds = Array.isArray(customer.materialIds) ? customer.materialIds.filter((id) => materialById(state, id)) : [];
    if (!materialIds.length && Array.isArray(customer.accepted)) materialIds = customer.accepted.map((item) => findLegacyMaterial(item)).filter(Boolean);
    const materialRules = Array.isArray(customer.materialRules) && customer.materialRules.length ? customer.materialRules.map((rule, index) => ({ id: rule.id || `${customer.id}-rule-${index + 1}`, materialName: rule.materialName || "", sourceMode: rule.sourceMode === "Any" ? "Any" : "Specific", sourceIds: Array.isArray(rule.sourceIds) ? rule.sourceIds.filter((id) => sourceById(state, id)) : [] })).filter((rule) => rule.materialName) : materialIds.reduce((rules, materialId) => { const material = materialById(state, materialId); if (!material) return rules; const existing = rules.find((rule) => normalise(rule.materialName) === normalise(material.name)); if (existing) existing.sourceIds.push(material.sourceId); else rules.push({ id: `${customer.id}-rule-${rules.length + 1}`, materialName: material.name, sourceMode: "Specific", sourceIds: [material.sourceId] }); return rules; }, []);
    const normalized = { ...customer, requiredTippingDirection: customer.requiredTippingDirection ?? (/yong\s*seng/i.test(customer.name||"")?"left":""), kind: customer.kind || "Sand", defaultZone: customer.defaultZone || "Near", materialRules: materialRules.map((rule) => ({ ...rule, sourceIds: [...new Set(rule.sourceIds)] })), marginPerLoad: number(customer.marginPerLoad), notes: customer.notes || "" };
    return { ...normalized, materialIds: customerAllowedMaterialIds(state, normalized) };
  });
  const orderSequenceByDate = new Map();
  state.orders = state.orders.map((order) => {
    const target = state.customers.find((item) => item.id === order.customerId);
    const allowed = customerAllowedMaterialIds(state, target); const savedMaterialId = order.materialId || findLegacyMaterial(order, target?.materialIds); const materialOverride = typeof order.materialOverride === "boolean" ? order.materialOverride : Boolean(savedMaterialId && savedMaterialId !== defaultCustomerMaterialId(state, target)); const materialId = savedMaterialId || defaultCustomerMaterialId(state, target);
    const nextSequence = (orderSequenceByDate.get(order.date) || 0) + 1; orderSequenceByDate.set(order.date, nextSequence);
    return makeOrderFromMaterial({ ...order, sequence: number(order.sequence) || nextSequence, materialId, materialOverride, deliveryWindow: order.deliveryWindow || "" }, state);
  });
  state.assignments = state.assignments.map((assignment) => { const target = state.customers.find((item) => item.id === assignment.customerId); const linkedOrder = state.orders.find((order) => order.id === assignment.orderId); const preserveActualHistory = !["planned", ""].includes(normalise(assignment.status)); const materialId = linkedOrder && !linkedOrder.materialOverride && !preserveActualHistory ? linkedOrder.materialId : (assignment.materialId || findLegacyMaterial(assignment, target?.materialIds)); return makeOrderFromMaterial({ ...assignment, materialId, driverId: recordedDriverId(state, assignment) }, state); });
  state.tripLogs = state.tripLogs.map((log) => {
    const assignment = state.assignments.find((item) => item.id === log.assignmentId); const actualCustomerId = state.customers.some((item) => item.id === log.actualCustomerId) ? log.actualCustomerId : (assignment?.customerId || log.plannedCustomerId || "");
    const actualCustomer = state.customers.find((item) => item.id === actualCustomerId); const allowed = actualCustomer ? customerAllowedMaterialIds(state, actualCustomer) : [];
    const actualMaterialId = log.actualMaterialId || assignment?.materialId || defaultCustomerMaterialId(state, actualCustomer);
    return { ...log, actualCustomerId, actualMaterialId, driverId: driverById(state, log.driverId)?.id || assignment?.driverId || driverIdForTruckOnDate(state, log.truckId, log.date), updatedAt: log.updatedAt || log.recordedAt || new Date().toISOString() };
  });
  state.extraTripLogs = state.extraTripLogs.filter((entry) => entry?.date && state.trucks.some((truck) => truck.id === entry.truckId) && state.customers.some((customer) => customer.id === entry.customerId)).map((entry) => {
    const target = state.customers.find((customer) => customer.id === entry.customerId); const allowed = customerAllowedMaterialIds(state, target); const materialId = entry.materialId || defaultCustomerMaterialId(state, target);
    return { id: entry.id || uid("extra-log"), date: entry.date, truckId: entry.truckId, customerId: entry.customerId, materialId, driverId: driverById(state, entry.driverId)?.id || driverIdForTruckOnDate(state, entry.truckId, entry.date), loads: number(entry.loads) || 1, remark: entry.remark || "", updatedAt: entry.updatedAt || new Date().toISOString() };
  });
  const quarryEnquirySequenceByDate = new Map();
  state.quarryEnquiries = state.quarryEnquiries.filter((item) => item?.date && sourceById(state, item.sourceId)?.type === "Quarry").map((item) => { const nextSequence = (quarryEnquirySequenceByDate.get(item.date) || 0) + 1; quarryEnquirySequenceByDate.set(item.date, nextSequence); return { id: item.id || uid("quarry-enquiry"), date: item.date, sourceId: item.sourceId, sequence: number(item.sequence) || nextSequence, updatedAt: item.updatedAt || new Date().toISOString() }; });
  const quarryRequestSequenceByDate = new Map();
  state.quarryRequests = state.quarryRequests.filter((item) => item?.date && sourceById(state, item.sourceId)?.type === "Quarry").map((item) => { const nextSequence = (quarryRequestSequenceByDate.get(item.date) || 0) + 1; quarryRequestSequenceByDate.set(item.date, nextSequence); return { id: item.id || uid("quarry-request"), date: item.date, sourceId: item.sourceId, trucksNeeded: Math.max(1, number(item.trucksNeeded || item.loads) || 1), notes: item.notes || "", sequence: number(item.sequence) || nextSequence, updatedAt: item.updatedAt || new Date().toISOString() }; });
  state.quarryOnlyEntries = state.quarryOnlyEntries.filter((item) => item?.date && state.trucks.some((truck) => truck.id === item.truckId)).map((item) => ({ id: item.id || uid("quarry-only"), date: item.date, truckId: item.truckId, updatedAt: item.updatedAt || new Date().toISOString() }));
  state.sandpitPermits = state.sandpitPermits.filter((item) => item?.truckId && item?.sourceId && state.trucks.some((truck) => truck.id === item.truckId) && sourceById(state, item.sourceId)?.type === "Sandpit").map((item) => ({ id: item.id || uid("sandpit-permit"), truckId: item.truckId, sourceId: item.sourceId, startDate: item.startDate || todayISO(), durationDays: Math.max(1, number(item.durationDays) || 7), pricePerDay: number(item.pricePerDay ?? sourceById(state, item.sourceId)?.permitCostPerDay), updatedAt: item.updatedAt || new Date().toISOString() }));
  state.messageRemarks = state.messageRemarks.filter((item) => item?.date).map((item) => ({ id: item.id || uid("message-remark"), date: item.date, sand: item.sand || "", jagung: item.jagung || "", stone: item.stone || "", updatedAt: item.updatedAt || new Date().toISOString() }));
  state.driverAbsences = state.driverAbsences.filter((item) => item?.date && state.trucks.some((truck) => truck.id === item.truckId)).map((item) => ({ id: item.id || uid("driver-absence"), date: item.date, truckId: item.truckId, remark: item.remark || "", updatedAt: item.updatedAt || new Date().toISOString() }));
  state.planLocks = state.planLocks.filter((item) => item?.date).map((item) => ({ id: item.id || uid("plan-lock"), date: item.date, lockedAt: item.lockedAt || item.updatedAt || new Date().toISOString() }));
  state.schemaVersion = 19; return state;
}

function dayCounts(assignments, truckId) { const counts = { total: 0, near: 0, far: 0, stone: 0 }; assignments.filter((item) => item.truckId === truckId).forEach((item) => { counts.total += 1; if (normalise(item.kind) !== "quarry") counts[zoneKey(item.zone)] += 1; }); return counts; }
function profileFits(truck, counts) {
 const direction=normalise(truck.frontTippingDirection||initialTippingDirection(truck));
 const older=direction==="right", newer=direction==="left";
 if(older||newer){
  if(counts.far>1||counts.near>(older?4:5))return false;
  if(counts.far&&(counts.near>(older?2:3)||counts.stone>0))return false;
  if(counts.near&&counts.stone&&(counts.stone>1||counts.near>(older?3:4)))return false;
 }
 return activeProfiles(truck).some(profile=>counts.near<=profile.near&&counts.far<=profile.far&&counts.stone<=profile.stone&&counts.total<=profileTotal(profile));
}
function actualWorkHistory(state,date) {
  const from=new Date(date+"T00:00:00Z");from.setUTCDate(from.getUTCDate()-30);const start=from.toISOString().slice(0,10);
  const within=x=>x.date>=start&&x.date<date;
  const assignments=new Map(state.assignments.map(a=>[a.id,a]));
  const rows=[];
  for(const log of state.tripLogs||[])if(within(log)&&["completed","changed"].includes(normalise(log.status))){
    const a=assignments.get(log.assignmentId),m=materialById(state,log.actualMaterialId),c=state.customers.find(x=>x.id===log.actualCustomerId);
    rows.push({...log,driverId:log.driverId||a?.driverId,zone:m?.defaultZone||c?.defaultZone||a?.zone||"Near",sourceId:m?.sourceId||a?.sourceId,loads:1});
  }
  for(const x of state.extraTripLogs||[])if(within(x)&&number(x.loads)>0){const m=materialById(state,x.materialId),c=state.customers.find(c=>c.id===x.customerId);rows.push({...x,zone:m?.defaultZone||c?.defaultZone||"Near",sourceId:m?.sourceId});}
  for(const x of state.quarryTripLogs||[])if(within(x)&&number(x.loads)>0)rows.push({...x,zone:"Stone"});
  return rows;
}
function actualCounts(rows){const counts={total:0,near:0,far:0,stone:0};for(const x of rows){const n=number(x.loads);counts.total+=n;counts[zoneKey(x.zone)]+=n;}return counts;}
function previousCounts(state,truckId,date){return actualCounts(actualWorkHistory(state,date).filter(x=>x.truckId===truckId));}
function previousDriverCounts(state,driverId,date){return actualCounts(driverId?actualWorkHistory(state,date).filter(x=>x.driverId===driverId):[]);}
function sourceTypeFor(state, item) { return sourceById(state, item.sourceId)?.type || (normalise(item.kind) === "stone" ? "Quarry" : "Sandpit"); }
function previousSourceWork(state,truckId,date,sourceType){return actualWorkHistory(state,date).filter(x=>x.truckId===truckId&&sourceById(state,x.sourceId)?.type===sourceType).reduce((sum,x)=>sum+number(x.loads),0);}
function candidateScore(state, truck, counts, job, date) {
  const historical = previousCounts(state, truck.id, date); const zone = zoneKey(job.zone); const special = zone === "far" || zone === "stone";
  const driverHistorical = previousDriverCounts(state, driverIdForTruckOnDate(state, truck.id, date), date);
  const makeUp = state.makeUps.find((item) => item.status === "Pending" && item.truckId === truck.id && item.customerId === job.customerId);
  const avoid = state.makeUps.some((item) => item.status === "Pending" && item.truckId === truck.id && item.avoidCustomerId === job.customerId);
  const quarry = sourceTypeFor(state, job) === "Quarry";
  const comfortPenalty = zone === "stone" && counts.total >= comfortableTruckTrips(truck) ? (counts.total - comfortableTruckTrips(truck) + 1) * 1200 : 0;
  return counts.total * 100 + comfortPenalty + historical.total * 6 + driverHistorical.total * 8 + counts[zone] * 35 + (special ? historical[zone] * 130 + driverHistorical[zone] * 90 + (historical.far + historical.stone) * 25 : historical.near * 12 + driverHistorical.near * 10) + (quarry ? previousSourceWork(state, truck.id, date, "Quarry") * 160 - (normalise(truck.status) === "quarry only" ? 900 : 0) : previousSourceWork(state, truck.id, date, "Sandpit") * 50) + (job.early ? -60 : 0) + (makeUp ? -10000 : 0) + (avoid ? 3000 : 0);
}

export function renumberAssignments(assignments) {
  const grouped = new Map(); assignments.forEach((assignment) => { const key = `${assignment.date}|${assignment.truckId}`; grouped.set(key, [...(grouped.get(key) || []), assignment]); });
  return [...grouped.values()].flatMap((items) => items.sort((a, b) => a.tripNumber - b.tripNumber || String(a.createdAt).localeCompare(String(b.createdAt))).map((item, index) => ({ ...item, tripNumber: index + 1 })));
}
export function demandBalance(state,date,assignments=state.assignments){
 const rows=state.orders.filter(o=>o.date===date).map(order=>({order,onBoard:0,actual:0,cancelled:0}));
 const unmatched=new Set(),logs=new Map((state.tripLogs||[]).map(l=>[l.assignmentId,l]));
 const match=(o,c,m)=>o.customerId===c&&(o.materialId===m||(!o.materialOverride&&materialById(state,o.materialId)&&materialById(state,m)&&normalise(materialById(state,o.materialId).name)===normalise(materialById(state,m).name)&&normalise(materialById(state,o.materialId).kind)===normalise(materialById(state,m).kind)&&customerAllowedMaterialIds(state,state.customers.find(x=>x.id===c)).includes(m)));
 const allocate=(field,c,m,z,id,loads)=>{
  const candidates=rows.filter(r=>match(r.order,c,m)).sort((a,b)=>Number(b.order.id===id)-Number(a.order.id===id)||Number(b.order.zone===z)-Number(a.order.zone===z)||number(a.order.sequence)-number(b.order.sequence));
  for(let i=0;i<loads;i++){const row=candidates.find(r=>r[field]<Math.max(0,number(r.order.loads)-(field==="cancelled"?0:r.cancelled)))||candidates[0];if(row)row[field]++;else unmatched.add((state.customers.find(x=>x.id===c)?.name||"Unknown customer")+" · "+materialLabel(state,m));}
 };
 const relevant=assignments.filter(a=>a.date===date&&!a.quarryRequestId&&a.customerId);
 for(const a of relevant){const l=logs.get(a.id);if(normalise(l?.status||a.status)==="skipped"&&/^Customer cancelled(?: — |$)/.test(l?.remark||""))allocate("cancelled",a.customerId,a.materialId,a.zone,a.orderId,1);}
 for(const a of relevant){const l=logs.get(a.id),status=normalise(l?.status||a.status);if(status==="skipped")continue;const c=l?.actualCustomerId||a.customerId,m=l?.actualMaterialId||a.materialId;allocate("onBoard",c,m,a.zone,a.orderId,1);if(["completed","changed"].includes(status))allocate("actual",c,m,a.zone,a.orderId,1);}
 for(const x of state.extraTripLogs||[]){if(x.date!==date||number(x.loads)<=0)continue;for(const field of ["onBoard","actual"])allocate(field,x.customerId,x.materialId,"","",number(x.loads));}
 return {rows,unmatched:[...unmatched]};
}
function jobsForDate(state,date,lockedAssignments,filter=()=>true){
 const carriedIds=new Set(state.orders.filter(o=>o.date>date&&o.carriedFromAssignmentId).map(o=>o.carriedFromAssignmentId));
 const carried=new Map();for(const a of lockedAssignments){if(a.date===date&&carriedIds.has(a.id)&&normalise((state.tripLogs||[]).find(l=>l.assignmentId===a.id)?.status||a.status)==="skipped")carried.set(a.orderId,(carried.get(a.orderId)||0)+1);}
 return demandBalance(state,date,lockedAssignments).rows.filter(r=>filter(r.order)).flatMap(({order,onBoard,cancelled})=>Array.from({length:Math.max(0,number(order.loads)-onBoard-cancelled-(carried.get(order.id)||0))},(_,index)=>({...order,loadIndex:index+1})));
}
function assignmentFromJob(job, truckId) { return { id: uid("assignment"), date: job.date, truckId, orderId: job.id, customerId: job.customerId, zone: job.zone, kind: job.kind, source: job.source, sourceId: job.sourceId, materialId: job.materialId, product: job.product, productLabel: job.productLabel, notes: job.notes, deliveryWindow: job.deliveryWindow || "", early: Boolean(job.early), status: "Planned", tripNumber: 0, createdAt: new Date().toISOString() }; }

// Manual dispatch is deliberately permissive. The dispatcher may have a
// special operational reason to place a load beyond a saved route profile;
// the board shows the resulting totals instead of silently changing a plan.
function initialTippingDirection(truck){
 const plate=String(truck.number||truck.registration||"").replace(/\s/g,"");
 if(["4460","6307"].includes(plate))return "right";
 if(["1867","3772","5274","7914","7962","9465"].includes(plate))return "left";
 return "";
}
export function unloadingCompatible(state,truck,order){
 if(!truck||!order)return false;
 const customer=state.customers.find(c=>c.id===order.customerId);
 const required=normalise(customer?.requiredTippingDirection||(/yong\s*seng/i.test(customer?.name||"")?"left":""));
 if(!required||required==="any")return true;
 const plate=String(truck.number||"").replace(/\s/g,"");
 const direction=normalise(truck.frontTippingDirection||(["4460","6307"].includes(plate)?"right":""));
 return direction===required;
}
export function addManualOrderLoad(state, { date, orderId, truckId, tripNumber }) {
  const order = state.orders.find((item) => item.id === orderId && item.date === date);
  const targetTruck = state.trucks.find((item) => item.id === truckId);
  if (!order || !targetTruck || !isDispatchable(targetTruck) || !unloadingCompatible(state,targetTruck,order)) return state;
  const assignment = { ...assignmentFromJob(order, targetTruck.id), driverId: driverIdForTruckOnDate(state, targetTruck.id, date) };
  const requestedSlot = Math.max(0, number(tripNumber)); const usedSlots = new Set(state.assignments.filter((item) => item.date === date && item.truckId === truckId).map((item) => number(item.tripNumber))); const nextSlot = requestedSlot || Array.from({ length: Math.max(1, ...usedSlots, 0) + 1 }, (_, index) => index + 1).find((slot) => !usedSlots.has(slot)) || 1;
  if (usedSlots.has(nextSlot)) return state;
  return { ...state, assignments: [...state.assignments, { ...assignment, tripNumber: nextSlot }], updatedAt: new Date().toISOString() };
}

function quarryRequestAssignment(state, request, truckId, tripNumber) {
  const source = sourceById(state, request.sourceId);
  return { id: uid("quarry-request-assignment"), date: request.date, truckId, driverId: driverIdForTruckOnDate(state, truckId, request.date), orderId: "", quarryRequestId: request.id, customerId: "", materialId: "", sourceId: request.sourceId, source: source?.name || "Quarry", product: "Quarry truck request", productLabel: "Quarry truck request", kind: "Quarry", zone: "Quarry", notes: request.notes || "", early: false, status: "Planned", tripNumber, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}

export function addManualQuarryRequestLoad(state, { date, requestId, truckId, tripNumber }) {
  const request = (state.quarryRequests || []).find((item) => item.id === requestId && item.date === date);
  const targetTruck = state.trucks.find((item) => item.id === truckId);
  if (!request || !targetTruck || !isDispatchable(targetTruck)) return state;
  const alreadyPlaced = state.assignments.filter((item) => item.date === date && item.quarryRequestId === request.id).length;
  const requestedSlot = Math.max(1, number(tripNumber)); const occupied = state.assignments.some((item) => item.date === date && item.truckId === truckId && number(item.tripNumber) === requestedSlot);
  if (alreadyPlaced >= number(request.trucksNeeded) || occupied) return state;
  return { ...state, assignments: [...state.assignments, quarryRequestAssignment(state, request, truckId, requestedSlot)], updatedAt: new Date().toISOString() };
}

export function replaceManualAssignmentQuarryRequest(state, { assignmentId, requestId }) {
  const assignment = state.assignments.find((item) => item.id === assignmentId); const request = (state.quarryRequests || []).find((item) => item.id === requestId && item.date === assignment?.date);
  if (!assignment || !request || normalise(assignment.status) !== "planned") return state;
  const alreadyPlaced = state.assignments.filter((item) => item.date === assignment.date && item.quarryRequestId === request.id && item.id !== assignmentId).length;
  if (alreadyPlaced >= number(request.trucksNeeded)) return state;
  const replacement = quarryRequestAssignment(state, request, assignment.truckId, assignment.tripNumber);
  return { ...state, assignments: state.assignments.map((item) => item.id === assignmentId ? { ...replacement, id: item.id, createdAt: item.createdAt } : item), updatedAt: new Date().toISOString() };
}

// A truck-first board changes the order inside an existing trip slot. Keep the
// slot number and assignment ID stable so the dispatcher can rearrange the plan
// without a blank/rebuilt board or losing its trip-log link by mistake.
export function replaceManualAssignmentOrder(state, { assignmentId, orderId }) {
  const assignment = state.assignments.find((item) => item.id === assignmentId);
  const order = state.orders.find((item) => item.id === orderId && item.date === assignment?.date);
  if (!assignment || !order || normalise(assignment.status) !== "planned" || !unloadingCompatible(state,state.trucks.find(t=>t.id===assignment.truckId),order)) return state;
  const replacement = { ...assignmentFromJob(order, assignment.truckId), driverId: assignment.driverId || driverIdForTruckOnDate(state, assignment.truckId, assignment.date) };
  return {
    ...state,
    assignments: state.assignments.map((item) => item.id === assignmentId ? {
      ...replacement,
      id: item.id,
      tripNumber: item.tripNumber,
      createdAt: item.createdAt,
      updatedAt: new Date().toISOString(),
    } : item),
    updatedAt: new Date().toISOString(),
  };
}

// Delivery history is based on completed/changed actual trip logs. Old
// backups may contain completed assignments without a trip-log row, so those
// are included as a compatibility fallback. A Changed trip belongs to the
// customer actually delivered to, not the originally planned customer.
export function customerDeliveryHistory(state, { customerId, beforeDate = "9999-12-31", limit = 10, deliveryDays = 2 }) {
  const loggedAssignmentIds = new Set();
  const deliveries = [];
  (state.tripLogs || []).forEach((log) => {
    if (!log?.assignmentId || !["completed", "changed"].includes(normalise(log.status)) || log.date >= beforeDate) return;
    loggedAssignmentIds.add(log.assignmentId);
    if ((log.actualCustomerId || log.plannedCustomerId) === customerId) deliveries.push({ date: log.date, truckId: log.truckId, driverId: recordedDriverId(state, log), assignmentId: log.assignmentId, recordedAt: log.updatedAt || log.recordedAt || "" });
  });
  (state.assignments || []).forEach((assignment) => {
    if (loggedAssignmentIds.has(assignment.id) || assignment.date >= beforeDate || !["completed", "changed"].includes(normalise(assignment.status)) || assignment.customerId !== customerId) return;
    deliveries.push({ date: assignment.date, truckId: assignment.truckId, driverId: recordedDriverId(state, assignment), assignmentId: assignment.id, recordedAt: assignment.updatedAt || assignment.createdAt || "" });
  });
  (state.extraTripLogs || []).forEach((entry) => {
    if (entry.date >= beforeDate || entry.customerId !== customerId) return;
    Array.from({ length: Math.max(1, number(entry.loads)) }, (_, index) => deliveries.push({ date: entry.date, truckId: entry.truckId, driverId: recordedDriverId(state, entry), assignmentId: `${entry.id}:${index + 1}`, recordedAt: entry.updatedAt || "" }));
  });
  deliveries.sort((left, right) => right.date.localeCompare(left.date) || String(right.recordedAt).localeCompare(String(left.recordedAt)) || String(right.assignmentId).localeCompare(String(left.assignmentId)));
  const dates = [...new Set(deliveries.map((item) => item.date))].slice(0, Math.max(0, Number(deliveryDays) || 0));
  const days = dates.map((date) => {
    const byTruck = new Map();
    deliveries.filter((item) => item.date === date).forEach((item) => byTruck.set(item.truckId, (byTruck.get(item.truckId) || 0) + 1));
    return { date, loads: [...byTruck.values()].reduce((sum, count) => sum + count, 0), trucks: [...byTruck.entries()].map(([truckId, loads]) => ({ truckId, loads })).sort((left, right) => truckLabel(state.trucks.find((item) => item.id === left.truckId)).localeCompare(truckLabel(state.trucks.find((item) => item.id === right.truckId)))) };
  });
  return { recent: deliveries.slice(0, Math.max(0, Number(limit) || 0)), days };
}
function patternFits(truck, pattern) { return profileFits(truck, { total: pattern.near + pattern.far + pattern.stone, ...pattern }); }
function sandJobKey(job) { return `${job.id}:${job.loadIndex}`; }
function permitEndDate(startDate, durationDays) { const end = new Date(`${startDate}T12:00:00`); end.setDate(end.getDate() + Math.max(1, number(durationDays)) - 1); return end.toISOString().slice(0, 10); }
export function activePeriodPermits(state, date) {
  return (state.sandpitPermits || []).filter((permit) => permit.startDate <= date && permitEndDate(permit.startDate, permit.durationDays) >= date && sourceById(state, permit.sourceId)?.permitScheme === "Period" && state.trucks.some((truck) => truck.id === permit.truckId));
}
function jobForPermitSource(state, job, sourceId) {
  const target = state.customers.find((customer) => customer.id === job.customerId);
  const requested = materialById(state,job.materialId);
  if(!requested || (job.materialOverride && requested.sourceId!==sourceId)) return null;
  const materialId = customerAllowedMaterialIds(state, target).find(id=>{const m=materialById(state,id);return m?.sourceId===sourceId && normalise(m.kind)==="sand" && normalise(m.name)===normalise(requested.name);});
  return materialId ? makeOrderFromMaterial({ ...job, materialId, materialOverride: true }, state) : null;
}
function pickPeriodPermitJobs(state, date, lockedAssignments, sourceJobs) {
  const permits = activePeriodPermits(state, date).filter((permit) => { const truck = state.trucks.find((item) => item.id === permit.truckId); return truck && isDispatchable(truck) && normalise(truck.status) !== "quarry only"; });
  // Leave one compatible sand job for every paid permit, then fill normal
  // four-load daily permits. This gives the requested 22 = 5×4 + 2 outcome
  // when one truck already has a period permit.
  const targetLoads = permits.length ? Math.max(0, sourceJobs.length - Math.floor(Math.max(0, sourceJobs.length - permits.length) / 4) * 4) : 0;
  const remaining = [...sourceJobs]; const selectedKeys = new Set(); const assignments = []; const created = [...lockedAssignments]; const perTruck = new Map();
  while (assignments.length < targetLoads) {
    let assigned = false;
    const orderedPermits = permits.slice().sort((left, right) => (perTruck.get(left.truckId) || 0) - (perTruck.get(right.truckId) || 0) || rotationTieRank(state.trucks,date,left.truckId)-rotationTieRank(state.trucks,date,right.truckId));
    for (const permit of orderedPermits) {
      if (assignments.length >= targetLoads) break;
      const truck = state.trucks.find((item) => item.id === permit.truckId); const counts = dayCounts(created, permit.truckId);
      const candidateIndex = remaining.findIndex((job) => { const converted = jobForPermitSource(state, job, permit.sourceId); if (!converted) return false; const zone = zoneKey(converted.zone); return profileFits(truck, { ...counts, total: counts.total + 1, [zone]: counts[zone] + 1 }); });
      if (candidateIndex < 0) continue;
      const job = jobForPermitSource(state, remaining[candidateIndex], permit.sourceId); remaining.splice(candidateIndex, 1); selectedKeys.add(sandJobKey(job)); const assignment = assignmentFromJob(job, permit.truckId); assignments.push(assignment); created.push(assignment); perTruck.set(permit.truckId, (perTruck.get(permit.truckId) || 0) + 1); assigned = true;
    }
    if (!assigned) break;
  }
  const warnings = permits.length && assignments.length < permits.length ? ["A paid period permit could not receive a compatible saved customer order. Check its source materials and customer rules."] : [];
  return { permits, targetLoads, assignments, selectedKeys, warnings };
}

function sandpitPermitPlanForJobs(state, date, jobs, periodInfo = {}) {
  const nearLoads = jobs.filter((item) => zoneKey(item.zone) === "near").length;
  const farLoads = jobs.filter((item) => zoneKey(item.zone) === "far").length;
  // Three sand loads makes a daily permit worthwhile. Four is the normal
  // workload; five remains a hard truck maximum that is used only when demand
  // requires it.
  const farGroups = farLoads;
  const nearGroups = nearLoads > farGroups * 3 ? Math.ceil((nearLoads - farGroups * 3) / 4) : 0;
  const groups = [
    ...Array.from({ length: farGroups }, () => ({ near: 3, far: 1, stone: 0, minimumNear: 2, minimumFar: 1, label: "3 Near + 1 Far" })),
    ...Array.from({ length: nearGroups }, () => ({ near: 4, far: 0, stone: 0, minimumNear: 3, minimumFar: 0, label: "4 Near" })),
  ];
  const targetNearLoads = farGroups * 3 + nearGroups * 4;
  const minimumNearLoads = farGroups * 2 + nearGroups * 3;
  const eligibleTrucks = state.trucks.filter((truck) => isDispatchable(truck) && normalise(truck.status) !== "quarry only" && groups.some((group) => patternFits(truck, group)));
  const workingTrucks = state.trucks.filter(isDispatchable);
  const markedQuarryOnly = workingTrucks.filter((truck) => normalise(truck.status) === "quarry only").length;
  const suggestedQuarryOnlyCount = Math.max(0, workingTrucks.length - groups.length - (periodInfo.permits?.length || 0));
  const sandRanking = sandpitRotationSuggestions(state,date,workingTrucks);
  const sandPriority = new Map(sandRanking.map((item,index)=>[item.truckId,index]));
  const reserved = new Set((periodInfo.permits || []).map(p=>p.truckId));
  const recommendedQuarryOnlyTruckIds = workingTrucks.filter(t=>normalise(t.status)!=="scheduled repair"&&!reserved.has(t.id)).sort((a,b)=>Number(normalise(b.status)==="quarry only")-Number(normalise(a.status)==="quarry only") || (sandPriority.get(b.id)??Number.MAX_SAFE_INTEGER)-(sandPriority.get(a.id)??Number.MAX_SAFE_INTEGER) || rotationTieRank(workingTrucks,date,a.id)-rotationTieRank(workingTrucks,date,b.id)).slice(0,suggestedQuarryOnlyCount).map(t=>t.id);
  return { nearLoads, farLoads, sandLoads: jobs.length + (periodInfo.assignments?.length || 0), dailyPermitLoads: jobs.length, targetNearLoads, minimumNearLoads, minimumExtraNearLoads: Math.max(0, minimumNearLoads - nearLoads), normalCapacityExtraNearLoads: Math.max(0, targetNearLoads - nearLoads), fullCapacityExtraNearLoads: Math.max(0, farGroups * 3 + Math.ceil(Math.max(0, nearLoads - farGroups * 3) / 5) * 5 - nearLoads), extraNearLoads: Math.max(0, targetNearLoads - nearLoads), groups, groupCount: groups.length, eligibleTruckCount: eligibleTrucks.length, workingTruckCount: workingTrucks.length, markedQuarryOnly, suggestedQuarryOnlyCount, recommendedQuarryOnlyTruckIds, periodPermitCount: periodInfo.permits?.length || 0, periodReservedLoads: periodInfo.assignments?.length || 0, periodPermitTruckIds: [...new Set((periodInfo.permits || []).map((permit) => permit.truckId))], periodWarnings: periodInfo.warnings || [] };
}
export function sandpitPermitPlan(state, date) {
  const sourceJobs = jobsForDate(state, date, [], (item) => sourceTypeFor(state, item) === "Sandpit" && ["near", "far"].includes(zoneKey(item.zone)));
  const period = pickPeriodPermitJobs(state, date, [], sourceJobs);
  return sandpitPermitPlanForJobs(state, date, sourceJobs.filter((job) => !period.selectedKeys.has(sandJobKey(job))), period);
}
function buildSandpitPermitAssignments(state, date, lockedAssignments, suppliedJobs = null, periodInfo = {}) {
  const jobs = suppliedJobs || jobsForDate(state, date, lockedAssignments, (item) => sourceTypeFor(state, item) === "Sandpit" && ["near", "far"].includes(zoneKey(item.zone))); const plan = sandpitPermitPlanForJobs(state, date, jobs, periodInfo); const hasEarly = jobs.some((item) => item.early);
  const periodTruckIds = new Set((periodInfo.permits || []).map((permit) => permit.truckId));
  const eligible = state.trucks.filter((truck) => isDispatchable(truck) && normalise(truck.status) !== "quarry only" && !periodTruckIds.has(truck.id) && (!hasEarly || !(normalise(truck.status) === "scheduled repair" && truck.earlyRepair)));
  const groups = []; const warnings = [];
  for (const pattern of plan.groups) {
    const candidates = eligible.filter((truck) => !groups.some((group) => group.truck.id === truck.id) && patternFits(truck, pattern));
    if (!candidates.length) { warnings.push(`No separate truck can cover the ideal sandpit permit group: ${pattern.label}`); continue; }
    const groupLoads = pattern.near + pattern.far; const truck = candidates.map(item=>({item,h:rotationHistory(state,item.id,date)})).sort((a,b)=>Number(comfortableTruckTrips(a.item)<groupLoads)-Number(comfortableTruckTrips(b.item)<groupLoads) || (a.h.sandDays+a.h.quarryDays?a.h.sandDays/(a.h.sandDays+a.h.quarryDays):0.5)-(b.h.sandDays+b.h.quarryDays?b.h.sandDays/(b.h.sandDays+b.h.quarryDays):0.5) || a.h.lastSandDate.localeCompare(b.h.lastSandDate) || rotationTieRank(state.trucks,date,a.item.id)-rotationTieRank(state.trucks,date,b.item.id))[0].item;
    groups.push({ truck, remaining: { near: pattern.near, far: pattern.far, stone: 0 }, assigned: { near: 0, far: 0, stone: 0 }, minimum: { near: pattern.minimumNear, far: pattern.minimumFar, stone: 0 } });
  }
  const assignments = [];
  const priority = (job) => job.early ? 0 : zoneKey(job.zone) === "far" ? 1 : 2;
  jobs.sort((a, b) => priority(a) - priority(b) || a.customerId.localeCompare(b.customerId));
  for (const job of jobs) {
    const zone = zoneKey(job.zone); const candidates = groups.filter((group) => group.remaining[zone] > 0 && !(job.early && normalise(group.truck.status) === "scheduled repair" && group.truck.earlyRepair));
    if (!candidates.length) { warnings.push("Some sand orders need to use remaining compatible capacity instead of an ideal permit group."); continue; }
    const group = candidates.sort((a, b) => {
      const aMinimumGap = Math.max(0, a.minimum[zone] - a.assigned[zone]); const bMinimumGap = Math.max(0, b.minimum[zone] - b.assigned[zone]);
      return (bMinimumGap - aMinimumGap) || (b.remaining[zone] - a.remaining[zone]) || previousSourceWork(state, a.truck.id, date, "Sandpit") - previousSourceWork(state, b.truck.id, date, "Sandpit");
    })[0];
    group.remaining[zone] -= 1; group.assigned[zone] += 1; assignments.push(assignmentFromJob(job, group.truck.id));
  }
  groups.filter((group) => group.assigned.near + group.assigned.far < 3).forEach((group) => warnings.push(`${truckLabel(group.truck)} has fewer than 3 sand loads in the current permit plan.`));
  return { assignments, permitTruckIds: new Set(groups.map((group) => group.truck.id)), warnings: [...new Set(warnings)], plan };
}

// Reserve a two-load residual for a registered older truck only when both
// deliveries can use GSL and fit its actual capacity. Otherwise keep normal rotation.
function residualSandPair(state,date,jobs,trucks,locked,options){
 const sand=jobs.filter(j=>sourceTypeFor(state,j)==="Sandpit");
 if(sand.length%3!==2||sand.some(j=>zoneKey(j.zone)!=="near"))return null;
 const registered=new Set(activePeriodPermits(state,date).filter(p=>p.sourceId==="src-gsl").map(p=>p.truckId));
 for(const t of trucks){
  if(!registered.has(t.id)||t.frontTippingDirection!=="right"||normalise(t.status)!=="available"||locked.some(a=>a.truckId===t.id)|| (state.quarryOnlyEntries||[]).some(e=>e.date===date&&e.truckId===t.id)|| (options.permitTruckIds?.size&&!options.permitTruckIds.has(t.id)))continue;
  const plan=(state.dailyFleetPlans||[]).find(p=>p.date===date&&p.truckId===t.id);
  if((plan&&number(plan.near)<2)||!profileFits(t,{near:2,far:0,stone:0,total:2}))continue;
  const pair=sand.filter(j=>!j.early&&unloadingCompatible(state,t,j)&&jobForPermitSource(state,j,"src-gsl")).slice(0,2);
  if(pair.length===2)return {truckId:t.id,jobs:pair};
 }
 return null;
}
// Unknown stone proximity is not evidence of a compatible extended route.
function mixedRouteTier(state,truck,job,created,next){
 const older=normalise(truck.frontTippingDirection||initialTippingDirection(truck))==="right";
 if(!next.stone||!next.near)return 0;
 if(next.near<(older?3:4))return 0;
 // Older fallback requires stone delivery before sand loading; never append stone after locked sand trips.
 if(older&&zoneKey(job.zone)==="stone"&&created.some(a=>a.truckId===truck.id&&normalise(a.status)!=="skipped"&&zoneKey(a.zone)==="near"))return Infinity;
 const stones=[...created.filter(a=>a.truckId===truck.id&&normalise(a.status)!=="skipped"&&zoneKey(a.zone)==="stone"),...(zoneKey(job.zone)==="stone"?[job]:[])];
 const nearby=stones.length===next.stone&&stones.every(a=>{
  const order=state.orders.find(o=>o.id===(a.orderId||a.id))||a;
  const customer=state.customers.find(c=>c.id===a.customerId);
  return (order.stoneNearSandpit??customer?.stoneNearSandpit)===true;
 });
 return nearby?(older?2:1):Infinity;
}
export function buildDispatch(state, date, lockedAssignments = [], options = {}) {
  const jobs = jobsForDate(state, date, lockedAssignments);
  const priority = (job) => job.early ? 0 : zoneKey(job.zone) === "far" ? 1 : zoneKey(job.zone) === "stone" ? 2 : 3; jobs.sort((a, b) => priority(a) - priority(b) || a.customerId.localeCompare(b.customerId));
  const trucks = state.trucks.filter(isDispatchable); const rotation=new Map(sandpitRotationSuggestions(state,date,trucks).map((h,i)=>[h.truckId,i])); const created = [...lockedAssignments]; const unresolved = [];
  // Reserve stable sand capacity before distributing quarry work.
  const sandDemand=jobs.filter(j=>sourceTypeFor(state,j)==="Sandpit").length;
  const sandEligible=trucks.filter(t=>normalise(t.status)!=="quarry only"&&!(state.quarryOnlyEntries||[]).some(e=>e.date===date&&e.truckId===t.id)&&(!options.permitTruckIds?.size||options.permitTruckIds.has(t.id)));
  const reserved=new Set(sandEligible.sort((a,b)=>(rotation.get(a.id)??trucks.length)-(rotation.get(b.id)??trucks.length)).slice(0,Math.ceil(sandDemand/3)).map(t=>t.id));
  const residual=residualSandPair(state,date,jobs,trucks,lockedAssignments,options);
  if(residual)for(const job of residual.jobs)created.push(assignmentFromJob(jobForPermitSource(state,job,"src-gsl"),residual.truckId));
  for (const job of jobs) {
    if(residual?.jobs.includes(job))continue;
    const zone = zoneKey(job.zone); const sourceType = sourceTypeFor(state, job); let candidates = trucks.filter((truck) => { if (!unloadingCompatible(state,truck,job)) return false; if (sourceType !== "Quarry" && normalise(truck.status) === "quarry only") return false; if (sourceType === "Sandpit" && options.permitTruckIds?.size && !options.permitTruckIds.has(truck.id)) return false; if (job.early && normalise(truck.status) === "scheduled repair" && truck.earlyRepair) return false; const counts = dayCounts(created, truck.id); const next = { ...counts, total: counts.total + 1, [zone]: counts[zone] + 1 }; const plan=(state.dailyFleetPlans||[]).find(p=>p.date===date&&p.truckId===truck.id); if(plan&&(['near','far','stone'].some(k=>next[k]>number(plan[k]))||next.total>number(plan.near)+number(plan.far)+number(plan.stone)))return false; if(sourceType==='Sandpit'&&(state.quarryOnlyEntries||[]).some(e=>e.date===date&&e.truckId===truck.id))return false; return profileFits(truck, next)&&Number.isFinite(mixedRouteTier(state,truck,job,created,next)); });
    const tier=t=>{const c=dayCounts(created,t.id);return mixedRouteTier(state,t,job,created,{...c,total:c.total+1,[zone]:c[zone]+1});};
    if(candidates.length){const best=Math.min(...candidates.map(tier));candidates=candidates.filter(t=>tier(t)===best);}
    if (sourceType === "Quarry") {
      const pure=candidates.filter(t=>{const c=dayCounts(created,t.id);return !c.near&&!c.far&&!reserved.has(t.id)&&c.stone<3;});
      if(pure.length)candidates=pure;
      const quarryOnly=candidates.filter(t=>normalise(t.status)==="quarry only"&&dayCounts(created,t.id).stone<3);
      if(quarryOnly.length)candidates=quarryOnly;
      if(candidates.length){const min=Math.min(...candidates.map(t=>dayCounts(created,t.id).stone));candidates=candidates.filter(t=>dayCounts(created,t.id).stone===min);}
    }
    if (sourceType === "Sandpit") {
      const pure=candidates.filter(t=>!dayCounts(created,t.id).stone); if(pure.length)candidates=pure;
      const preferred=candidates.filter(t=>reserved.has(t.id)); if(preferred.length)candidates=preferred;
      const other=candidates.filter(t=>t.id!==residual?.truckId);
      if(other.length)candidates=other;
      const grouped=new Set((state.sandpitEntries||[]).filter(e=>e.date===date).map(e=>e.truckId));
      for(const a of created)if(normalise(a.status)!=="skipped"&&sourceTypeFor(state,a)==="Sandpit")grouped.add(a.truckId);
      const comfortable=candidates.filter(t=>{const c=dayCounts(created,t.id);return c.near+c.far<3&&c.total<comfortableTruckTrips(t);});
      if(comfortable.length)candidates=comfortable;
      const existingGroup=candidates.filter(t=>grouped.has(t.id));
      if(existingGroup.length)candidates=existingGroup;
    }
    if (zone === "far") { const unusedForFar = candidates.filter((truck) => dayCounts(created, truck.id).far === 0); if (unusedForFar.length) candidates = unusedForFar; }
    if (!candidates.length) { unresolved.push({ ...job, reason: `No available truck capability for ${job.zone}` }); continue; }
    const winner = candidates.map((truck) => ({ truck, score: candidateScore(state, truck, dayCounts(created, truck.id), job, date) + (sourceType==='Sandpit' ? (rotation.get(truck.id)??trucks.length)*40 : 0) })).sort((a, b) => a.score - b.score || rotationTieRank(state.trucks,date,a.truck.id)-rotationTieRank(state.trucks,date,b.truck.id))[0].truck;
    created.push(assignmentFromJob(job, winner.id));
  }
  const numbered = renumberAssignments(created.sort((a, b) => a.truckId.localeCompare(b.truckId) || Number(b.early) - Number(a.early) || a.tripNumber - b.tripNumber));
  const makeUps = state.makeUps.map((item) => item.status !== "Pending" ? item : (numbered.some((assignment) => assignment.truckId === item.truckId && assignment.customerId === item.customerId) ? { ...item, status: "Scheduled", scheduledFor: date } : item));
  return { assignments: numbered, unresolved, makeUps };
}
// Non-destructive candidate: fill missing deliveries before recommending pit entries.
export function previewDispatch(state,date){
 const existing=state.assignments.filter(a=>a.date===date);
 const working={...state,trucks:state.trucks.map(t=>({...t,status:effectiveDailyTruckStatus(state,t,date).status}))};
 const result=buildDispatch(working,date,existing);
 const ids=new Set(existing.map(a=>a.id));
 const occupied=new Map();
 for(const a of existing){if(!occupied.has(a.truckId))occupied.set(a.truckId,new Set());occupied.get(a.truckId).add(number(a.tripNumber));}
 const additions=result.assignments.filter(a=>!ids.has(a.id)).map(a=>{
   if(!occupied.has(a.truckId))occupied.set(a.truckId,new Set());
   const slots=occupied.get(a.truckId);let tripNumber=1;while(slots.has(tripNumber))tripNumber++;
   slots.add(tripNumber);
   return {...a,tripNumber,driverId:driverIdForTruckOnDate(state,a.truckId,date)};
 });
 const assignments=[...existing,...additions];
 const sources=recommendSandpitSources(state,date,assignments);
 return {additions,assignments,unresolved:result.unresolved,sources};
}
export function applyDispatch(state,date){
 const result=previewDispatch(state,date);
 return {...state,assignments:[...state.assignments,...result.additions],lastAllocation:{date,unresolved:result.unresolved,sourcePreview:result.sources,createdAt:new Date().toISOString()},updatedAt:new Date().toISOString()};
}
export function assignmentSummary(state, assignment) { return { customerName: normalise(assignment.kind) === "quarry" ? `Quarry ${sourceById(state, assignment.sourceId)?.name || "request"}` : (state.customers.find((item) => item.id === assignment.customerId)?.name || "Unknown customer"), truckNo: truckLabel(state.trucks.find((item) => item.id === assignment.truckId)) }; }
export function recordActualTrip(state, assignmentId, { actualCustomerId, actualMaterialId, status, remark }) {
  const assignment = state.assignments.find((item) => item.id === assignmentId); if (!assignment) return state; const actual = actualCustomerId || assignment.customerId; const actualCustomer = state.customers.find((item) => item.id === actual); const allowed = actualCustomer ? customerAllowedMaterialIds(state, actualCustomer) : []; const materialId = actualMaterialId || (actual === assignment.customerId ? assignment.materialId : defaultCustomerMaterialId(state, actualCustomer)); if (!actualCustomer || !materialById(state,materialId)) return state; const changed = actual !== assignment.customerId || materialId !== assignment.materialId || status !== "Completed"; const existing = state.tripLogs.find((item) => item.assignmentId === assignmentId);
  const driverId = existing?.driverId || assignment.driverId || driverIdForTruckOnDate(state, assignment.truckId, assignment.date);
  const log = { id: existing?.id || uid("log"), assignmentId, date: assignment.date, truckId: assignment.truckId, driverId, plannedCustomerId: assignment.customerId, actualCustomerId: actual, actualMaterialId: materialId, status, remark: remark || "", recordedAt: existing?.recordedAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
  const makeUps = state.makeUps.filter((item) => item.assignmentId !== assignmentId); if (changed && !/^Customer cancelled(?: — |$)/.test(remark || "")) makeUps.push({ id: uid("recovery"), assignmentId, truckId: assignment.truckId, customerId: assignment.customerId, avoidCustomerId: actual !== assignment.customerId ? actual : "", status: "Pending", reason: status === "Completed" ? "Delivered a different customer" : status, createdAt: new Date().toISOString() });
  return { ...state, assignments: state.assignments.map((item) => item.id === assignmentId ? { ...item, status, updatedAt: new Date().toISOString() } : item), tripLogs: [...state.tripLogs.filter((item) => item.assignmentId !== assignmentId), log], makeUps, updatedAt: new Date().toISOString() };
}

// Creates one clear replacement order for a skipped company delivery. The UI
// chooses the next dispatch date and then navigates to it; keeping the data
// change here makes restore, testing and a future SQLite API use the same rule.
export function carrySkippedDelivery(state, { assignmentId, targetDate }) {
  const assignment = state.assignments.find((item) => item.id === assignmentId); const log = state.tripLogs.find((item) => item.assignmentId === assignmentId);
  const skipped = normalise(log?.status || assignment?.status) === "skipped";
  if (!assignment || !targetDate || targetDate <= assignment.date || !skipped || assignment.quarryRequestId || /^Customer cancelled(?: — |$)/.test(log?.remark || "")) return { state, carried: null, reason: "Only a skipped customer delivery can be carried forward" };
  const existing = state.orders.find((item) => item.carriedFromAssignmentId === assignmentId);
  if (existing) return { state, carried: existing, alreadyCarried: true };
  const customer = state.customers.find((item) => item.id === assignment.customerId); if (!customer) return { state, carried: null, reason: "Customer is no longer available" };
  const original = state.orders.find((item) => item.id === assignment.orderId); const allowed = customerAllowedMaterialIds(state, customer); const override = Boolean(original?.materialOverride); const materialId = original?.materialId || assignment.materialId;
  if (!materialId || !allowed.includes(materialId)) return { state, carried: null, reason: "Review original material rule before carrying this delivery" };
  const sequence = Math.max(0, ...state.orders.filter((item) => item.date === targetDate).map((item) => number(item.sequence))) + 1;
  const carried = makeOrderFromMaterial({ id: uid("order"), date: targetDate, customerId: assignment.customerId, loads: 1, zone: assignment.zone || customer.defaultZone, kind: assignment.kind || customer.kind, materialId, materialOverride: override, early: Boolean(assignment.early), deliveryWindow: original?.deliveryWindow || assignment.deliveryWindow || "", notes: original?.notes || assignment.notes || "", sequence, carriedFromAssignmentId: assignment.id, carriedFromDate: assignment.date }, state);
  return { state: { ...state, orders: [...state.orders, carried], makeUps: (state.makeUps || []).map((item) => item.assignmentId === assignment.id ? { ...item, status: "Carried", carriedOrderId: carried.id, carriedToDate: targetDate } : item), updatedAt: new Date().toISOString() }, carried };
}
function absenceLogRemark(remark) { return remark ? `Driver absent: ${remark}` : "Driver absent"; }
export function markDriverAbsent(state, { date, truckId, remark = "" }) {
  // Some older phone backups have an empty assignment status. Treat that as
  // still planned, but never rewrite a completed, changed or already-skipped trip.
  const now = new Date().toISOString(); const skipped = state.assignments.filter((item) => item.date === date && item.truckId === truckId && !["completed", "changed", "skipped"].includes(normalise(item.status)));
  const absence = { id: (state.driverAbsences || []).find((item) => item.date === date && item.truckId === truckId)?.id || uid("driver-absence"), date, truckId, remark, updatedAt: now };
  const existingLogs = new Map((state.tripLogs || []).map((item) => [item.assignmentId, item]));
  const logs = (state.tripLogs || []).filter((item) => !skipped.some((assignment) => assignment.id === item.assignmentId));
  skipped.forEach((assignment) => logs.push({ id: existingLogs.get(assignment.id)?.id || uid("log"), assignmentId: assignment.id, date, truckId, plannedCustomerId: assignment.customerId || "", actualCustomerId: assignment.customerId || "", actualMaterialId: assignment.materialId || "", status: "Skipped", remark: absenceLogRemark(remark), autoDriverAbsent: true, recordedAt: existingLogs.get(assignment.id)?.recordedAt || now, updatedAt: now }));
  return { ...state, driverAbsences: [...(state.driverAbsences || []).filter((item) => !(item.date === date && item.truckId === truckId)), absence], assignments: state.assignments.map((item) => skipped.some((assignment) => assignment.id === item.id) ? { ...item, status: "Skipped", updatedAt: now } : item), tripLogs: logs, updatedAt: now };
}
export function updateDriverAbsenceRemark(state, { date, truckId, remark }) {
  const now = new Date().toISOString(); const marked = new Set((state.tripLogs || []).filter((item) => item.date === date && item.truckId === truckId && item.autoDriverAbsent).map((item) => item.assignmentId));
  return { ...state, driverAbsences: (state.driverAbsences || []).map((item) => item.date === date && item.truckId === truckId ? { ...item, remark, updatedAt: now } : item), tripLogs: (state.tripLogs || []).map((item) => marked.has(item.assignmentId) ? { ...item, remark: absenceLogRemark(remark), updatedAt: now } : item), updatedAt: now };
}
export function clearDriverAbsent(state, { date, truckId }) {
  const autoIds = new Set((state.tripLogs || []).filter((item) => item.date === date && item.truckId === truckId && item.autoDriverAbsent).map((item) => item.assignmentId));
  return { ...state, driverAbsences: (state.driverAbsences || []).filter((item) => !(item.date === date && item.truckId === truckId)), assignments: state.assignments.map((item) => autoIds.has(item.id) ? { ...item, status: "Planned", updatedAt: new Date().toISOString() } : item), tripLogs: (state.tripLogs || []).filter((item) => !autoIds.has(item.assignmentId)), updatedAt: new Date().toISOString() };
}
function firstQuarryMaterial(state, sourceId = "") {
  const source = sourceById(state, sourceId) || state.sources.find((item) => item.type === "Quarry");
  if (!source) return { sourceId: "", materialId: "" };
  return { sourceId: source.id, materialId: state.materials.find((item) => item.sourceId === source.id)?.id || "", customerName: "" };
}
export function addQuarryTripLog(state, { date, truckId }) {
  const defaults = firstQuarryMaterial(state);
  if (!defaults.sourceId) return state;
  const log = { id: uid("quarry-log"), date, truckId, driverId: driverIdForTruckOnDate(state, truckId, date), ...defaults, loads: 0, remark: "", updatedAt: new Date().toISOString() };
  return { ...state, quarryTripLogs: [...(state.quarryTripLogs || []), log], updatedAt: new Date().toISOString() };
}
export function updateQuarryTripLog(state, id, field, value) {
  const existing = (state.quarryTripLogs || []).find((item) => item.id === id); if (!existing) return state;
  let next = { ...existing, [field]: field === "loads" ? number(value) : value, updatedAt: new Date().toISOString() };
  if (field === "sourceId") next = { ...next, ...firstQuarryMaterial(state, value) };
  if (field === "materialId") { const material = materialById(state, value); if (material?.sourceId) next.sourceId = material.sourceId; }
  return { ...state, quarryTripLogs: state.quarryTripLogs.map((item) => item.id === id ? next : item), updatedAt: new Date().toISOString() };
}
export function removeQuarryTripLog(state, id) { return { ...state, quarryTripLogs: (state.quarryTripLogs || []).filter((item) => item.id !== id), updatedAt: new Date().toISOString() }; }
function firstExtraTripMaterial(state, customerId = "") {
  const target = state.customers.find((item) => item.id === customerId) || state.customers.find((item) => customerAllowedMaterialIds(state, item).length);
  if (!target) return { customerId: "", materialId: "" };
  return { customerId: target.id, materialId: defaultCustomerMaterialId(state, target) };
}
export function addExtraTripLog(state, { date, truckId }) {
  const defaults = firstExtraTripMaterial(state);
  if (!defaults.customerId || !defaults.materialId) return state;
  const log = { id: uid("extra-log"), date, truckId, driverId: driverIdForTruckOnDate(state, truckId, date), ...defaults, loads: 1, remark: "", updatedAt: new Date().toISOString() };
  return { ...state, extraTripLogs: [...(state.extraTripLogs || []), log], updatedAt: new Date().toISOString() };
}
export function updateExtraTripLog(state, id, field, value) {
  const existing = (state.extraTripLogs || []).find((item) => item.id === id); if (!existing) return state;
  let next = { ...existing, [field]: field === "loads" ? Math.max(1, number(value)) : value, updatedAt: new Date().toISOString() };
  if (field === "customerId") next = { ...next, ...firstExtraTripMaterial(state, value) };
  if (field === "materialId") { const target = state.customers.find((item) => item.id === next.customerId); if (!customerAllowedMaterialIds(state, target).includes(value)) next.materialId = defaultCustomerMaterialId(state, target); }
  return { ...state, extraTripLogs: state.extraTripLogs.map((item) => item.id === id ? next : item), updatedAt: new Date().toISOString() };
}
export function removeExtraTripLog(state, id) { return { ...state, extraTripLogs: (state.extraTripLogs || []).filter((item) => item.id !== id), updatedAt: new Date().toISOString() }; }
// Kept for older integrations: it updates the first quarry entry for the truck.
export function recordQuarryTripLog(state, { date, truckId, loads, remark }) {
  const existing = (state.quarryTripLogs || []).find((item) => item.date === date && item.truckId === truckId);
  if (!existing) { const next = addQuarryTripLog(state, { date, truckId }); const created = next.quarryTripLogs.at(-1); return created ? updateQuarryTripLog(updateQuarryTripLog(next, created.id, "loads", loads), created.id, "remark", remark) : next; }
  return updateQuarryTripLog(updateQuarryTripLog(state, existing.id, "loads", loads), existing.id, "remark", remark);
}
export function quarryEnquiriesForDate(state, date) {
  return (state.quarryEnquiries || []).filter((item) => item.date === date && sourceById(state, item.sourceId)?.type === "Quarry").slice().sort((left, right) => number(left.sequence) - number(right.sequence) || String(left.id).localeCompare(String(right.id))).map((item) => sourceById(state, item.sourceId)).filter(Boolean);
}
export function financialSummary(state, date) {
  const orders = state.orders.filter((item) => item.date === date && number(item.loads) > 0);
  const customerMargin = orders.reduce((sum, item) => sum + number(item.loads) * number(state.customers.find((customer) => customer.id === item.customerId)?.marginPerLoad), 0);
  const permitPlan = sandpitPermitPlan(state, date);
  const periodPermits = activePeriodPermits(state, date);
  const dailyPermitKeys = new Map();
  state.assignments.filter((item) => item.date === date && sourceTypeFor(state, item) === "Sandpit").forEach((item) => {
    const source = sourceById(state, item.sourceId); if (source?.permitScheme !== "Daily") return;
    dailyPermitKeys.set(`${item.truckId}:${item.sourceId}`, source);
  });
  const dailyPermitCount = dailyPermitKeys.size || permitPlan.groupCount;
  const fallbackDailySource = orders.map((item) => sourceById(state, item.sourceId)).find((source) => source?.permitScheme === "Daily");
  const dailyPermitCost = dailyPermitKeys.size ? [...dailyPermitKeys.values()].reduce((sum, source) => sum + number(source.permitCostPerDay || state.settings?.sandpitPermitCost), 0) : dailyPermitCount * number(fallbackDailySource?.permitCostPerDay || state.settings?.sandpitPermitCost);
  const periodPermitCost = periodPermits.reduce((sum, permit) => sum + number(permit.pricePerDay), 0);
  const permitCount = dailyPermitCount + periodPermits.length; const permitCost = dailyPermitCost + periodPermitCost;
  const configuredOrderLoads = orders.filter((item) => number(state.customers.find((customer) => customer.id === item.customerId)?.marginPerLoad) > 0).reduce((sum, item) => sum + number(item.loads), 0);
  return { customerMargin, permitCount, dailyPermitCount, dailyPermitCost, periodPermitCount: periodPermits.length, periodPermitCost, permitCost, netAfterPermit: customerMargin - permitCost, configuredOrderLoads, totalOrderLoads: orders.reduce((sum, item) => sum + number(item.loads), 0) };
}
export function tallyForDate(state, date) {
  const lines = new Map(); const actualByAssignment = new Map((state.tripLogs || []).map((log) => [log.assignmentId, log])); state.orders.filter((item) => item.date === date).forEach((item) => { const line = lines.get(item.customerId) || { customerId: item.customerId, required: 0, planned: 0 }; line.required += number(item.loads); lines.set(item.customerId, line); }); state.assignments.filter((item) => item.date === date && item.status !== "Skipped" && item.customerId && !item.quarryRequestId).forEach((item) => { const log = actualByAssignment.get(item.id); const customerId = log?.actualCustomerId || item.customerId; const line = lines.get(customerId) || { customerId, required: 0, planned: 0 }; line.planned += 1; lines.set(customerId, line); }); (state.extraTripLogs || []).filter((item) => item.date === date && item.customerId).forEach((item) => { const line = lines.get(item.customerId) || { customerId: item.customerId, required: 0, planned: 0 }; line.planned += Math.max(1, number(item.loads)); lines.set(item.customerId, line); });
  return [...lines.values()].map((line) => ({ ...line, customerName: state.customers.find((item) => item.id === line.customerId)?.name || "Unknown customer", balance: line.planned - line.required })).sort((a, b) => a.customerName.localeCompare(b.customerName));
}
function truckCounts(items, label) { const counts = new Map(); items.forEach((item) => { const key = label(item); counts.set(key, (counts.get(key) || 0) + 1); }); return [...counts.entries()].map(([name, count]) => count > 1 ? `${name} x${count}` : name).join("/") || "-"; }
function whatsappSafe(value) { return String(value || "").replaceAll("*", "").trim(); }
function whatsappNote(value) { const note = whatsappSafe(value); return note ? `‼ ${note}` : ""; }
function customerMaterialSources(state, customerId, materialName) {
  const rule = (state.customers.find((item) => item.id === customerId)?.materialRules || []).find((item) => normalise(item.materialName) === normalise(materialName));
  const ids = state.materials.filter((item) => normalise(item.name) === normalise(materialName) && (rule?.sourceMode === "Any" || (rule?.sourceIds || []).includes(item.sourceId))).map((item) => item.sourceId);
  return [...new Set(ids)].map((id) => sourceShort(sourceById(state, id)?.name)).filter(Boolean).join("/");
}
export function makeWhatsAppMessage(state, date) {
  const truckOrder = new Map(state.trucks.map((truck, index) => ({ truck, index })).sort((left, right) => number(left.truck.sequence || left.index + 1) - number(right.truck.sequence || right.index + 1) || left.index - right.index).map(({ truck }, index) => [truck.id, index]));
  const byTruckSequence = (left, right) => (truckOrder.get(left.truckId) ?? Number.MAX_SAFE_INTEGER) - (truckOrder.get(right.truckId) ?? Number.MAX_SAFE_INTEGER) || number(left.tripNumber) - number(right.tripNumber);
  const assignments = state.assignments.filter((item) => item.date === date).sort(byTruckSequence); const truckNo = (item) => assignmentSummary(state, item).truckNo; const customerName = (item) => assignmentSummary(state, item).customerName;
  const sand = assignments.filter((item) => normalise(item.kind) === "sand"); const stone = assignments.filter((item) => normalise(item.kind) === "stone");
  const normalSand = sand.filter((item) => !normalise(materialById(state, item.materialId)?.name || item.product).includes("jagung")); const jagung = sand.filter((item) => normalise(materialById(state, item.materialId)?.name || item.product).includes("jagung"));
  const manualSandpitEntries = (state.sandpitEntries || []).filter((entry) => entry.date === date && sourceById(state, entry.sourceId)?.type === "Sandpit");
  const temporaryQuarryOnly = new Set((state.quarryOnlyEntries || []).filter((entry) => entry.date === date).map((entry) => entry.truckId));
  const quarryOnlyIds = new Set([...state.trucks.filter((truck) => normalise(truck.status) === "quarry only").map((truck) => truck.id), ...temporaryQuarryOnly]);
  const manualSelectionExists = manualSandpitEntries.length > 0;
  const sandpitSourceIds = new Set((manualSelectionExists ? manualSandpitEntries : [...normalSand, ...jagung].filter((item) => !quarryOnlyIds.has(item.truckId))).map((item) => item.sourceId).filter((id) => sourceById(state, id)?.type === "Sandpit"));
  const sandSources = [...sandpitSourceIds].map((sourceId) => { const source = sourceById(state, sourceId); const planned = manualSelectionExists ? [] : assignments.filter((item) => normalise(item.kind) === "sand" && item.sourceId === sourceId && !quarryOnlyIds.has(item.truckId)); const entered = manualSandpitEntries.filter((entry) => entry.sourceId === sourceId).map((entry) => ({ truckId: entry.truckId })); const unique = new Map(); [...planned, ...entered].forEach((item) => unique.set(item.truckId, item)); return `Masuk Lombong ${source?.name || "Sandpit"}: ${truckCounts([...unique.values()], truckNo)}`; });
  const remarkFingerprint = (value) => normalise(whatsappSafe(value)).replace(/[^a-z0-9]/g, "").replaceAll("pasir", "");
  const customerRemark = (item) => { const permanent = whatsappSafe(state.customers.find((customer) => customer.id === item.customerId)?.notes); const daily = whatsappSafe(item.notes); if (!permanent) return daily; if (!daily || remarkFingerprint(permanent) === remarkFingerprint(daily) || remarkFingerprint(permanent).includes(remarkFingerprint(daily)) || remarkFingerprint(daily).includes(remarkFingerprint(permanent))) return permanent; return `${permanent} · ${daily}`; };
  const groupedLines = (items, type) => { const groups = new Map(); items.forEach((item) => { const material = materialById(state, item.materialId); const window = whatsappSafe(item.deliveryWindow); const order = state.orders.find(o=>o.id===item.orderId); const sourceKey = type !== "sand" || order?.materialOverride ? (material?.sourceId || item.sourceId || "") : customerMaterialSources(state,item.customerId,material?.name || item.product) || (material?.sourceId || item.sourceId || ""); const key = JSON.stringify([item.customerId,material?.name || item.product || item.productLabel,sourceKey,window,customerRemark(item)]); groups.set(key, [...(groups.get(key) || []), item]); }); const blocks = new Map(); [...groups.values()].sort((left, right) => number(state.orders.find((order) => order.id === left[0].orderId)?.sequence) - number(state.orders.find((order) => order.id === right[0].orderId)?.sequence)).forEach((group) => { const sample = group[0]; const material = materialById(state, sample.materialId); const note = customerRemark(sample); const window = whatsappSafe(sample.deliveryWindow); const timing = window ? `\n⏰ ${window}` : ""; if (type === "sand") { const name = material?.name || sample.product || sample.productLabel; const actualSource = sourceShort(sourceById(state, material?.sourceId || sample.sourceId)?.name); const sourceText = state.orders.find(o=>o.id===sample.orderId)?.materialOverride ? actualSource : customerMaterialSources(state, sample.customerId, name) || actualSource; const detail = `${name} ${sourceText} - ${group.length} (${truckCounts(group, truckNo)})${timing}${whatsappNote(note) ? `\n${whatsappNote(note)}` : ""}`; const block=blocks.get(sample.customerId)||{name:customerName(sample),lines:[]};block.lines.push(detail);blocks.set(sample.customerId,block);return; } const source = sourceById(state, material?.sourceId || sample.sourceId)?.name || sample.source || "Quarry"; const detail = `${source}: ${material?.name || sample.product || sample.productLabel} - ${group.length} (${truckCounts(group, truckNo)})${timing}${whatsappNote(note) ? `\n${whatsappNote(note)}` : ""}`; const block=blocks.get(sample.customerId)||{name:customerName(sample),lines:[]};block.lines.push(detail);blocks.set(sample.customerId,block); }); return [...blocks.values()].map(b=>`*${whatsappSafe(b.name)}:*\n\n${b.lines.join("\n\n")}`); };
  const notices = (state.notices || []).filter(Boolean).map(whatsappNote).filter(Boolean).join("\n");
  const sectionRemarks = (state.messageRemarks || []).find((item) => item.date === date) || {};
  const quarryOnly = state.trucks.filter((truck) => quarryOnlyIds.has(truck.id)).sort((left, right) => (truckOrder.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (truckOrder.get(right.id) ?? Number.MAX_SAFE_INTEGER)).map(truckLabel).join("/");
  const quarryRequests = (state.quarryRequests || []).filter((item) => item.date === date).slice().sort((left, right) => number(left.sequence) - number(right.sequence) || String(left.id).localeCompare(String(right.id))).map((item) => { const source = sourceById(state, item.sourceId); const placed = assignments.filter((assignment) => assignment.quarryRequestId === item.id); return `Order quarry ${source?.name || "Quarry"}:\nNeed ${number(item.trucksNeeded)} truck${number(item.trucksNeeded) === 1 ? "" : "s"}${placed.length ? ` (${truckCounts(placed, truckNo)})` : ""}${whatsappNote(item.notes) ? `\n${whatsappNote(item.notes)}` : ""}`; });
  const quarryEnquiries = quarryEnquiriesForDate(state, date).map((source) => `Order quarry ${source.name}${source.weighbridgeContact ? `\n‼ contact ${whatsappSafe(source.weighbridgeContact)}` : ""}${source.quarryNote ? `\n${whatsappNote(source.quarryNote)}` : ""}`);
  const message = ["Esok order pasir", sandSources.join("\n"), groupedLines(normalSand, "sand").join("\n\n") || "-", whatsappNote(sectionRemarks.sand), "---------------------------------------------------", jagung.length ? "Esok order pasir jagung" : "", jagung.length ? groupedLines(jagung, "sand").join("\n\n") : "", jagung.length ? whatsappNote(sectionRemarks.jagung) : "", jagung.length ? "---------------------------------------------------" : "", "Esok order batu", quarryOnly ? `Esok masuk quarry sahaja: ${quarryOnly}` : "", groupedLines(stone, "stone").join("\n\n") || "-", quarryRequests.join("\n\n"), quarryEnquiries.join("\n\n"), whatsappNote(sectionRemarks.stone), notices ? `Peringatan semua driver:\n${notices}` : ""].filter(Boolean).join("\n\n");
  return message.replace(/\n{3,}/g, "\n\n").trim();
}
export function loadScore(state, truckId, date) { const historical = previousCounts(state, truckId, date); const planned = dayCounts(state.assignments.filter((item) => item.date === date), truckId); return { historical: historical.total, planned: planned.total, far: historical.far, stone: historical.stone, quarry: previousSourceWork(state, truckId, date, "Quarry"), total: historical.total + planned.total }; }


/** Daily rotation evidence: plans and actual work are deliberately separate.
 * Missing history is unknown, not a quarry day or a day off. */
export function rotationHistory(state, truckId, date) {
  const from=new Date(date+"T00:00:00Z");from.setUTCDate(from.getUTCDate()-30);const start=from.toISOString().slice(0,10), days=new Map();
  const day=d=>{if(!d||d<start||d>=date)return null;if(!days.has(d))days.set(d,{sandPlan:false,quarryPlan:false,ml:false,gsl:false,worked:false});return days.get(d);};
  for(const entry of state.sandpitEntries||[])if(entry.truckId===truckId){const d=day(entry.date);if(d){d.sandPlan=true;d.ml ||= entry.sourceId==="src-ml";d.gsl ||= entry.sourceId==="src-gsl";}}
  for(const entry of [...(state.quarryOnlyEntries||[]),...(state.dailyTruckStatuses||[]).filter(e=>normalise(e.status)==="quarry only")])if(entry.truckId===truckId){const d=day(entry.date);if(d)d.quarryPlan=true;}
  for(const entry of state.tripLogs||[])if(entry.truckId===truckId&&["completed","changed"].includes(normalise(entry.status))){const d=day(entry.date);if(d)d.worked=true;}
  for(const entry of [...(state.extraTripLogs||[]),...(state.quarryTripLogs||[])])if(entry.truckId===truckId&&number(entry.loads)>0){const d=day(entry.date);if(d)d.worked=true;}
  const rows=[...days.entries()].map(([date,d])=>({date,...d}));
  const sandDays=rows.filter(d=>d.sandPlan).length, quarryDays=rows.filter(d=>d.quarryPlan&&!d.sandPlan).length;
  return {sandDays,quarryDays,sandOpportunities:sandDays,quarryOpportunities:quarryDays,mlDays:rows.filter(d=>d.ml).length,gslDays:rows.filter(d=>d.gsl).length,unconfirmedDays:rows.filter(d=>(d.sandPlan||d.quarryPlan)&&!d.worked).length,lastSandDate:rows.filter(d=>d.sandPlan).map(d=>d.date).sort().pop()||"",rows};
}
function rotationTieRank(trucks,date,id) { const ids=trucks.map(t=>t.id).sort(); const n=ids.length||1; const offset=Math.floor(Date.parse(date+"T00:00:00Z")/86400000)%n; return (ids.indexOf(id)-offset+n)%n; }
export function sandpitRotationSuggestions(state,date,trucks=state.trucks) {
  const tie=id=>rotationTieRank(trucks,date,id);
  return trucks.filter(t=>["available","active"].includes(normalise(effectiveDailyTruckStatus(state,t,date).status)) && !(state.quarryOnlyEntries||[]).some(e=>e.date===date&&e.truckId===t.id) && activeProfiles(t).some(p=>p.near>0||p.far>0)).map(t=>{
    const h=rotationHistory(state,t.id,date), total=h.sandDays+h.quarryDays;
    return {truckId:t.id,...h,ratio:total?h.sandDays/total:null};
  }).sort((a,b)=>(a.ratio??0.5)-(b.ratio??0.5)||a.lastSandDate.localeCompare(b.lastSandDate)||tie(a.truckId)-tie(b.truckId));
}

// Preview only: source recommendations never rewrite saved orders or assignments.
export function recommendSandpitSources(state,date,assignments=state.assignments){
 const groups=new Map(), warnings=[];
 const registered=new Set(activePeriodPermits(state,date).filter(p=>p.sourceId==='src-gsl').map(p=>p.truckId));
 const manual=new Map();for(const e of state.sandpitEntries||[]){if(e.date!==date)continue;if(!manual.has(e.truckId))manual.set(e.truckId,new Set());manual.get(e.truckId).add(e.sourceId);}
 const existingIds=new Set((state.assignments||[]).map(a=>a.id));
 for(const a of assignments.filter(a=>a.date===date&&normalise(a.status)!=="skipped")){
  const m=materialById(state,a.materialId);if(!m||!["src-ml","src-gsl"].includes(m.sourceId))continue;
  const order=state.orders.find(o=>o.id===a.orderId), customer=state.customers.find(c=>c.id===a.customerId);
  const locked=existingIds.has(a.id)||!order||order.materialOverride||a.status!=="Planned"||(state.tripLogs||[]).some(l=>l.assignmentId===a.id);
  const allowed=locked?[m]:customerAllowedMaterialIds(state,customer).map(id=>materialById(state,id)).filter(x=>x&&normalise(x.name)===normalise(m.name)&&normalise(x.kind)===normalise(m.kind)&&["src-ml","src-gsl"].includes(x.sourceId));
  const saved=manual.get(a.truckId);const compatible=saved?allowed.filter(x=>saved.has(x.sourceId)):allowed;
  if(saved&&!compatible.length)warnings.push({truckId:a.truckId,assignmentId:a.id,reason:"Saved sandpit entry conflicts with delivery source; review before publishing"});
  const choices=compatible.length?compatible:allowed.length?allowed:[m];if(!allowed.length)warnings.push({truckId:a.truckId,assignmentId:a.id,reason:"Review customer material rule"});
  if(!groups.has(a.truckId))groups.set(a.truckId,[]);
  groups.get(a.truckId).push({a,choices});
 }
 const trucks=[];
 for(const [truckId,jobs] of groups){
  const n=jobs.length, preferGsl=registered.has(truckId)&&n<=2, chosen=jobs.map(({a,choices})=>choices.find(m=>m.sourceId===(preferGsl?"src-gsl":"src-ml"))||choices[0]);
  if(!preferGsl&&!chosen.some(m=>m.sourceId==="src-gsl")){
   const i=jobs.findIndex(j=>j.choices.some(m=>m.sourceId==="src-gsl"));if(i>=0)chosen[i]=jobs[i].choices.find(m=>m.sourceId==="src-gsl");
  }
  const gsl=chosen.filter(m=>m.sourceId==="src-gsl").length,ml=chosen.length-gsl;
  if(gsl&&!ml&&!registered.has(truckId))warnings.push({truckId,reason:"GSL-only coverage unverified: review permit before publishing"});
  if(!gsl)warnings.push({truckId,reason:"GSL not compatible with today's orders"});
  trucks.push({truckId,gsl,ml,mlPermit:ml>0||manual.get(truckId)?.has("src-ml")?1:0,entries:[...(ml?["src-ml"]:[]),...(gsl?["src-gsl"]:[])],recommendations:jobs.map((j,i)=>({assignmentId:j.a.id,materialId:chosen[i].id,sourceId:chosen[i].sourceId}))});
 }
 return {trucks,mlDailyPermits:trucks.reduce((n,t)=>n+t.mlPermit,0),warnings};
}

 // Read-only historical evidence: missing logs are not failed trips.
export function dispatchRealityReport(state,from,to){
 const logs=new Map((state.tripLogs||[]).map(l=>[l.assignmentId,l]));
 const rows=new Map();
 const reasons=["Customer cancelled","Truck breakdown","Driver absent","Customer not ready","Material changed","Source changed","Other"];
 for(const a of state.assignments||[]){
  if(a.date<from||a.date>to||a.quarryRequestId)continue;
  const l=logs.get(a.id), key=a.truckId;
  if(!rows.has(key))rows.set(key,{truckId:key,planned:0,completed:0,matched:0,changed:0,skipped:0,unconfirmed:0,extra:0,reasons:{},days:{}});
  const r=rows.get(key), d=r.days[a.date]||={planned:0,completed:0,extra:0,near:0,far:0,stone:0};
  r.planned++;d.planned++;
  const status=normalise(l?.status);
  if(!l||!["completed","changed","skipped"].includes(status)){r.unconfirmed++;continue;}
  const delivered=status!=="skipped";
  if(delivered){r.completed++;d.completed++;const zone=zoneKey(state.customers.find(c=>c.id===l.actualCustomerId)?.defaultZone||a.zone);if(["near","far","stone"].includes(zone))d[zone]++;}
  const changed=status==="changed"||(l.actualCustomerId&&l.actualCustomerId!==a.customerId)||(l.actualMaterialId&&l.actualMaterialId!==a.materialId);
  if(!delivered)r.skipped++;else if(changed)r.changed++;else r.matched++;
  if(!delivered||changed){const reason=reasons.find(x=>l.remark===x||l.remark?.startsWith(x+" — "))||"Unknown";r.reasons[reason]=(r.reasons[reason]||0)+1;}
 }
 for(const l of state.extraTripLogs||[]){
  if(l.date<from||l.date>to||number(l.loads)<=0)continue;
  if(!rows.has(l.truckId))rows.set(l.truckId,{truckId:l.truckId,planned:0,completed:0,matched:0,changed:0,skipped:0,unconfirmed:0,extra:0,reasons:{},days:{}});
  const r=rows.get(l.truckId),d=r.days[l.date]||={planned:0,completed:0,extra:0,near:0,far:0,stone:0};r.extra+=number(l.loads);d.extra+=number(l.loads);
 }
 return [...rows.values()].map(r=>({...r,confirmed:r.planned-r.unconfirmed,completionRate:r.planned-r.unconfirmed?r.completed/(r.planned-r.unconfirmed):null}));
}

export function dispatchDeviationProfiles(state,from,to){
 const logs=new Map((state.tripLogs||[]).map(l=>[l.assignmentId,l]));
 const groups={vehicle:new Map(),driver:new Map(),customer:new Map(),route:new Map()};
 const reasons=["Customer cancelled","Truck breakdown","Driver absent","Customer not ready","Material changed","Source changed","Other"];
 for(const a of state.assignments||[]){
  if(a.date<from||a.date>to||a.quarryRequestId)continue;
  const l=logs.get(a.id),status=normalise(l?.status);
  const confirmed=["completed","changed","skipped"].includes(status);
  const changed=status==="changed"||Boolean(l?.actualCustomerId&&l.actualCustomerId!==a.customerId)||Boolean(l?.actualMaterialId&&l.actualMaterialId!==a.materialId);
  const reason=reasons.find(x=>l?.remark===x||l?.remark?.startsWith(x+" — "))||"Unknown";
  const driver=l?.driverId||a.driverId;
  for(const [type,id] of [["vehicle",a.truckId],["driver",driver],["customer",a.customerId],["route",zoneKey(a.zone)]]){
   if(!id)continue;
   const map=groups[type];if(!map.has(id))map.set(id,{id,planned:0,matched:0,changed:0,skipped:0,unconfirmed:0,external:0,reasons:{},vehicles:new Set(),drivers:new Set(),days:new Set()});
   const row=map.get(id);row.planned++;row.days.add(a.date);if(a.truckId)row.vehicles.add(a.truckId);if(driver)row.drivers.add(driver);
   if(!confirmed){row.unconfirmed++;continue;}
   if(status==="skipped")row.skipped++;else if(changed)row.changed++;else row.matched++;
   if(status==="skipped"||changed){row.reasons[reason]=(row.reasons[reason]||0)+1;if(["Customer cancelled","Customer not ready"].includes(reason))row.external++;}
  }
 }
 return Object.fromEntries(Object.entries(groups).map(([type,map])=>[type,[...map.values()].map(r=>({...r,vehicles:[...r.vehicles],drivers:[...r.drivers],days:r.days.size,confirmed:r.planned-r.unconfirmed}))]));
}

export function dailyCapacityEvidence(state,from,to){
 const logs=new Map((state.tripLogs||[]).map(l=>[l.assignmentId,l]));
 const days=new Map(), groups=new Map();
 for(const a of state.assignments||[]){
  if(a.date<from||a.date>to||a.quarryRequestId)continue;
  const key=JSON.stringify([a.truckId,a.date]);
  if(!days.has(key))days.set(key,{truckId:a.truckId,date:a.date,near:0,far:0,stone:0,planned:0,matched:0,delivered:0,unknown:0,external:0,otherDeviation:0,extra:0});
  const d=days.get(key),z=zoneKey(a.zone),l=logs.get(a.id),status=normalise(l?.status);
  d.planned++;if(["near","far","stone"].includes(z))d[z]++;
  if(!["completed","changed","skipped"].includes(status)){d.unknown++;continue;}
  if(status!=="skipped")d.delivered++;
  const matched=status==="completed"&&(!l.actualCustomerId||l.actualCustomerId===a.customerId)&&(!l.actualMaterialId||l.actualMaterialId===a.materialId);
  if(matched)d.matched++;
  else if(/^(Customer cancelled|Customer not ready)( — |$)/.test(l.remark||""))d.external++;
  else d.otherDeviation++;
 }
 for(const l of state.extraTripLogs||[]){const d=days.get(JSON.stringify([l.truckId,l.date]));if(d&&number(l.loads)>0)d.extra+=number(l.loads);}
 for(const d of days.values()){
  const key=JSON.stringify([d.truckId,d.near,d.far,d.stone,d.planned]);
  if(!groups.has(key))groups.set(key,{truckId:d.truckId,near:d.near,far:d.far,stone:d.stone,planned:d.planned,days:0,fullyMatched:0,fullyDelivered:0,incompleteRecords:0,externalDays:0,otherDeviationDays:0,extraLoads:0,eligibleDays:0,eligibleSuccess:0});
  const g=groups.get(key);g.days++;g.extraLoads+=d.extra;
  if(d.unknown)g.incompleteRecords++;
  if(d.external)g.externalDays++;
  if(d.otherDeviation)g.otherDeviationDays++;
  if(!d.unknown&&d.matched===d.planned)g.fullyMatched++;
  if(!d.unknown&&d.delivered===d.planned)g.fullyDelivered++;
  // A deviation without verified capacity causation is not negative capacity evidence.
  if(!d.unknown&&!d.external&&!d.otherDeviation){g.eligibleDays++;if(d.matched===d.planned)g.eligibleSuccess++;}
 }
 return [...groups.values()].map(g=>({...g,observedMatchRate:null}));
}

 // Conservative evidence classification; unknown deviations are not proof of incapacity.
export function capacityEvidenceSignal(row){
 const confirmed=Number(row?.eligibleSuccess)||0;
 // Positive-only evidence cannot estimate a success probability.
 // Demand scarcity and unverified deviations never reduce capacity.
 return {level:confirmed>=10?"repeated confirmation":confirmed>0?"observed completion":"insufficient evidence",penalty:0};
}
