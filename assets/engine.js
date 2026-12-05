/* ClinicReply demo assistant — rule-based, runs entirely in the browser.
   No network calls, no cookies, no storage. Demo data for the fictional "Brightsmile Dental". */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ClinicBot = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CLINIC = {
    name: 'Brightsmile Dental',
    phone: '0161 496 0123',
    email: 'hello@brightsmile-demo.example',
    address: '12 Example Street, Manchester, M1 1AA'
  };

  // Opening hours in Europe/London time: day index (0 = Sunday) -> [open, close] in decimal hours
  var HOURS = { 0: null, 1: [8.5, 18], 2: [8.5, 18], 3: [8.5, 18], 4: [8.5, 20], 5: [8.5, 17], 6: [9, 13] };
  var DAYNAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var HOURS_TEXT = 'Monday to Wednesday 8:30am–6pm, Thursday 8:30am–8pm, Friday 8:30am–5pm, Saturday 9am–1pm (by appointment) and closed on Sundays.';

  var TREATMENTS = ['Check-up', 'Hygienist', 'Whitening', 'Invisalign / straighter teeth', 'Composite bonding', 'Dental implants', 'Something else'];

  var FEES = [
    ['New patient check-up (with x-rays if needed)', 'from £65'],
    ['Hygienist appointment', 'from £75'],
    ['Filling', 'from £95'],
    ['Tooth whitening', 'from £350'],
    ['Composite bonding', 'from £250 per tooth'],
    ['Crown', 'from £650'],
    ['Root canal treatment', 'from £450'],
    ['Invisalign / clear aligners', 'from £2,500'],
    ['Dental implant', 'from £2,200'],
    ['Emergency appointment', 'from £85']
  ];

  function londonNow(d) {
    d = d || new Date();
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(d);
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var h = parseInt(o.hour, 10) % 24, m = parseInt(o.minute, 10);
    return { day: map[o.weekday], hour: h + m / 60, hh: o.hour, mm: o.minute };
  }

  function fmtHour(x) {
    var h = Math.floor(x), m = Math.round((x - h) * 60);
    var suffix = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ':' + (m < 10 ? '0' : '') + m : '') + suffix;
  }

  function status(t) {
    var today = HOURS[t.day];
    if (today && t.hour >= today[0] && t.hour < today[1]) {
      return { open: true, text: 'The practice is open now until ' + fmtHour(today[1]) + '.' };
    }
    // find next opening
    var d = t.day, offset = 0;
    if (today && t.hour < today[0]) {
      return { open: false, text: 'The practice is closed at the moment and opens today at ' + fmtHour(today[0]) + '.' };
    }
    for (var i = 1; i <= 7; i++) {
      var nd = (t.day + i) % 7;
      if (HOURS[nd]) {
        var label = i === 1 ? 'tomorrow' : DAYNAMES[nd];
        return { open: false, text: 'The practice is closed at the moment and reopens ' + label + ' at ' + fmtHour(HOURS[nd][0]) + '.' };
      }
    }
    return { open: false, text: 'The practice is closed at the moment.' };
  }

  function has(re, s) { return re.test(s); }

  var RED_FLAG = /(swell|swollen|swelling).{0,40}(face|eye|neck|throat|jaw|cheek)|(face|eye|neck|throat|jaw|cheek).{0,40}(swell|swollen|swelling)|can'?t (breathe|swallow)|cannot (breathe|swallow)|difficult(y)? (breathing|swallowing)|trouble (breathing|swallowing)|bleeding.{0,30}(won'?t|wont|not|doesn'?t|will not) stop|head injury|knocked (out|unconscious)|high temperature.{0,30}(swell|tooth|face)/;

  function validPhone(s) {
    var p = s.replace(/[\s\-().]/g, '');
    if (/^(\+44|0044)/.test(p)) p = '0' + p.replace(/^(\+44|0044)/, '').replace(/^0/, '');
    if (!/^0(7\d{9}|[123]\d{8,9})$/.test(p)) return null;
    return fmtPhone(p);
  }
  function fmtPhone(p) {
    if (/^07\d{9}$/.test(p)) return p.slice(0, 5) + ' ' + p.slice(5);
    if (/^0(20|23|24|28|29)\d{8}$/.test(p)) return p.slice(0, 3) + ' ' + p.slice(3, 7) + ' ' + p.slice(7);
    if (/^0(1\d1|11\d)\d{7}$/.test(p)) return p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7);
    return p.length === 11 ? p.slice(0, 5) + ' ' + p.slice(5) : p;
  }
  function validEmail(s) {
    s = s.trim();
    return /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/.test(s) && s.length <= 120 ? s : null;
  }
  function cleanName(s) {
    s = s.trim().replace(/\s+/g, ' ');
    if (s.length < 2 || s.length > 80) return null;
    if (/@|\d{3,}|https?:|www\./i.test(s)) return null;
    if (!/[A-Za-z\u00C0-\u024F]/.test(s)) return null;
    return s;
  }
  function stripNameIntro(s) {
    return s.replace(/^\s*(hi|hello|hey)[,!. ]*/i, '').replace(/^\s*(my name is|i am|i'm|it's|its|this is|name is)\s+/i, '').replace(/[.!]+$/, '');
  }

  function refNumber() { return 'BD-' + Math.floor(1000 + Math.random() * 9000); }

  function createBot(opts) {
    opts = opts || {};
    var nowFn = opts.now || function () { return new Date(); };
    var lead = null;
    var step = null;      // current booking step or null
    var flow = 'book';    // 'book' | 'callback'
    var done = false;

    function t() { return londonNow(nowFn()); }
    function msg(text, quick, extra) {
      var m = { from: 'bot', text: text };
      if (quick) m.quick = quick;
      if (extra) for (var k in extra) m[k] = extra[k];
      return m;
    }

    var MAIN = ['Book an appointment', 'Prices', 'Opening hours', 'NHS or private?', 'I have a dental emergency'];

    function resetLead() { lead = { treatment: '', patient: '', when: '', name: '', phone: '', email: '', consent: false }; }

    function greeting() {
      var s = status(t());
      var intro = 'Hello! I’m the virtual receptionist for ' + CLINIC.name + ' (an automated assistant, not a person). ';
      var help = 'I can answer common questions about fees, opening hours and treatments, and request an appointment for you.';
      var extra = s.open ? '' : ' ' + s.text + ' You can still ask me anything, and I’ll pass your request to the team for the next working day.';
      return [msg(intro + help + extra, MAIN)];
    }

    function askStep() {
      switch (step) {
        case 'treatment': return msg('What would you like to be seen for?', TREATMENTS);
        case 'patient': return msg('Have you visited ' + CLINIC.name + ' before?', ['New patient', 'Existing patient']);
        case 'when': return msg('When would suit you best? You can pick an option or type your own (e.g. “Tuesday after 5pm”).', ['Weekday morning', 'Weekday afternoon', 'Thursday evening', 'Saturday morning', 'Earliest available']);
        case 'name': return msg('Thanks. What’s your full name?');
        case 'phone': return msg('And the best phone number for the team to reach you on?');
        case 'email': return msg('What’s your email address? The team will send your confirmation there.');
        case 'consent': return msg('One last thing before I send this to the team. Is it OK for ' + CLINIC.name + ' to use your name, phone number and email to reply to this enquiry? Details are only used for your enquiry and kept in line with the practice’s privacy notice. Please don’t include medical details here.', ['Yes, I agree', 'No, don’t send it']);
        case 'confirm': return summary();
      }
      return null;
    }

    function summary() {
      var l = lead;
      var lines = [];
      if (flow === 'book') {
        lines.push('Treatment: ' + l.treatment);
        lines.push('Patient: ' + l.patient);
        lines.push('Preferred time: ' + l.when);
      } else {
        lines.push('Request: call back');
      }
      lines.push('Name: ' + l.name, 'Phone: ' + l.phone, 'Email: ' + l.email);
      return msg('Here’s what I have:\n' + lines.join('\n') + '\n\nShall I send this to the team?', ['Send it', 'Change something', 'Cancel']);
    }

    function startBooking(f) {
      flow = f || 'book';
      resetLead();
      done = false;
      step = flow === 'callback' ? 'name' : 'treatment';
      var intro = flow === 'callback'
        ? 'No problem — I’ll ask the team to call you back. I just need a few details.'
        : 'Lovely, I’ll take a few details and send an appointment request to the team.';
      return [msg(intro), askStep()];
    }

    function finish() {
      var s = status(t());
      var ref = refNumber();
      var tm = t();
      var when = s.open
        ? 'The team will confirm by phone or email as soon as they can, usually within one working day.'
        : 'The practice is closed right now, so the team will pick this up when they reopen and confirm by phone or email.';
      var email = {
        to: 'reception@brightsmile-demo.example',
        subject: (flow === 'book' ? 'New appointment request' : 'Call-back request') + ' — ' + lead.name + (flow === 'book' ? ' — ' + lead.treatment : ''),
        ref: ref,
        received: DAYNAMES[tm.day] + ' ' + tm.hh + ':' + tm.mm + ' (UK time)' + (s.open ? '' : ' — outside opening hours'),
        fields: flow === 'book'
          ? [['Name', lead.name], ['Phone', lead.phone], ['Email', lead.email], ['Treatment', lead.treatment], ['Patient type', lead.patient], ['Preferred time', lead.when], ['Consent to contact', 'Yes — given in chat']]
          : [['Name', lead.name], ['Phone', lead.phone], ['Email', lead.email], ['Request', 'Please call back'], ['Consent to contact', 'Yes — given in chat']]
      };
      step = null; done = true;
      return [
        msg('Thank you, ' + lead.name.split(' ')[0] + ' — your request is with the team. Your reference is ' + ref + '. ' + when + ' If it’s urgent, please call ' + CLINIC.phone + '.', ['Anything else?', 'Prices', 'Opening hours'], { handoff: email })
      ];
    }

    function faq(s, raw) {
      var st = status(t());
      // treatment-specific prices
      if (has(/check.?up|exam|new patient|first (visit|appointment)|registration|register/, s) && has(/price|cost|how much|fee|£|charge|pay/, s)) {
        return msg('A new patient check-up is from £65, including x-rays if the dentist needs them. It covers a full examination, an oral cancer screen and a chat about the best plan for you. (Demo prices.)', ['Book an appointment', 'Other prices']);
      }
      if (has(/hygien|scale and polish|clean(ing)?/, s)) {
        return msg('A hygienist appointment is from £75. It’s a deep clean that helps keep gums healthy and breath fresh, and the hygienist will show you what works best at home. (Demo prices.)', ['Book an appointment', 'Other prices']);
      }
      if (has(/whiten|bleach/, s)) {
        return msg('Professional whitening is from £350, using custom-made trays and a take-home gel after a check-up. Results vary, and the dentist will tell you if it’s suitable for you. (Demo prices.)', ['Book an appointment', 'Other prices']);
      }
      if (has(/invisalign|aligner|brace|straight|orthodont/, s)) {
        return msg('Clear aligners such as Invisalign start from £2,500, depending on how much movement is needed. A consultation will confirm what’s realistic and how long it takes. Finance options are available, subject to status. (Demo prices.)', ['Book an appointment', 'Payment options']);
      }
      if (has(/bonding|veneer|cosmetic|gap|chipped/, s)) {
        return msg('Composite bonding is from £250 per tooth. It’s a good way to close small gaps or repair small chips. Veneers are a longer conversation — the dentist can explain the options at a consultation. (Demo prices.)', ['Book an appointment', 'Other prices']);
      }
      if (has(/implant|missing tooth|dentures?/, s)) {
        return msg('A single dental implant is from £2,200, including the crown. You’d start with a consultation and scan so the dentist can say what’s suitable for you. Finance is available, subject to status. (Demo prices.)', ['Book an appointment', 'Payment options']);
      }
      if (has(/crown|cap\b|root canal|filling|extract|wisdom|\bcavity\b/, s) && has(/price|cost|how much|fee|£|charge/, s)) {
        return msg('Typical starting prices: filling from £95, crown from £650, root canal from £450. The dentist confirms an exact quote after examining you. (Demo prices.)', ['Book an appointment', 'Other prices']);
      }
      if (has(/price|cost|how much|\bfees?\b|£|charge|expensive|cheap|afford/, s)) {
        var list = FEES.map(function (f) { return '• ' + f[0] + ': ' + f[1]; }).join('\n');
        return msg('Here are our starting prices (demo figures):\n' + list + '\n\nThe dentist gives you a written quote before any treatment starts.', ['Book an appointment', 'Payment options']);
      }
      if (has(/nhs|private|national health|free (check|dental|treatment)|registered/, s)) {
        return msg(CLINIC.name + ' is a private practice, so we don’t provide NHS treatment. If you’re looking for an NHS dentist, you can search at nhs.uk or call NHS 111 for urgent care. If you’d like to see us privately, a new patient check-up is from £65.', ['Book an appointment', 'Prices']);
      }
      if (has(/\bopen\b|\bclos(e|ed|ing)\b|\bhours?\b|\bopening\b|weekend|saturday|sunday|evening|\blate\b|after work|lunch|bank holiday|christmas|\btoday\b|tomorrow|\bnow\b/, s) && !has(/emergenc|pain|toothache/, s)) {
        var extra = '';
        if (has(/sunday/, s)) extra = ' We’re closed on Sundays, but I can take your details now and the team will get back to you on Monday.';
        else if (has(/saturday/, s)) extra = ' Saturday appointments are by appointment only, and they go quickly.';
        else if (has(/evening|late|after work/, s)) extra = ' Thursday is our late evening, until 8pm.';
        return msg('Our opening hours are: ' + HOURS_TEXT + (has(/sunday|saturday|evening|late|after work|weekend/, s) ? '' : ' ' + st.text) + extra, ['Book an appointment', 'Emergency help']);
      }
      if (has(/emergenc|urgent|toothache|tooth ache|pain|hurt|broken|snapped|cracked|abscess|bleed|swell|knocked|lost (a )?(filling|crown)|fell out|wisdom/, s)) {
        return msg(emergencyText(st), st.open ? ['Request an urgent appointment', 'Opening hours'] : ['Request a call back', 'Opening hours']);
      }
      if (has(/\bwhere\b|address|location|find you|parking|\bpark\b|station|\bbus\b|\btram\b|directions|postcode/, s)) {
        return msg('We’re at ' + CLINIC.address + ' (fictional demo address). In a real set-up, this answer would include your parking, transport and step-free access details.', ['Opening hours', 'Book an appointment']);
      }
      if (has(/\bpay\b|payment|finance|instalment|installment|\bplans?\b|membership|\bcard\b|insurance|denplan|interest/, s)) {
        return msg('You can pay by card or bank transfer, and finance is available on larger treatments, subject to status. We also offer a monthly care plan that spreads the cost of routine care. If you have dental insurance, we’ll give you an itemised invoice to claim back. (Demo answer.)', ['Book an appointment', 'Prices']);
      }
      if (has(/nervous|anxious|anxiety|scared|afraid|fear|phobi|panic|worried/, s)) {
        return msg('You’re not alone — lots of our patients feel nervous. Tell us when you book and we’ll allow extra time, explain every step and let you set a stop signal. There’s no judgement here.', ['Book an appointment', 'Prices']);
      }
      if (has(/\bchild\b|children|\bkids?\b|\bbaby\b|toddler|\bson\b|daughter|\bfamily\b/, s)) {
        return msg('Yes, we see patients of all ages, and children are welcome from the age of 3 with a parent or guardian. A first visit is usually a short, friendly look around. Prices for children are the same as the standard check-up. (Demo answer.)', ['Book an appointment', 'Prices']);
      }
      if (has(/cancel|reschedule|change (my|the) appointment|move (my|the) appointment|existing appointment|late for|running late/, s)) {
        return msg('To change or cancel an existing appointment, please call ' + CLINIC.phone + ' or email ' + CLINIC.email + ', ideally 24 hours ahead. I can’t see the diary from here, but I can ask the team to call you back.', ['Request a call back', 'Opening hours']);
      }
      if (has(/\bhuman\b|\bperson\b|someone|receptionist|speak to|talk to|call me|ring me|phone me|call back|callback|ring back/, s)) {
        return msg('Of course. You can call the team on ' + CLINIC.phone + ' (' + HOURS_TEXT + ') or I can ask them to call you back — it only takes a minute.', ['Request a call back', 'Book an appointment']);
      }
      if (has(/book|appointment|see (a )?dentist|register|sign up|slot|availability|available|come in|consultation|enquir/, s)) {
        return null; // handled by caller as booking intent
      }
      if (has(/treatment|service|offer|do you do|what do you/, s)) {
        return msg('We offer general check-ups, hygienist care, fillings, crowns, root canal treatment, whitening, composite bonding, clear aligners and dental implants. Which would you like to know more about?', TREATMENTS.slice(0, 6));
      }
      if (has(/thank|thanks|cheers|great|perfect|brilliant|lovely/, s)) {
        return msg('You’re very welcome! Is there anything else I can help with?', ['Book an appointment', 'Prices', 'Opening hours']);
      }
      if (has(/^(hi|hello|hey|good (morning|afternoon|evening)|hiya)\b/, s)) {
        return msg('Hello! How can I help today?', MAIN);
      }
      if (has(/bye|goodbye|that'?s all|nothing else|no thanks|no thank you/, s)) {
        return msg('Thanks for getting in touch. Take care, and have a lovely day!');
      }
      if (has(/robot|\bbot\b|\bai\b|automated|real person|are you (a )?(human|real)/, s)) {
        return msg('I’m an automated assistant — a rule-based helper that answers common questions and passes enquiries to the team. I don’t give medical advice, and a real person always follows up on bookings.', ['Request a call back', 'Book an appointment']);
      }
      return undefined;
    }

    function emergencyText(st) {
      var base = 'I’m sorry you’re in discomfort. I can’t give medical advice, but here’s what to do:\n• If you have swelling spreading to your face, eye or neck, or trouble breathing or swallowing, call 999 or go to A&E straight away.\n• For urgent advice outside our hours, call NHS 111.\n';
      if (st.open) return base + '• Otherwise we keep emergency appointments free each day: ' + st.text + ' Call ' + CLINIC.phone + ' for the quickest response, or I can send an urgent request now.';
      return base + '• ' + st.text + ' I can pass an urgent call-back request to the team now so it’s the first thing they see.';
    }

    function bookingInput(raw, s) {
      switch (step) {
        case 'treatment':
          lead.treatment = pickTreatment(raw, s) || raw.trim().slice(0, 80);
          step = 'patient'; return [askStep()];
        case 'patient':
          if (/exist|already|returning|been before|yes|am a patient|current/.test(s) && !/new|not yet|no\b|never/.test(s)) lead.patient = 'Existing patient';
          else if (/new|first|not yet|no\b|never|register/.test(s)) lead.patient = 'New patient';
          else { return [msg('Sorry, I didn’t catch that — are you a new or existing patient?', ['New patient', 'Existing patient'])]; }
          step = 'when'; return [askStep()];
        case 'when':
          lead.when = raw.trim().slice(0, 120);
          step = 'name'; return [askStep()];
        case 'name':
          var n = cleanName(stripNameIntro(raw));
          if (!n) return [msg('Sorry, could you give me your first and last name, please?')];
          lead.name = n; step = 'phone'; return [askStep()];
        case 'phone':
          var p = validPhone(raw);
          if (!p) return [msg('That doesn’t look like a UK phone number to me. Could you check it, please? For example 07700 900123 or 0161 496 0123.')];
          lead.phone = p; step = 'email'; return [askStep()];
        case 'email':
          var e = validEmail(raw);
          if (!e) return [msg('That email address doesn’t look quite right. Could you type it again? For example name@example.com.')];
          lead.email = e; step = 'consent'; return [askStep()];
        case 'consent':
          if (/^(yes|yep|yeah|ok|okay|sure|agree|i agree|that'?s fine|fine)\b/.test(s)) { lead.consent = true; step = 'confirm'; return [askStep()]; }
          if (/^(no|nope|don'?t|do not|not)\b/.test(s)) {
            step = null; resetLead();
            return [msg('No problem — I haven’t sent anything and I’ve cleared what you typed. You can call the team on ' + CLINIC.phone + ' instead.', ['Opening hours', 'Prices'])];
          }
          return [msg('Please choose “Yes, I agree” if you’re happy for us to contact you about this enquiry, or “No, don’t send it”.', ['Yes, I agree', 'No, don’t send it'])];
        case 'confirm':
          if (/^(send|yes|yep|yeah|ok|okay|confirm|correct|looks good|that'?s right|go ahead)\b/.test(s)) return finish();
          if (/change|edit|wrong|incorrect|no\b|amend|fix/.test(s)) {
            return [msg('What would you like to change?', flow === 'book' ? ['Treatment', 'Time', 'Name', 'Phone', 'Email'] : ['Name', 'Phone', 'Email'])];
          }
          if (/cancel|stop|start over/.test(s)) { step = null; resetLead(); return [msg('Okay, I’ve cleared your details and nothing has been sent.', MAIN)]; }
          var fix = /^(treatment|time|name|phone|email)$/.exec(s);
          if (fix) { step = { treatment: 'treatment', time: 'when', name: 'name', phone: 'phone', email: 'email' }[fix[1]]; lead.editing = true; return [askStep()]; }
          return [msg('Shall I send this to the team?', ['Send it', 'Change something', 'Cancel'])];
      }
      return null;
    }

    function pickTreatment(raw, s) {
      if (/check|exam|dentist|general|routine/.test(s)) return 'Check-up';
      if (/hygien|clean|polish/.test(s)) return 'Hygienist';
      if (/whiten|bleach/.test(s)) return 'Whitening';
      if (/invisalign|aligner|straight|brace|orthodont/.test(s)) return 'Invisalign / straighter teeth';
      if (/bond|veneer|cosmetic/.test(s)) return 'Composite bonding';
      if (/implant/.test(s)) return 'Dental implants';
      return null;
    }

    function send(raw) {
      raw = String(raw == null ? '' : raw).trim();
      if (!raw) return [];
      if (raw.length > 500) raw = raw.slice(0, 500);
      var s = raw.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
      var sNoPunct = s.replace(/[!?.,]+$/g, '');

      // urgent safety first, in any state
      if (RED_FLAG.test(s)) {
        return [msg('That sounds like it could be serious. Please call 999 or go to your nearest A&E now, especially if you have swelling spreading to your face, eye or neck, or any difficulty breathing or swallowing. For urgent advice you can also call NHS 111. I’m an automated assistant and can’t assess symptoms.')];
      }

      // global commands
      if (/^(start over|restart|reset|menu|main menu)$/.test(sNoPunct)) { step = null; resetLead(); return [msg('No problem, let’s start again. What can I help with?', MAIN)]; }
      if (/^(cancel|never mind|nevermind|stop)$/.test(sNoPunct) && step) { step = null; resetLead(); return [msg('Okay, I’ve cleared your details and nothing has been sent. Anything else I can help with?', MAIN)]; }

      // quick-reply labels
      if (sNoPunct === 'book an appointment' || sNoPunct === 'request an urgent appointment') {
        if (step) return [msg('We’re already part-way through your request.'), askStep()];
        var rb = startBooking('book');
        if (sNoPunct === 'request an urgent appointment') { lead.treatment = 'Urgent / emergency'; step = 'patient'; rb = [rb[0], msg('I’ll mark this as urgent.'), askStep()]; }
        return rb;
      }
      if (sNoPunct === 'request a call back') { return step ? [askStep()] : startBooking('callback'); }
      if (sNoPunct === 'other prices' || sNoPunct === 'prices') s = 'prices';
      if (sNoPunct === 'payment options') s = 'payment finance';
      if (sNoPunct === 'emergency help' || sNoPunct === 'i have a dental emergency') s = 'dental emergency';
      if (sNoPunct === 'nhs or private?') s = 'nhs or private';
      if (sNoPunct === 'anything else?') return [msg('Of course — what else can I help with?', MAIN)];

      // inside a booking: allow a question without losing progress
      if (step) {
        var isDataStep = step === 'name' || step === 'phone' || step === 'email';
        var looksLikeQuestion = /\?$|^(how|what|when|where|do you|can you|are you|is there|why)\b/.test(s);
        if (!(isDataStep && !looksLikeQuestion) && looksLikeQuestion) {
          var ans = faq(s, raw);
          if (ans) return [ans, msg('Back to your request:'), askStep()];
        }
        var prev = step;
        var out = bookingInput(raw, s);
        if (out) {
          // after editing a single field, go straight back to the summary
          if (lead.editing && prev !== 'confirm' && step !== prev) { lead.editing = false; step = 'confirm'; return [askStep()]; }
          return out;
        }
      }

      // booking intent with an optional treatment pre-filled
      if (/\b(book|booking|booked|register|sign me up|make an appointment|need an appointment|want an appointment|like an appointment|get an appointment|see a dentist)\b/.test(s) && !/price|cost|how much|\bfees?\b|£|nhs|private|\bhours\b|\bopen\b/.test(s)) {
        var r = startBooking('book');
        var tr = pickTreatment(raw, s);
        if (tr) { lead.treatment = tr; step = 'patient'; r = [r[0], msg('Great, ' + tr.toLowerCase() + '.'), askStep()]; }
        return r;
      }

      var a = faq(s, raw);
      if (a === null) return startBooking('book');
      if (a) return [a];

      return [msg('I’m not sure I understood that, and I’d rather not guess. I can help with prices, opening hours, treatments, NHS or private care, and appointment requests — or ask the team to call you back.', ['Book an appointment', 'Prices', 'Opening hours', 'Request a call back'])];
    }

    resetLead();
    return {
      start: greeting,
      send: send,
      state: function () { return { step: step, flow: flow, lead: JSON.parse(JSON.stringify(lead)), done: done }; },
      _internals: { validPhone: validPhone, validEmail: validEmail, status: status, londonNow: londonNow }
    };
  }

  return { createBot: createBot, CLINIC: CLINIC, HOURS_TEXT: HOURS_TEXT };
});
