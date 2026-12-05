/* ClinicReply demo analytics — GoatCounter (cookie-free).
 *
 * Tracking stays OFF until GOATCOUNTER_CODE is replaced with the real
 * account name from https://www.goatcounter.com/signup
 * (for example 'clinicreply'). The script then loads count.js and
 * posts only to https://<code>.goatcounter.com/count — no secrets,
 * no cookies, no localStorage, nothing the visitor types.
 *
 * Events (anonymous):
 *   page view  — default GoatCounter path, including ?ref=<slug>
 *   chat-opened[:<slug>]
 *   booking-completed[:<slug>]
 */
(function () {
  'use strict';

  // Leave as PLACEHOLDER until the GoatCounter account exists.
  var GOATCOUNTER_CODE = 'clinicreply';

  var KNOWN = {
  "183dental":true,
  "360-dental-care":true,
  "543-dental":true,
  "bay-house":true,
  "bealby-jones":true,
  "beech-house-dental-surgery":true,
  "beech-tree-dental-surgery":true,
  "bingham":true,
  "borough-dental-care":true,
  "bramcote-dental-surgery":true,
  "bridges":true,
  "brunswick":true,
  "brunswick-practice":true,
  "burnside-dental-surgery":true,
  "carling":true,
  "castle-dental-practice":true,
  "coach-house":true,
  "compton-acres":true,
  "darwenside":true,
  "davidsons-mains":true,
  "dentistry-square":true,
  "dover-priory-dental-practice":true,
  "durham-family-dental":true,
  "earley":true,
  "edinburgh-gums":true,
  "fellows-dental-practice":true,
  "first-practice":true,
  "form-dental":true,
  "gamanlal":true,
  "garston":true,
  "gartside":true,
  "gentle-southbourne":true,
  "gransha":true,
  "green-dental-and-implant-clinic":true,
  "hackenthorpe-dental-centre":true,
  "halesowen-dental":true,
  "icedent":true,
  "jes-dental-studio":true,
  "jorvik":true,
  "kirkliston":true,
  "lady-bay":true,
  "langdale":true,
  "lw-dental":true,
  "manor-bath":true,
  "manor-house-dental":true,
  "monks-brook-dental":true,
  "montgomery":true,
  "moss-grove-dental-practice":true,
  "msg-dental-care":true,
  "murray-dental":true,
  "newcastle-advanced":true,
  "newton-dental":true,
  "no1-victoria-terrace-dental-clinic":true,
  "no45":true,
  "oldland":true,
  "one-the-gallery":true,
  "orford-hill":true,
  "park-cottage":true,
  "parkfield":true,
  "polygon":true,
  "porterbrook":true,
  "portway":true,
  "richmond-dentist":true,
  "ropewalk":true,
  "shine-dental-facial":true,
  "sixways":true,
  "smiles-defined-dental-practice":true,
  "smileworks-liverpool":true,
  "studiok3-dental":true,
  "the-avenue-dentistry":true,
  "the-chudleigh-practice":true,
  "the-dentist-wilmslow":true,
  "the-ealing-dental-practice":true,
  "timberhill":true,
  "twentyone":true,
  "union-quay":true,
  "ur-smile":true,
  "venture-dental-practice":true,
  "west-dulwich":true,
  "westgate-winchester":true,
  "wimbledon-wellness":true,
  "windmill-hill":true,
  "worle":true,
  "yor-dental-at-mediacityuk":true,
  "york-road":true,
  "your-dentist-bristol":true
  };

  function readRef() {
    try {
      var raw = new URLSearchParams(location.search).get('ref') || '';
      var v = String(raw).toLowerCase().replace(/[^a-z0-9-]/g, '');
      return KNOWN[v] ? v : '';
    } catch (e) {
      return '';
    }
  }

  var ref = readRef();
  var queue = [];
  var enabled = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(GOATCOUNTER_CODE)
    && GOATCOUNTER_CODE !== 'placeholder'
    && GOATCOUNTER_CODE !== 'PLACEHOLDER';

  function flush(payload) {
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count(payload);
    } else {
      queue.push(payload);
    }
  }

  function event(name) {
    if (typeof name !== 'string' || !/^[a-z0-9-]+$/.test(name)) return;
    var path = ref ? name + ':' + ref : name;
    flush({ path: path, title: name, event: true, referrer: ref ? 'ref:' + ref : undefined });
  }

  window.ClinicReplyAnalytics = {
    ref: function () { return ref; },
    enabled: function () { return enabled; },
    event: event
  };

  if (ref) {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var u;
      try { u = new URL(href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin) return;
      if (u.searchParams.get('ref')) return;
      u.searchParams.set('ref', ref);
      a.setAttribute('href', u.pathname + u.search + u.hash);
    }, true);
  }

  function hookChat() {
    var panel = document.getElementById('cr-panel');
    var log = document.getElementById('cr-log');
    if (panel) {
      var wasHidden = panel.hasAttribute('hidden');
      new MutationObserver(function () {
        var hidden = panel.hasAttribute('hidden');
        if (wasHidden && !hidden) event('chat-opened');
        wasHidden = hidden;
      }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    }
    if (log) {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var nodes = muts[i].addedNodes;
          for (var j = 0; j < nodes.length; j++) {
            var n = nodes[j];
            if (n.nodeType !== 1) continue;
            if (n.classList && n.classList.contains('cr-card')) {
              event('booking-completed');
            }
          }
        }
      }).observe(log, { childList: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookChat);
  } else {
    hookChat();
  }

  if (!enabled) return;

  var endpoint = 'https://' + GOATCOUNTER_CODE + '.goatcounter.com/count';
  window.goatcounter = window.goatcounter || {};
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', endpoint);
  s.onload = function () {
    var q = queue;
    queue = [];
    for (var i = 0; i < q.length; i++) {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count(q[i]);
      }
    }
  };
  (document.head || document.documentElement).appendChild(s);
})();
