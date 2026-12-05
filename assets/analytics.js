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
  "bealby-jones":true,
  "bingham":true,
  "bridges":true,
  "brunswick":true,
  "coach-house":true,
  "compton-acres":true,
  "davidsons-mains":true,
  "dentistry-square":true,
  "edinburgh-gums":true,
  "form-dental":true,
  "garston":true,
  "gartside":true,
  "kirkliston":true,
  "lady-bay":true,
  "langdale":true,
  "lw-dental":true,
  "montgomery":true,
  "newcastle-advanced":true,
  "oldland":true,
  "park-cottage":true,
  "parkfield":true,
  "porterbrook":true,
  "ropewalk":true,
  "sixways":true,
  "twentyone":true,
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
