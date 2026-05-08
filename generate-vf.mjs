/**
 * Generates polarcrest-hvac-bot.vf — PolarCrest HVAC Solutions AI Receptionist
 *
 * Flow:
 *   Welcome → Main Menu
 *     🚨 Emergency → triage → gas/CO safety OR emergency line info
 *     📅 Book appointment → residential/commercial → collect info → webhook → confirm
 *     💬 Ask a question → AI FAQ (with HVAC knowledge base) → loop or book
 *     📋 Free estimate → lead capture → webhook → confirm
 *
 * Usage: node generate-vf.mjs
 * Then import polarcrest-hvac-bot.vf into creator.voiceflow.com
 */

import { randomBytes } from 'crypto';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const oid = () => randomBytes(12).toString('hex');

const I = Object.fromEntries([
  'diagRoot', 'verId', 'projId',
  'start', 'pStartNext',
  // welcome
  'blkWelcome', 'txtWelcome', 'pTxtWelcome',
  // main menu
  'blkMenu', 'btnMenu', 'pMenuEm', 'pMenuBk', 'pMenuFaq', 'pMenuLd', 'pMenuElse',
  // emergency triage
  'blkEmTriage', 'txtEmTriage', 'pTxtEmTriage', 'btnEmType',
  'pEmGas', 'pEmCo', 'pEmHeat', 'pEmOth', 'pEmTypeElse',
  // safety blocks
  'blkGasLeak', 'txtGasLeak', 'pTxtGasLeak',
  'blkCoAlarm', 'txtCoAlarm', 'pTxtCoAlarm',
  'blkNoHeat', 'txtNoHeat', 'pTxtNoHeat',
  'blkUrgent', 'txtUrgent', 'pTxtUrgent',
  // booking: service type
  'blkBookType', 'btnBookType', 'pBkRes', 'pBkCom', 'pBkTypeElse',
  // commercial
  'blkCommercial', 'txtCommercial', 'pTxtCommercial',
  // booking: collect info
  'blkSysCap',  'txtSysCap',  'pTxtSysCap',  'capSys',      'pCapSys',      'pCapSysEl',
  'blkIssCap',  'txtIssCap',  'pTxtIssCap',  'capIss',      'pCapIss',      'pCapIssEl',
  'blkCityCap', 'txtCityCap', 'pTxtCityCap', 'capCity',     'pCapCity',     'pCapCityEl',
  'blkZoneNote','txtZoneNote','pTxtZoneNote',
  'blkCustName','txtCustName','pTxtCustName','capCustName',  'pCapCustName', 'pCapCustNameEl',
  'blkCustPhone','txtCustPhone','pTxtCustPhone','capCustPhone','pCapCustPhone','pCapCustPhoneEl',
  'blkCustEmail','txtCustEmail','pTxtCustEmail','capCustEmail','pCapCustEmail','pCapCustEmailEl',
  'blkAddr',    'txtAddr',    'pTxtAddr',    'capAddr',     'pCapAddr',     'pCapAddrEl',
  'blkDatetime','txtDatetime','pTxtDatetime','capDatetime',  'pCapDatetime', 'pCapDatetimeEl',
  // booking API + confirm
  'blkBookApi', 'txtBookWait', 'pTxtBookWait', 'apiBook', 'pApiBookN', 'pApiBookF',
  'blkBookConfirm', 'txtBookConfirm', 'pTxtBookConfirm',
  // FAQ
  'blkFaqStart', 'txtFaqStart', 'pTxtFaqStart', 'capFaqQ', 'pCapFaqQ', 'pCapFaqQEl',
  'blkFaqGen', 'genFaq', 'pGenFaq',
  'blkFaqMore', 'btnFaqMore', 'pFaqBk', 'pFaqAsk', 'pFaqEnd', 'pFaqMoreElse',
  // lead capture
  'blkLeadName',  'txtLeadName',  'pTxtLeadName',  'capLeadName',  'pCapLeadName',  'pCapLeadNameEl',
  'blkLeadPhone', 'txtLeadPhone', 'pTxtLeadPhone', 'capLeadPhone', 'pCapLeadPhone', 'pCapLeadPhoneEl',
  'blkLeadEmail', 'txtLeadEmail', 'pTxtLeadEmail', 'capLeadEmail', 'pCapLeadEmail', 'pCapLeadEmailEl',
  'blkLeadCity',  'txtLeadCity',  'pTxtLeadCity',  'capLeadCity',  'pCapLeadCity',  'pCapLeadCityEl',
  'blkLeadSvc',   'txtLeadSvc',   'pTxtLeadSvc',   'capLeadSvc',   'pCapLeadSvc',   'pCapLeadSvcEl',
  'blkLeadApi', 'apiLead', 'pApiLeadN', 'pApiLeadF',
  'blkLeadConfirm', 'txtLeadConfirm', 'pTxtLeadConfirm',
  // end
  'blkEnd', 'txtEnd', 'pTxtEnd',
].map(k => [k, oid()]));

// ── Helpers ───────────────────────────────────────────────────────────────────

const port    = (id, type, target) => ({ id, type, target });
const ports   = (builtIn, dynamic = []) => ({ byKey: {}, builtIn, dynamic });
const dynPort = (id, target) => ({ type: '', target, id });

function text(nodeID, msg, nextPortId, nextTarget) {
  return {
    type: 'text', nodeID,
    data: {
      name: 'Text',
      texts: [{ id: oid(), content: [{ children: [{ text: msg }] }] }],
      canvasVisibility: 'preview',
      portsV2: ports({ next: port(nextPortId, 'next', nextTarget) }),
    },
  };
}

function capture(nodeID, variable, nextPortId, nextTarget, elsePortId) {
  return {
    type: 'captureV2', nodeID,
    data: {
      name: 'Capture',
      intentScope: 'GLOBAL',
      capture: { type: 'query', variable },
      noReply: null, noMatch: null,
      portsV2: ports({
        next: port(nextPortId, 'next', nextTarget),
        else: port(elsePortId, 'else', null),
      }),
    },
  };
}

function block(nodeID, name, steps, coords, color = '') {
  return { type: 'block', nodeID, coords, data: { name, color, steps } };
}

// btnList: [{id, name, target}] — id is shared between button and dynPort
function buttons(nodeID, btnList, elsePortId, elseTarget = null) {
  return {
    type: 'buttons', nodeID,
    data: {
      name: 'Buttons', noMatch: null, noReply: null, intentScope: 'GLOBAL',
      buttons: btnList.map(b => ({ id: b.id, name: b.name, actions: [] })),
      portsV2: ports(
        { else: port(elsePortId, 'else', elseTarget) },
        btnList.map(b => dynPort(b.id, b.target))
      ),
    },
  };
}

function generative(nodeID, prompt, system, nextPortId, nextTarget) {
  return {
    type: 'generative', nodeID,
    data: {
      name: 'Response AI', prompt, system,
      maxTokens: 300, model: 'gpt-3.5-turbo', temperature: 0.7,
      portsV2: ports({ next: port(nextPortId, 'next', nextTarget) }),
    },
  };
}

function api(nodeID, name, url, bodyObj, nextPortId, nextTarget, failPortId, failTarget = null) {
  return {
    type: 'api', nodeID,
    data: {
      name, url, body: [], params: [], method: 'POST',
      headers: [{ key: 'Content-Type', val: 'application/json' }],
      content: JSON.stringify(bodyObj, null, 2),
      mappings: [],
      bodyType: 'rawInput',
      selectedAction: 'Make a POST Request',
      selectedIntegration: 'Custom API',
      portsV2: ports({
        next: port(nextPortId, 'next', nextTarget),
        fail: port(failPortId, 'fail', failTarget),
      }),
    },
  };
}

// ── Build nodes ───────────────────────────────────────────────────────────────

const N   = {};
const add = n => { N[n.nodeID] = n; };
const v   = name => `{${name}}`;

// START
add({
  type: 'start', nodeID: I.start, coords: [0, 0],
  data: {
    name: 'Start', color: '#43494E',
    portsV2: ports({ next: port(I.pStartNext, 'next', I.blkWelcome) }),
    steps: [],
  },
});

// ── WELCOME ───────────────────────────────────────────────────────────────────
add(text(I.txtWelcome,
  "Hi there! Welcome to PolarCrest HVAC Solutions — Comfort You Can Count On. I'm your AI receptionist. How can I help you today?",
  I.pTxtWelcome, I.blkMenu));
add(block(I.blkWelcome, 'Welcome', [I.txtWelcome], [320, 0], '#e65c00'));

// ── MAIN MENU ─────────────────────────────────────────────────────────────────
add(buttons(I.btnMenu, [
  { id: I.pMenuEm,  name: 'I have an emergency',          target: I.blkEmTriage },
  { id: I.pMenuBk,  name: 'Book a service appointment',   target: I.blkBookType },
  { id: I.pMenuFaq, name: 'Ask about services / pricing', target: I.blkFaqStart },
  { id: I.pMenuLd,  name: 'Get a free estimate',          target: I.blkLeadName },
], I.pMenuElse, I.blkFaqStart));
add(block(I.blkMenu, 'Main Menu', [I.btnMenu], [640, 0]));

// ── EMERGENCY TRIAGE ──────────────────────────────────────────────────────────
add(text(I.txtEmTriage,
  "I understand. Please tell me what's happening so I can help right away:",
  I.pTxtEmTriage, I.btnEmType));
add(buttons(I.btnEmType, [
  { id: I.pEmGas,  name: 'Gas smell / suspected leak',  target: I.blkGasLeak },
  { id: I.pEmCo,   name: 'Carbon monoxide alarm',       target: I.blkCoAlarm },
  { id: I.pEmHeat, name: 'No heat / no cooling',        target: I.blkNoHeat  },
  { id: I.pEmOth,  name: 'Other urgent issue',          target: I.blkUrgent  },
], I.pEmTypeElse, I.blkUrgent));
add(block(I.blkEmTriage, 'Emergency Triage', [I.txtEmTriage, I.btnEmType], [960, -700]));

// ── GAS LEAK ──────────────────────────────────────────────────────────────────
add(text(I.txtGasLeak,
  "EVACUATE YOUR HOME IMMEDIATELY.\n\n1. Leave now — do not operate any switches.\n2. Call Enbridge Gas: 1-866-763-5427\n3. Once outside and safe, call our 24/7 emergency line: (905) 712-4499\n\nDo NOT re-enter until Enbridge Gas clears the property.",
  I.pTxtGasLeak, null));
add(block(I.blkGasLeak, 'Gas Leak — EVACUATE', [I.txtGasLeak], [1280, -1100], '#c62828'));

// ── CO ALARM ─────────────────────────────────────────────────────────────────
add(text(I.txtCoAlarm,
  "GET OUT OF THE BUILDING NOW.\n\n1. Evacuate everyone immediately.\n2. Call 911 right away.\n3. Once safe, call our emergency line: (905) 712-4499\n\nCarbon monoxide is odourless and can be fatal. Do NOT re-enter until emergency services clear it.",
  I.pTxtCoAlarm, null));
add(block(I.blkCoAlarm, 'CO Alarm — EVACUATE', [I.txtCoAlarm], [1280, -700], '#c62828'));

// ── NO HEAT / NO COOLING ──────────────────────────────────────────────────────
add(text(I.txtNoHeat,
  "This is a heating or cooling emergency. Call our 24/7 emergency dispatch line now:\n\n(905) 712-4499\n\nWe dispatch within 2-4 hours. Emergency fee: $185 residential.\n\nOr I can book you a priority appointment right now:",
  I.pTxtNoHeat, I.blkBookType));
add(block(I.blkNoHeat, 'No Heat / No Cooling', [I.txtNoHeat], [1280, -300], '#e65100'));

// ── OTHER URGENT ─────────────────────────────────────────────────────────────
add(text(I.txtUrgent,
  "For immediate assistance call our emergency line (24/7): (905) 712-4499\n\nI can also book you a priority appointment — let's collect your details:",
  I.pTxtUrgent, I.blkBookType));
add(block(I.blkUrgent, 'Other Urgent', [I.txtUrgent], [1280, 100], '#e65100'));

// ── BOOKING: RESIDENTIAL OR COMMERCIAL ───────────────────────────────────────
add(buttons(I.btnBookType, [
  { id: I.pBkRes, name: 'Residential', target: I.blkSysCap    },
  { id: I.pBkCom, name: 'Commercial',  target: I.blkCommercial },
], I.pBkTypeElse, I.blkSysCap));
add(block(I.blkBookType, 'Residential or Commercial?', [I.btnBookType], [1600, 0]));

// ── COMMERCIAL ────────────────────────────────────────────────────────────────
add(text(I.txtCommercial,
  "For commercial accounts, I'll collect your contact details and our commercial team will reach out within one business day with a custom quote and available time slots.",
  I.pTxtCommercial, I.blkLeadName));
add(block(I.blkCommercial, 'Commercial', [I.txtCommercial], [1920, -300], '#1565c0'));

// ── BOOKING: COLLECT INFO ─────────────────────────────────────────────────────
add(text(I.txtSysCap, "Which system needs service? (e.g. Furnace, Air Conditioner, Heat Pump, Ductwork, Thermostat)", I.pTxtSysCap, I.capSys));
add(capture(I.capSys, 'system_type', I.pCapSys, I.blkIssCap, I.pCapSysEl));
add(block(I.blkSysCap, 'Which System?', [I.txtSysCap, I.capSys], [1920, 0]));

add(text(I.txtIssCap, "Briefly describe what's happening. (e.g. \"Not turning on\", \"Loud banging noise\", \"Time for annual tune-up\")", I.pTxtIssCap, I.capIss));
add(capture(I.capIss, 'issue_desc', I.pCapIss, I.blkCityCap, I.pCapIssEl));
add(block(I.blkIssCap, 'Describe Issue', [I.txtIssCap, I.capIss], [2240, 0]));

add(text(I.txtCityCap, "What city are you located in?", I.pTxtCityCap, I.capCity));
add(capture(I.capCity, 'customer_city', I.pCapCity, I.blkZoneNote, I.pCapCityEl));
add(block(I.blkCityCap, 'City?', [I.txtCityCap, I.capCity], [2560, 0]));

add(text(I.txtZoneNote,
  "Thanks! We serve Mississauga, Brampton, and Oakville at no extra charge. A $35 travel surcharge applies for Etobicoke, Vaughan, Milton, and Burlington.",
  I.pTxtZoneNote, I.blkCustName));
add(block(I.blkZoneNote, 'Zone Notice', [I.txtZoneNote], [2880, 0]));

add(text(I.txtCustName, "What's your full name?", I.pTxtCustName, I.capCustName));
add(capture(I.capCustName, 'customer_name', I.pCapCustName, I.blkCustPhone, I.pCapCustNameEl));
add(block(I.blkCustName, 'Your Name', [I.txtCustName, I.capCustName], [3200, 0]));

add(text(I.txtCustPhone, "What's the best phone number for our technician? (They call 20-30 min before arrival)", I.pTxtCustPhone, I.capCustPhone));
add(capture(I.capCustPhone, 'customer_phone', I.pCapCustPhone, I.blkCustEmail, I.pCapCustPhoneEl));
add(block(I.blkCustPhone, 'Your Phone', [I.txtCustPhone, I.capCustPhone], [3520, 0]));

add(text(I.txtCustEmail, "What's your email address? (For appointment confirmation)", I.pTxtCustEmail, I.capCustEmail));
add(capture(I.capCustEmail, 'customer_email', I.pCapCustEmail, I.blkAddr, I.pCapCustEmailEl));
add(block(I.blkCustEmail, 'Your Email', [I.txtCustEmail, I.capCustEmail], [3840, 0]));

add(text(I.txtAddr, "What's the full service address? (Include unit number if applicable)", I.pTxtAddr, I.capAddr));
add(capture(I.capAddr, 'service_address', I.pCapAddr, I.blkDatetime, I.pCapAddrEl));
add(block(I.blkAddr, 'Service Address', [I.txtAddr, I.capAddr], [4160, 0]));

add(text(I.txtDatetime,
  "When would you prefer the appointment? (e.g. \"Tomorrow afternoon\", \"Friday 9am-12pm\"). Note: earliest availability is next business day for non-emergency calls.",
  I.pTxtDatetime, I.capDatetime));
add(capture(I.capDatetime, 'preferred_time', I.pCapDatetime, I.blkBookApi, I.pCapDatetimeEl));
add(block(I.blkDatetime, 'Preferred Time', [I.txtDatetime, I.capDatetime], [4480, 0]));

// ── BOOKING API ───────────────────────────────────────────────────────────────
add(text(I.txtBookWait, "Perfect! Booking your appointment now — just a moment...", I.pTxtBookWait, I.apiBook));
add(api(I.apiBook, 'Book HVAC Appointment',
  'https://YOUR_N8N_URL/webhook/book-hvac-appointment',
  {
    name: v('customer_name'), email: v('customer_email'), phone: v('customer_phone'),
    city: v('customer_city'), service_address: v('service_address'),
    system_type: v('system_type'), issue: v('issue_desc'),
    preferred_time: v('preferred_time'), source: 'chatbot',
  },
  I.pApiBookN, I.blkBookConfirm, I.pApiBookF, I.blkBookConfirm));
add(block(I.blkBookApi, 'Book Appointment API', [I.txtBookWait, I.apiBook], [4800, 0], '#2e7d32'));

add(text(I.txtBookConfirm,
  "You're all booked! A confirmation email is on its way. Our technician will call you 20-30 minutes before arrival.\n\nFor questions, call us at (905) 712-4480. Is there anything else I can help you with?",
  I.pTxtBookConfirm, I.blkEnd));
add(block(I.blkBookConfirm, 'Booking Confirmed', [I.txtBookConfirm], [5120, 0]));

// ── FAQ ───────────────────────────────────────────────────────────────────────
add(text(I.txtFaqStart, "Happy to help! What would you like to know about our HVAC services or pricing?", I.pTxtFaqStart, I.capFaqQ));
add(capture(I.capFaqQ, 'faq_question', I.pCapFaqQ, I.blkFaqGen, I.pCapFaqQEl));
add(block(I.blkFaqStart, 'FAQ Start', [I.txtFaqStart, I.capFaqQ], [960, 700]));

const HVAC_SYSTEM_PROMPT = `You are the AI receptionist for PolarCrest HVAC Solutions, a certified HVAC contractor in Mississauga, Ontario. Answer customer questions helpfully and accurately.

KEY FACTS:
- Phone: (905) 712-4480 | Emergency 24/7: (905) 712-4499
- Hours: Mon-Fri 7am-7pm, Sat 8am-4pm, Sun/Holidays emergency only
- Service areas (no surcharge): Mississauga, Brampton, Oakville
- Secondary zone (+$35 travel): Etobicoke, Vaughan, Milton, Burlington
- Certifications: TSSA-registered, Gas-licensed G1/G2, HRAI member

SERVICES & PRICES (CAD incl. HST):
- Furnace tune-up: $129 | Diagnostic: $99 (waived if repair proceeds) | Replacement from $2,800 (standard 80% AFUE) / $3,600 (96%+ AFUE high-efficiency)
- A/C tune-up: $129 | Diagnostic: $99 | Replacement from $3,200 (standard) / $4,400 (18+ SEER)
- Heat pump: standard from $4,800 | cold-climate (-30C) from $6,200 | tune-up $149
- Duct cleaning: up to 2,000 sqft $329 | large home $429 | sealing from $599
- HRV/ERV service: $149 | Dryer vent cleaning: $99
- Smart thermostat (Ecobee/Nest): from $249 | Whole-home humidifier: from $549
- Mini-split single zone: from $2,400
- Emergency dispatch: $185 residential / $225 commercial (after hours)

REBATES AVAILABLE:
- Enbridge HER+ rebate: up to $5,000 for 96%+ AFUE furnace
- Heat pump rebate: up to $2,500 via Save on Energy
- Canada Greener Homes Grant: up to $5,000
- Ontario Greener Homes Loan: up to $40,000 interest-free

POLICIES:
- Diagnostic $99 waived if repair proceeds same visit
- Free estimates for equipment replacements (furnace, A/C, heat pump)
- Cancellation: $49 fee if less than 4 hours notice
- Labour warranty: 90 days | Parts: manufacturer warranty (1-5 years)
- Financing available OAC

BRANDS: Lennox, Carrier, Trane, York, Napoleon (furnaces); Mitsubishi, Daikin, Lennox, Bosch (heat pumps); Ecobee, Nest, Honeywell (thermostats)

RULES:
- Do NOT diagnose faults definitively — say "it sounds like it could be X, but our technician will confirm on-site"
- Do NOT quote exact repair costs before diagnostic
- Gas leak: direct to evacuate + call Enbridge 1-866-763-5427
- CO alarm: direct to evacuate + call 911
- Always end responses with: "Is there anything else I can help you with?"`;

add(generative(I.genFaq,
  "Customer question: {{[faq_question].faq_question}}. Answer helpfully using your knowledge of PolarCrest HVAC.",
  HVAC_SYSTEM_PROMPT,
  I.pGenFaq, I.blkFaqMore));
add(block(I.blkFaqGen, 'AI Answer', [I.genFaq], [1280, 700]));

add(buttons(I.btnFaqMore, [
  { id: I.pFaqBk,  name: 'Book an appointment',   target: I.blkBookType },
  { id: I.pFaqAsk, name: 'Ask another question',  target: I.blkFaqStart },
  { id: I.pFaqEnd, name: "That's all, thanks",    target: I.blkEnd      },
], I.pFaqMoreElse, I.blkBookType));
add(block(I.blkFaqMore, 'After FAQ', [I.btnFaqMore], [1600, 700]));

// ── LEAD CAPTURE (free estimate) ──────────────────────────────────────────────
add(text(I.txtLeadName, "I'd be happy to arrange a free estimate! What's your full name?", I.pTxtLeadName, I.capLeadName));
add(capture(I.capLeadName, 'lead_name', I.pCapLeadName, I.blkLeadPhone, I.pCapLeadNameEl));
add(block(I.blkLeadName, 'Lead: Name', [I.txtLeadName, I.capLeadName], [960, 1400]));

add(text(I.txtLeadPhone, "What's your phone number?", I.pTxtLeadPhone, I.capLeadPhone));
add(capture(I.capLeadPhone, 'lead_phone', I.pCapLeadPhone, I.blkLeadEmail, I.pCapLeadPhoneEl));
add(block(I.blkLeadPhone, 'Lead: Phone', [I.txtLeadPhone, I.capLeadPhone], [1280, 1400]));

add(text(I.txtLeadEmail, "What's your email address?", I.pTxtLeadEmail, I.capLeadEmail));
add(capture(I.capLeadEmail, 'lead_email', I.pCapLeadEmail, I.blkLeadCity, I.pCapLeadEmailEl));
add(block(I.blkLeadEmail, 'Lead: Email', [I.txtLeadEmail, I.capLeadEmail], [1600, 1400]));

add(text(I.txtLeadCity, "What city are you in?", I.pTxtLeadCity, I.capLeadCity));
add(capture(I.capLeadCity, 'lead_city', I.pCapLeadCity, I.blkLeadSvc, I.pCapLeadCityEl));
add(block(I.blkLeadCity, 'Lead: City', [I.txtLeadCity, I.capLeadCity], [1920, 1400]));

add(text(I.txtLeadSvc, "What service are you interested in? (e.g. Furnace replacement, A/C installation, Heat pump, Annual tune-up)", I.pTxtLeadSvc, I.capLeadSvc));
add(capture(I.capLeadSvc, 'lead_service', I.pCapLeadSvc, I.blkLeadApi, I.pCapLeadSvcEl));
add(block(I.blkLeadSvc, 'Lead: Service', [I.txtLeadSvc, I.capLeadSvc], [2240, 1400]));

add(api(I.apiLead, 'Save Lead',
  'https://YOUR_N8N_URL/webhook/save-hvac-lead',
  { name: v('lead_name'), phone: v('lead_phone'), email: v('lead_email'), city: v('lead_city'), service: v('lead_service'), source: 'chatbot-estimate' },
  I.pApiLeadN, I.blkLeadConfirm, I.pApiLeadF, I.blkLeadConfirm));
add(block(I.blkLeadApi, 'Save Lead API', [I.apiLead], [2560, 1400], '#2e7d32'));

add(text(I.txtLeadConfirm,
  "Thank you! Our team will contact you within one business day with a free estimate. We can also help you access up to $10,000 in available rebates at no charge.\n\nIs there anything else I can help you with?",
  I.pTxtLeadConfirm, I.blkEnd));
add(block(I.blkLeadConfirm, 'Lead Confirmed', [I.txtLeadConfirm], [2880, 1400]));

// ── END ───────────────────────────────────────────────────────────────────────
add(text(I.txtEnd,
  "Thanks for contacting PolarCrest HVAC Solutions! For urgent needs call (905) 712-4480 or our 24/7 emergency line (905) 712-4499. Have a great day!",
  I.pTxtEnd, null));
add(block(I.blkEnd, 'End', [I.txtEnd], [5440, 0]));

// ── ASSEMBLE .VF ──────────────────────────────────────────────────────────────
const now = new Date().toISOString();
const nowUnix = Math.floor(Date.now() / 1000);

const vf = {
  _version: '1.2',
  project: {
    _id: I.projId,
    teamID: oid(),
    name: 'PolarCrest HVAC AI Receptionist',
    platform: 'webchat',
    type: 'chat',
    devVersion: I.verId,
    liveVersion: null,
    creatorID: 0,
    members: [],
    _version: 1.2,
    updatedAt: now,
    createdAt: now,
  },
  version: {
    _id: I.verId,
    name: 'Initial Version',
    _version: 4.05,
    creatorID: 0,
    projectID: I.projId,
    rootDiagramID: I.diagRoot,
    variables: [
      'system_type', 'issue_desc', 'customer_city', 'customer_name',
      'customer_phone', 'customer_email', 'service_address', 'preferred_time',
      'faq_question', 'lead_name', 'lead_phone', 'lead_email', 'lead_city', 'lead_service',
      'sessions', 'user_id', 'timestamp', 'platform', 'locale',
    ],
    topics: [{ sourceID: I.diagRoot, type: 'DIAGRAM' }],
    components: [],
    domains: [{
      id: oid(),
      name: 'Home',
      live: true,
      topicIDs: [I.diagRoot],
      rootDiagramID: I.diagRoot,
      updatedBy: 0,
      updatedAt: now,
    }],
    canvasTemplates: [],
    prototype: {
      type: 'chat',
      data: { name: 'PolarCrest HVAC AI Receptionist', locales: ['en-US'] },
      model: { intents: [], slots: [] },
      context: {
        stack: [{ diagramID: I.diagRoot, storage: {}, variables: {} }],
        variables: {},
      },
      settings: {},
      platform: 'webchat',
    },
    platformData: {
      slots: [],
      intents: [
        { key: 'VF.YES', name: 'VF.YES', slots: [], inputs: [], noteID: null },
        { key: 'VF.NO',  name: 'VF.NO',  slots: [], inputs: [], noteID: null },
        { key: 'None',   name: 'None',   slots: [], inputs: [], noteID: null },
      ],
      settings: { restart: true, repeat: 100, locales: ['en-US'] },
      publishing: {
        avatar: 'https://cdn.voiceflow.com/assets/logo.png',
        color: '#e65c00',
        description: 'AI Receptionist — book appointments, get answers, emergency triage.',
        feedback: false,
        image: 'https://cdn.voiceflow.com/assets/logo.png',
        persistence: 'localStorage',
        position: 'right',
        spacing: { side: 24, bottom: 24 },
        title: 'PolarCrest HVAC',
        watermark: true,
      },
      platform: 'webchat',
    },
  },
  diagrams: {
    [I.diagRoot]: {
      _id: I.diagRoot,
      name: 'ROOT',
      type: 'TOPIC',
      modified: nowUnix,
      variables: [],
      intentStepIDs: [],
      offsetX: 0,
      offsetY: 0,
      zoom: 75,
      nodes: N,
    },
  },
  variableStates: {},
};

const outPath = join(__dirname, 'polarcrest-hvac-bot.vf');
writeFileSync(outPath, JSON.stringify(vf, null, 2));

console.log('✅ Generated: polarcrest-hvac-bot.vf');
console.log(`   Nodes: ${Object.keys(N).length}`);
console.log('\nImport steps:');
console.log('  1. creator.voiceflow.com → Upload icon → select polarcrest-hvac-bot.vf');
console.log('  2. Open project → update 2 webhook URLs (search YOUR_N8N_URL):');
console.log('     - /webhook/book-hvac-appointment  (booking + Google Calendar)');
console.log('     - /webhook/save-hvac-lead         (free estimate leads)');
console.log('  3. Publish → test with: npm run chat  or  npm start');
