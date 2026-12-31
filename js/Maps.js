// js/maps.js
// Satellite and street map for the 2D view, using Leaflet with free tiles (Esri imagery, OpenStreetMap streets).
// No API key and no billing needed. Our route, places and your location are drawn on top.
(function () {
  var D = window.VKIT_DATA;
  var host = document.getElementById('s-map');
  var svgMap = document.getElementById('m2');
  var canvasMap = document.getElementById('m3');
  var tools = document.getElementById('tools');
  if (!host || !svgMap || !tools) return;

  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  var box = document.createElement('div');
  box.id = 'gmap';
  // Oversized container (-38% inset) so rotating 360° keeps Leaflet tiles filled to every corner without grey gaps
  box.style.cssText = 'position:absolute;left:-38%;top:-38%;width:176%;height:176%;display:none;z-index:0;touch-action:none';
  host.insertBefore(box, host.firstChild);

  // Earth symbol button
  var btn = document.createElement('button');
  btn.id = 'sat';
  btn.type = 'button';
  btn.title = 'Satellite and street map';
  btn.setAttribute('aria-label', 'Satellite and street map');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/></svg>';
  tools.appendChild(btn);

  var map = null, route = null, me = null, on = false, navFlown = false;
  window.streetOn = false;

  function applySatRot() {
    var rad = window.mapRot || 0;
    box.style.transformOrigin = '50% 50%';
    box.style.transform = rad ? ('rotate(' + rad + 'rad)') : '';
    var needle = document.getElementById('needle');
    if (needle) needle.style.transform = 'rotate(' + rad + 'rad)';
  }

  // Same horizontal cursor-drag 360-degree rotation axis as 2D and 3D (Orbit toggle, Shift+drag, right-drag, or two-finger twist)
  var satPtr = new Map();
  box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  box.addEventListener('pointerdown', function (e) {
    if (!on) return;
    satPtr.set(e.pointerId, [e.clientX, e.clientY]);
    if (window.cursorRotMode || e.shiftKey || (e.buttons & 2)) {
      if (map) map.dragging.disable();
    } else if (map && !(window.mapRot)) {
      map.dragging.enable();
    }
  }, true);
  box.addEventListener('pointermove', function (e) {
    if (!on) return;
    var o = satPtr.get(e.pointerId);
    if (!o) return;
    var n = [e.clientX, e.clientY];
    if (satPtr.size === 2) {
      var other = null;
      satPtr.forEach(function (v, k) { if (k !== e.pointerId) other = v; });
      if (other) {
        window.mapRot = (window.mapRot || 0) + (Math.atan2(n[1] - other[1], n[0] - other[0]) - Math.atan2(o[1] - other[1], o[0] - other[0]));
        applySatRot();
      }
      satPtr.set(e.pointerId, n);
      return;
    }
    var dx = n[0] - o[0], dy = n[1] - o[1];
    if (window.cursorRotMode || e.shiftKey || (e.buttons & 2)) {
      window.mapRot = (window.mapRot || 0) - dx * 0.006;
      applySatRot();
      e.stopPropagation();
    } else if (map && window.mapRot) {
      map.dragging.disable();
      var rad = -(window.mapRot || 0), cr = Math.cos(rad), sr = Math.sin(rad);
      map.panBy([-(dx * cr - dy * sr), -(dx * sr + dy * cr)], { animate: false });
      follow = false;
      var meBtn = document.getElementById('me');
      if (meBtn) meBtn.classList.remove('on');
    }
    satPtr.set(e.pointerId, n);
  }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
    box.addEventListener(t, function (e) {
      satPtr.delete(e.pointerId);
      if (map && !window.cursorRotMode && !(window.mapRot)) map.dragging.enable();
    }, true);
  });
  window.addEventListener('maprotchange', applySatRot);

  // Plan pixels -> [latitude, longitude] (inverse of toPlan in app.js)
  function toLatLng(p) {
    var g = D.geo, a = g[0], b = g[1], tx = g[2], ty = g[3];
    var dx = p[0] - tx, dy = p[1] - ty, s = a * a + b * b;
    var x = (a * dx + b * dy) / s, y = (-b * dx + a * dy) / s;
    return [12.856 - y / 110600, 77.455 + x / (111320 * Math.cos(12.856 * Math.PI / 180))];
  }

  function showSat() {
    on = true;
    window.streetOn = true;
    box.style.display = 'block';
    svgMap.style.display = 'none';
    if (canvasMap) canvasMap.style.display = 'none';
    btn.classList.add('on');
    if (map) setTimeout(function () { map.invalidateSize(); }, 50);
  }

  function hideSat() {
    on = false;
    window.streetOn = false;
    box.style.display = 'none';
    svgMap.style.display = '';
    btn.classList.remove('on');
  }

  function build() {
    map = L.map(box, {
      center: [12.856, 77.455],
      zoom: 18,
      maxZoom: 19,
      zoomControl: false,        // the + / − buttons on the right do this job
      dragging: true,            // drag to move the map
      touchZoom: true,           // pinch to zoom on phones
      scrollWheelZoom: true,     // mouse wheel to zoom
      doubleClickZoom: true
    });

    // Two free views of the campus. Satellite is the default; the switch in the corner changes it.
    var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
    });
    // Place names drawn over the satellite photo
    var labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19
    });
    // Street map (OpenStreetMap): roads and buildings
    var streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    });

    var switchBtns = [];
    function setMode(m) {
      if (m === 'satellite') {
        map.removeLayer(streets);
        satellite.addTo(map);
        labels.addTo(map);
      } else {
        map.removeLayer(satellite);
        map.removeLayer(labels);
        streets.addTo(map);
      }
      switchBtns.forEach(function (b) {
        var on = b.dataset.mode === m;
        b.style.background = on ? '#1f2937' : '#ffffff';
        b.style.color = on ? '#ffffff' : '#1f2937';
      });
    }

    var Switch = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        var box2 = L.DomUtil.create('div', 'leaflet-bar');
        [['satellite', 'Satellite'], ['streets', 'Streets']].forEach(function (pair) {
          var b = L.DomUtil.create('button', '', box2);
          b.type = 'button';
          b.textContent = pair[1];
          b.dataset.mode = pair[0];
          b.style.cssText = 'display:block;min-width:84px;padding:7px 10px;font:700 12px system-ui,sans-serif;border:0;cursor:pointer';
          b.onclick = function () { setMode(pair[0]); };
          switchBtns.push(b);
        });
        L.DomEvent.disableClickPropagation(box2);
        return box2;
      }
    });
    map.addControl(new Switch());
    setMode('satellite');

    // Moving the map by hand turns off the "follow me" mode, as on the plan
    map.on('dragstart', function () {
      follow = false;
      document.getElementById('me').classList.remove('on');
    });

    var pts = [];
    PL.forEach(function (p) {
      var node = N[p.node];
      if (!node) return;
      var ll = toLatLng(node);
      pts.push(ll);
      L.circleMarker(ll, { radius: 6, color: '#ffffff', weight: 2, fillColor: '#c24e05', fillOpacity: 1 })
        .bindTooltip(p.name)
        .addTo(map);
    });
    // Show the campus with the streets around it
    if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 18 });

    route = L.polyline([], { color: '#c24e05', weight: 6, opacity: 0.95 }).addTo(map);
    me = L.circleMarker([12.856, 77.455], { radius: 9, color: '#ffffff', weight: 3, fillColor: '#111827', fillOpacity: 1 }).addTo(map);
  }

  // The ◎ button: centre the map on you and follow you
  function locate() {
    if (typeof pos === 'undefined' || !pos) { toast('Your position is not known yet.'); return; }
    follow = !follow;
    document.getElementById('me').classList.toggle('on', follow);
    if (follow) {
      if (typeof watch !== 'undefined' && watch === null && !nav && typeof startGPS === 'function') startGPS();
      map.setView(toLatLng(pos), Math.max(map.getZoom(), 18));
    }
  }

  btn.addEventListener('click', function () {
    if (on) { hideSat(); return; }
    if (!window.L) { toast('The map library is still loading. Try again in a moment.'); return; }
    if (!map) build();
    showSat();
  });

  // While the street map is showing, the + / − and ◎ buttons work on it instead of the plan.
  // The listener runs first (capture), so the plan's own handlers do not also run.
  tools.addEventListener('click', function (e) {
    if (!on || !map) return;
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    if (b.id === 'zi') map.zoomIn();
    else if (b.id === 'zo') map.zoomOut();
    else if (b.id === 'me') locate();
    else if (b.id === 'compassBtn') { window.mapRot = 0; applySatRot(); }
    else return;
    e.stopImmediatePropagation();
  }, true);

  // Switching to 3D turns the street map off
  var t3 = document.getElementById('t3');
  if (t3) t3.addEventListener('click', function () { if (on) hideSat(); });

  // Keep the route and your position up to date
  setInterval(function () {
    if (!on || !map) return;
    if (typeof nav !== 'undefined' && nav && nav.pts) {
      route.setLatLngs(nav.pts.map(toLatLng));
    } else {
      route.setLatLngs([]);
    }
    if (typeof pos !== 'undefined' && pos) {
      var ll = toLatLng(pos);
      me.setLatLng(ll);
      if (typeof nav !== 'undefined' && nav && nav.live) {
        // Zoom in once when a route starts, then keep the navigator centred
        if (!navFlown) { map.flyTo(ll, 19, { duration: 1.2 }); navFlown = true; }
        else if (typeof follow !== 'undefined' && follow) map.panTo(ll, { animate: true, duration: 0.3 });
      } else {
        navFlown = false;
        if (typeof follow !== 'undefined' && follow) map.panTo(ll, { animate: true, duration: 0.3 });
      }
    }
  }, 500);
})();