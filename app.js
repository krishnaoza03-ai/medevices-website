/* ============================================================================
   MeDevices — Interactive HTM 02-01 MGPS Cutaway & Online Flow Estimator
   ============================================================================ */
(function () {
  'use strict';

  /* --------------------------------------------------------------------------
     1. Cutaway Camera Stages (Smooth SVG viewBox Interpolation)
     -------------------------------------------------------------------------- */
  var STAGES = [
    {
      id: 0,
      chromeTitle: 'MEDEVICES // STAGE 01: HOSPITAL CUTAWAY',
      tag: 'STAGE 01 OF 06 · ENTRY',
      title: 'Hospital Exterior → Cutaway',
      desc: 'Starts with a natural daylight view of the modern multi-storey hospital connecting the ground-floor central plant room to every clinical ward, ICU, and operating suite above.',
      viewBox: [0, 0, 1200, 680],
      exteriorMode: 'hidden',
      showDropPulse: false,
      specs: [
        ['Base Standard', 'HTM 02-01 Part A & B'],
        ['Pipe Specification', 'BS EN 13348 Cu-DHP'],
        ['Active Services', 'O₂ · MA4 · SA7 · VAC · AGSS · CO₂'],
        ['Target Pressure Drop', '≤ 5% Total Loss']
      ]
    },
    {
      id: 1,
      chromeTitle: 'MEDEVICES // STAGE 02: CENTRAL PLANT ROOM',
      tag: 'STAGE 02 OF 06 · SOURCE PLANT',
      title: 'Central MGPS Plant Room',
      desc: 'Inside Level 0, N+1 duplex equipment guarantees uninterrupted supply: oil-free medical & 7 bar surgical air compressors, vacuum pumps with bacterial filters, twin AGSS blowers, and O₂ & CO₂ manifolds.',
      viewBox: [56, 444, 514, 184],
      exteriorMode: 'hidden',
      showDropPulse: false,
      specs: [
        ['Air & SA7 (7 bar)', 'Duplex Oil-Free + 7b Tank'],
        ['Vacuum & AGSS', 'Pumps + Twin Blowers'],
        ['Oxygen Source', '2×2 Auto O₂ Manifold'],
        ['CO₂ Source', '2×2 Grey CO₂ Manifold']
      ]
    },
    {
      id: 2,
      chromeTitle: 'MEDEVICES // STAGE 03: ISOLATION VALVES & RISER',
      tag: 'STAGE 03 OF 06 · ISOLATION',
      title: 'Main Isolation Valves & Riser',
      desc: 'Every gas service leaves the plant room through its own lockable main line isolation valve before entering the fire-stopped vertical riser shaft. Click any green valve to test isolation live.',
      viewBox: [425, 365, 290, 225],
      exteriorMode: 'hidden',
      showDropPulse: false,
      specs: [
        ['Plant Valves', '6× Lockable Ball Valves'],
        ['Riser Protection', 'Fire-Stopped Core Shaft'],
        ['Services', 'O₂·MA4·SA7·VAC·AGSS·CO₂'],
        ['Monitoring', 'Master Alarm Panel']
      ]
    },
    {
      id: 3,
      chromeTitle: 'MEDEVICES // STAGE 04: FLOOR HEADER SPLIT',
      tag: 'STAGE 04 OF 06 · DISTRIBUTION',
      title: 'Vertical Riser → Floor Header',
      desc: 'Ascending pipes split horizontally across every clinical ceiling void. On Level 2, lines pass through an Area Valve Service Unit (AVSU) with gas-specific NIST emergency backup ports.',
      viewBox: [528, 180, 415, 195],
      exteriorMode: 'hidden',
      showDropPulse: false,
      specs: [
        ['Header Zoning', 'Per-Floor Ceiling Void'],
        ['Control Unit', 'Level 2 AVSU + NIST Port'],
        ['Line Alarms', 'Area Pressure Switches'],
        ['Colour Marking', 'BS 1710 Every ≤ 3 m']
      ]
    },
    {
      id: 4,
      chromeTitle: 'MEDEVICES // STAGE 05: ROOM DROP (15 / 12 MM)',
      tag: 'STAGE 05 OF 06 · FINAL DROPS',
      title: 'Room Drop: 15 mm & 12 mm Pipes',
      desc: 'Vertical copper drops descend from the ceiling header directly into bedhead trunking: Ø15 mm yellow for Medical Vacuum suction, and Ø12 mm for Oxygen (400 kPa) and Medical Air (400 kPa).',
      viewBox: [722, 206, 416, 134],
      exteriorMode: 'hidden',
      showDropPulse: true,
      specs: [
        ['Vacuum (VAC) Drop', '15 mm · −60 kPa'],
        ['Oxygen (O₂) Drop', '12 mm · 400 kPa'],
        ['Medical Air (MA4)', '12 mm · 400 kPa'],
        ['OT Scavenging', '22 mm · Level 1 OT']
      ]
    },
    {
      id: 5,
      chromeTitle: 'MEDEVICES // STAGE 06: FULL LIVE SYSTEM',
      tag: 'STAGE 06 OF 06 · LIVE CONTROL',
      title: 'Full Hospital Live System',
      desc: 'View all floors, plant equipment, and real-direction gas flows together. O₂, MA4, SA7, and CO₂ push outward to rooms, while VAC suction and AGSS exhaust return to the plant and roof discharge.',
      viewBox: [0, 0, 1200, 680],
      exteriorMode: 'hidden',
      showDropPulse: false,
      specs: [
        ['Supply Gases', 'O₂ · MA4 · SA7 · CO₂ ↑'],
        ['Return Lines', 'VAC & AGSS ↓ Plant'],
        ['Test Mode', 'Click Any Valve to Isolate'],
        ['Filter Mode', 'Spotlight Single Gas Line']
      ]
    }
  ];

  var svg = document.getElementById('mgpsSvg');
  var exteriorLayer = document.getElementById('exteriorLayer');
  var plantPhotoOverlay = document.getElementById('plantPhotoOverlay');
  var viewportTitle = document.getElementById('viewportTitle');
  var inspTag = document.getElementById('inspTag');
  var inspTitle = document.getElementById('inspTitle');
  var inspDesc = document.getElementById('inspDesc');
  var inspSpecs = document.getElementById('inspSpecs');
  var dropCallouts = document.getElementById('dropCallouts');
  var btnAutoTour = document.getElementById('btnAutoTour');
  var btnToggleExterior = document.getElementById('btnToggleExterior');
  var btnTogglePlantPhoto = document.getElementById('btnTogglePlantPhoto');
  var btnClosePlantPhoto = document.getElementById('btnClosePlantPhoto');

  var currentStage = 0;
  var currentViewBox = [0, 0, 1200, 680];
  var animFrame = null;
  var autoTourTimer = null;
  var isExteriorForced = false;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function animateViewBox(target, duration) {
    if (animFrame) cancelAnimationFrame(animFrame);
    var start = currentViewBox.slice();
    var startTime = performance.now();

    function step(now) {
      var elapsed = now - startTime;
      var t = Math.min(1, elapsed / duration);
      var k = easeInOutCubic(t);

      currentViewBox = [
        start[0] + (target[0] - start[0]) * k,
        start[1] + (target[1] - start[1]) * k,
        start[2] + (target[2] - start[2]) * k,
        start[3] + (target[3] - start[3]) * k
      ];

      svg.setAttribute(
        'viewBox',
        currentViewBox.map(function (v) { return v.toFixed(2); }).join(' ')
      );

      if (t < 1) {
        animFrame = requestAnimationFrame(step);
      } else {
        animFrame = null;
      }
    }

    animFrame = requestAnimationFrame(step);
  }

  function setExteriorVisual(mode) {
    exteriorLayer.classList.remove('visible', 'fading-in-xray');
    if (mode === 'full') {
      exteriorLayer.classList.add('visible');
    } else if (mode === 'xray') {
      exteriorLayer.classList.add('fading-in-xray');
    }
  }

  function goToStage(index, userTriggered) {
    if (index < 0) index = STAGES.length - 1;
    if (index >= STAGES.length) index = 0;
    currentStage = index;

    if (userTriggered) stopAutoTour();

    plantPhotoOverlay.classList.remove('visible');
    btnTogglePlantPhoto.classList.remove('active');

    var st = STAGES[index];

    var stepBtns = document.querySelectorAll('.stage-btn');
    for (var i = 0; i < stepBtns.length; i++) {
      var active = i === index;
      stepBtns[i].classList.toggle('active', active);
      stepBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }

    viewportTitle.textContent = st.chromeTitle;
    inspTag.textContent = st.tag;
    inspTitle.textContent = st.title;
    inspDesc.textContent = st.desc;

    inspSpecs.innerHTML = st.specs
      .map(function (pair) {
        return '<li><span>' + pair[0] + '</span><strong>' + pair[1] + '</strong></li>';
      })
      .join('');

    var rings = dropCallouts.querySelectorAll('.pulse-ring');
    for (var r = 0; r < rings.length; r++) {
      rings[r].style.opacity = st.showDropPulse ? '0.9' : '0.3';
    }

    if (isExteriorForced && index === 0) {
      setExteriorVisual('full');
    } else {
      setExteriorVisual(st.exteriorMode);
      btnToggleExterior.classList.toggle('active', st.exteriorMode === 'xray');
    }

    animateViewBox(st.viewBox, 950);
  }

  document.getElementById('stageStepper').addEventListener('click', function (e) {
    var btn = e.target.closest('.stage-btn');
    if (!btn) return;
    isExteriorForced = false;
    goToStage(Number(btn.getAttribute('data-stage')), true);
  });

  document.getElementById('btnPrevStage').addEventListener('click', function () {
    isExteriorForced = false;
    goToStage(currentStage - 1, true);
  });

  document.getElementById('btnNextStage').addEventListener('click', function () {
    isExteriorForced = false;
    goToStage(currentStage + 1, true);
  });

  var jumpLinks = document.querySelectorAll('[data-jump-stage]');
  for (var j = 0; j < jumpLinks.length; j++) {
    jumpLinks[j].addEventListener('click', function () {
      var st = Number(this.getAttribute('data-jump-stage'));
      isExteriorForced = false;
      goToStage(st, true);
    });
  }

  /* Auto Guided Tour */
  function stopAutoTour() {
    if (autoTourTimer) {
      clearInterval(autoTourTimer);
      autoTourTimer = null;
    }
    btnAutoTour.classList.remove('active');
    btnAutoTour.innerHTML = '&#9654; Auto Tour';
  }

  function startAutoTour() {
    stopAutoTour();
    isExteriorForced = false;
    btnAutoTour.classList.add('active');
    btnAutoTour.innerHTML = '&#9646;&#9646; Pause Tour';

    goToStage(0, false);
    autoTourTimer = setInterval(function () {
      goToStage((currentStage + 1) % STAGES.length, false);
    }, 3800);
  }

  btnAutoTour.addEventListener('click', function () {
    if (autoTourTimer) {
      stopAutoTour();
    } else {
      startAutoTour();
    }
  });

  btnToggleExterior.addEventListener('click', function () {
    var active = btnToggleExterior.classList.toggle('active');
    isExteriorForced = active;
    if (active) {
      if (currentStage !== 0) goToStage(0, true);
      setExteriorVisual('full');
    } else {
      setExteriorVisual('hidden');
    }
  });

  btnTogglePlantPhoto.addEventListener('click', function () {
    stopAutoTour();
    var show = !plantPhotoOverlay.classList.contains('visible');
    plantPhotoOverlay.classList.toggle('visible', show);
    btnTogglePlantPhoto.classList.toggle('active', show);
  });

  btnClosePlantPhoto.addEventListener('click', function () {
    plantPhotoOverlay.classList.remove('visible');
    btnTogglePlantPhoto.classList.remove('active');
  });

  function enterCutawayAndZoom(autoPlay) {
    var target = document.getElementById('cutaway');
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () {
      if (autoPlay) {
        startAutoTour();
      } else {
        goToStage(1, true);
      }
    }, 450);
  }

  document.getElementById('heroEnterCutaway').addEventListener('click', function (e) {
    e.preventDefault();
    enterCutawayAndZoom(false);
  });
  document.getElementById('heroCardEnterBtn').addEventListener('click', function () {
    enterCutawayAndZoom(false);
  });
  document.getElementById('heroStartTour').addEventListener('click', function () {
    enterCutawayAndZoom(true);
  });
  document.getElementById('navTourBtn').addEventListener('click', function (e) {
    e.preventDefault();
    enterCutawayAndZoom(true);
  });

  /* --------------------------------------------------------------------------
     2. Gas Service Spotlight Filter
     -------------------------------------------------------------------------- */
  var filterChips = document.querySelectorAll('.filter-chip');
  var gasGroups = document.querySelectorAll('.gas-group');

  for (var fc = 0; fc < filterChips.length; fc++) {
    filterChips[fc].addEventListener('click', function () {
      var selected = this.getAttribute('data-gas');
      for (var k = 0; k < filterChips.length; k++) {
        filterChips[k].classList.toggle('active', filterChips[k] === this);
      }
      for (var g = 0; g < gasGroups.length; g++) {
        var grpGas = gasGroups[g].getAttribute('data-gas');
        gasGroups[g].classList.toggle('gas-dimmed', selected !== 'all' && grpGas !== selected);
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. Interactive Isolation Valves & Live Alarm Simulation
     -------------------------------------------------------------------------- */
  var valveState = {
    o2: true,
    ma: true,
    sa7: true,
    vac: true,
    agss: true,
    co2: true,
    avsu2: true
  };

  function syncValveUI() {
    var closedList = [];
    Object.keys(valveState).forEach(function (key) {
      var isOpen = valveState[key];
      if (!isOpen) closedList.push(key.toUpperCase());

      var svgNode = document.getElementById('svg-valve-' + key);
      if (svgNode) svgNode.classList.toggle('closed', !isOpen);

      var row = document.querySelector('.valve-row[data-valve="' + key + '"]');
      if (row) {
        row.classList.toggle('closed', !isOpen);
        var stateEl = row.querySelector('.v-state');
        if (stateEl) stateEl.textContent = isOpen ? 'OPEN' : 'SHUT';
      }
    });

    document.getElementById('branch-o2-main').classList.toggle('gas-branch-isolated', !valveState.o2);
    document.getElementById('branch-ma-main').classList.toggle('gas-branch-isolated', !valveState.ma);
    document.getElementById('branch-sa7-main').classList.toggle('gas-branch-isolated', !valveState.sa7);
    document.getElementById('branch-vac-main').classList.toggle('gas-branch-isolated', !valveState.vac);
    document.getElementById('branch-agss-main').classList.toggle('gas-branch-isolated', !valveState.agss);
    document.getElementById('branch-co2-main').classList.toggle('gas-branch-isolated', !valveState.co2);

    var airFans = [document.getElementById('airFan1'), document.getElementById('airFan2')];
    var vacFans = [document.getElementById('vacFan1'), document.getElementById('vacFan2')];
    var agssFans = [document.getElementById('agssFan1'), document.getElementById('agssFan2')];

    airFans.forEach(function (el) { if (el) el.classList.toggle('spin-paused', !valveState.ma && !valveState.sa7); });
    vacFans.forEach(function (el) { if (el) el.classList.toggle('spin-paused', !valveState.vac); });
    agssFans.forEach(function (el) { if (el) el.classList.toggle('spin-paused', !valveState.agss); });

    var f2Isolated = !valveState.avsu2;
    document.getElementById('branch-o2-f2').classList.toggle('gas-branch-isolated', f2Isolated);
    document.getElementById('branch-ma-f2').classList.toggle('gas-branch-isolated', f2Isolated);
    document.getElementById('branch-vac-f2').classList.toggle('gas-branch-isolated', f2Isolated);

    var f2Led = document.getElementById('f2AlarmLed');
    var svgAlarmBanner = document.getElementById('svgAlarmBanner');
    var f2Alert = f2Isolated || !valveState.o2 || !valveState.ma || !valveState.vac;
    if (f2Led) {
      f2Led.setAttribute('fill', f2Alert ? '#dc2626' : '#16a34a');
      f2Led.classList.toggle('alarm-blink', f2Alert);
    }
    if (svgAlarmBanner) {
      svgAlarmBanner.setAttribute('opacity', f2Alert ? '1' : '0');
    }

    var hasAlarm = closedList.length > 0;
    var alarmBadge = document.getElementById('alarmBadge');
    var masterLed = document.getElementById('masterAlarmLed');
    var masterText = document.getElementById('masterAlarmText');

    if (alarmBadge) {
      alarmBadge.classList.toggle('alert', hasAlarm);
      alarmBadge.textContent = hasAlarm
        ? closedList.length + ' VALVE' + (closedList.length > 1 ? 'S' : '') + ' ISOLATED'
        : 'SYSTEM NORMAL';
    }
    if (masterLed) {
      masterLed.setAttribute('fill', hasAlarm ? '#dc2626' : '#16a34a');
      masterLed.classList.toggle('alarm-blink', hasAlarm);
    }
    if (masterText) {
      masterText.textContent = hasAlarm ? 'ALARM' : 'NORMAL';
      masterText.setAttribute('fill', hasAlarm ? '#dc2626' : '#15803d');
    }
  }

  function toggleValve(key) {
    if (!(key in valveState)) return;
    valveState[key] = !valveState[key];
    syncValveUI();
  }

  var svgValves = document.querySelectorAll('.valve-node');
  for (var v = 0; v < svgValves.length; v++) {
    svgValves[v].addEventListener('click', function () {
      toggleValve(this.getAttribute('data-valve'));
    });
    svgValves[v].addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleValve(this.getAttribute('data-valve'));
      }
    });
  }

  document.getElementById('valveList').addEventListener('click', function (e) {
    var row = e.target.closest('.valve-row');
    if (!row) return;
    toggleValve(row.getAttribute('data-valve'));
  });

  document.getElementById('btnResetValves').addEventListener('click', function () {
    Object.keys(valveState).forEach(function (k) { valveState[k] = true; });
    syncValveUI();
  });

  /* --------------------------------------------------------------------------
     4. HTM 02-01 Part A / Part B Tab Switcher
     -------------------------------------------------------------------------- */
  var tabBtns = document.querySelectorAll('.tab-btn');
  var tabPanels = document.querySelectorAll('.tab-panel');
  for (var tb = 0; tb < tabBtns.length; tb++) {
    tabBtns[tb].addEventListener('click', function () {
      var targetId = 'tab-' + this.getAttribute('data-tab');
      for (var i = 0; i < tabBtns.length; i++) {
        var active = tabBtns[i] === this;
        tabBtns[i].classList.toggle('active', active);
        tabBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      for (var p = 0; p < tabPanels.length; p++) {
        tabPanels[p].classList.toggle('active', tabPanels[p].id === targetId);
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. Approx Hospital Gas Flow Tabs (50 / 150 / 300 / 500 / 1000 Bedded)
        Final approx LPM values only — zero individual breakdown shown.
     -------------------------------------------------------------------------- */
  var APPROX_SERVICES = [
    { id: 'o2', short: 'Oxygen (O₂)', swatch: 'swatch-o2', accent: '#475569', meta: '4 bar · 12 mm Drop' },
    { id: 'ma', short: 'Medical Air', swatch: 'swatch-ma', accent: '#0f172a', meta: '4 bar · 12 mm Drop' },
    { id: 'sa7', short: 'Surgical Air', swatch: 'swatch-sa7', accent: '#0284c7', meta: '7 bar · OT / CSSD' },
    { id: 'vac', short: 'Vacuum (VAC)', swatch: 'swatch-vac', accent: '#eab308', meta: '−60 kPa · 15 mm Drop' },
    { id: 'ent', short: 'Entonox', swatch: 'swatch-o2', accent: '#0a1f44', meta: '4 bar · Manifold' },
    { id: 'agss', short: 'AGSS', swatch: 'swatch-agss', accent: '#7e22ce', meta: 'Active Blower · OT' },
    { id: 'co2', short: 'CO₂ Manifold', swatch: 'swatch-co2', accent: '#64748b', meta: '4 bar · OT Lap' }
  ];

  var APPROX_FLOWS = {
    '50':   { o2: 472,  ma: 468,  sa7: 985,  vac: 760,   ent: 550, agss: 260,  co2: 25 },
    '150':  { o2: 1401, ma: 1286, sa7: 1090, vac: 1994,  ent: 562, agss: 780,  co2: 35 },
    '300':  { o2: 2754, ma: 2496, sa7: 1415, vac: 3880,  ent: 586, agss: 1560, co2: 55 },
    '500':  { o2: 4640, ma: 3892, sa7: 1690, vac: 6308,  ent: 610, agss: 2340, co2: 75 },
    '1000': { o2: 9434, ma: 7536, sa7: 2140, vac: 12224, ent: 658, agss: 4160, co2: 115 }
  };

  var estSummaryGrid = document.getElementById('estSummaryGrid');
  var approxBedTabs = document.getElementById('approxBedTabs');

  function renderApproxFlows(bedsKey) {
    if (!estSummaryGrid) return;
    var vals = APPROX_FLOWS[bedsKey] || APPROX_FLOWS['150'];
    estSummaryGrid.innerHTML = APPROX_SERVICES.map(function (svc) {
      return (
        '<div class="est-sum-card" style="border-top-color:' + svc.accent + ';">' +
          '<div class="est-sum-head">' +
            '<span>' + svc.short + '</span>' +
            '<span class="gas-swatch ' + svc.swatch + '" style="width:10px;height:10px;border-radius:3px;"></span>' +
          '</div>' +
          '<div class="est-sum-val">' + vals[svc.id].toLocaleString() + '<small>LPM</small></div>' +
          '<div class="est-sum-pipe">' + svc.meta + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderEstimator() {
    renderApproxFlows('150');
  }

  if (approxBedTabs) {
    approxBedTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-beds]');
      if (!btn) return;
      var btns = approxBedTabs.querySelectorAll('[data-beds]');
      for (var i = 0; i < btns.length; i++) {
        var active = btns[i] === btn;
        btns[i].classList.toggle('active', active);
        btns[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      renderApproxFlows(btn.getAttribute('data-beds'));
    });
  }

  /* --------------------------------------------------------------------------
     6. Header Scroll State, Mobile Nav, Inquiry Form & Init
     -------------------------------------------------------------------------- */
  var header = document.getElementById('siteHeader');
  window.addEventListener('scroll', function () {
    header.classList.toggle('scrolled', window.scrollY > 36);
  }, { passive: true });

  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  navToggle.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', function (e) {
    var tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight') {
      isExteriorForced = false;
      goToStage(currentStage + 1, true);
    } else if (e.key === 'ArrowLeft') {
      isExteriorForced = false;
      goToStage(currentStage - 1, true);
    }
  });

  var inquiryForm = document.getElementById('inquiryForm');
  var formSuccess = document.getElementById('formSuccess');
  var mgpsSubmitBtn = document.getElementById('mgpsSubmitBtn');
  if (inquiryForm) {
    inquiryForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var origText = mgpsSubmitBtn ? mgpsSubmitBtn.textContent : 'Submit';
      if (mgpsSubmitBtn) { mgpsSubmitBtn.disabled = true; mgpsSubmitBtn.textContent = 'Sending...'; }
      var payload = {};
      var fd = new FormData(inquiryForm);
      fd.forEach(function (v, k) { payload[k] = v; });
      fetch('https://formsubmit.co/ajax/medevices2018@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('Network response was not ok');
        formSuccess.innerHTML = '<strong>Inquiry sent!</strong> Thank you — your MGPS request has been submitted to <strong>medevices2018@gmail.com</strong>.';
        formSuccess.classList.add('visible');
        inquiryForm.reset();
        formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }).catch(function () {
        var subject = encodeURIComponent('MeDevices MGPS Inquiry: ' + (payload['Hospital / Organization'] || 'New Project'));
        var body = encodeURIComponent(
          'Name: ' + (payload['Full Name'] || '') + '\n' +
          'Hospital: ' + (payload['Hospital / Organization'] || '') + '\n' +
          'Email: ' + (payload['Work Email'] || '') + '\n' +
          'Beds: ' + (payload['Total Bed Capacity'] || '') + '\n' +
          'Scope: ' + (payload['Project Scope'] || '') + '\n\n' +
          (payload['Notes / Gas Requirements'] || '')
        );
        formSuccess.innerHTML = '<strong>Could not send automatically.</strong> <a href="mailto:medevices2018@gmail.com?subject=' + subject + '&body=' + body + '" style="text-decoration:underline;font-weight:700;">Click here to email medevices2018@gmail.com directly</a>.';
        formSuccess.classList.add('visible');
      }).then(function () {
        if (mgpsSubmitBtn) { mgpsSubmitBtn.disabled = false; mgpsSubmitBtn.textContent = origText; }
      });
    });
  }

  goToStage(0, false);
  syncValveUI();
  renderEstimator();
})();
