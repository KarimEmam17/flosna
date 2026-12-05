/* Flosna — UI styles grouped like uistyleguide.com (10 categories).
   Each style is a skin (colours, type, shape) plus a "kit": how the app itself behaves and is laid out —
   density (d), motion (m), visual effects (fx), number format (n) and the home-screen widgets (w). */
(function (root) {
  'use strict';
  var SANS = "system-ui,-apple-system,Roboto,'Segoe UI',sans-serif",
    SERIF = "'Noto Serif',Georgia,'Times New Roman',serif",
    MONO = "'Roboto Mono','Courier New',monospace",
    CASUAL = "casual,'Comic Sans MS','Comic Neue',cursive",
    COND = "sans-serif-condensed,'Arial Narrow',Roboto,sans-serif";
  var T = root.THEMES || [];
  var CATS = ['Modern SaaS', 'Retro & Nostalgia', 'Gaming & Entertainment', 'Accessibility & Ethical', 'Experimental & Artistic',
    'Nature & Organic', 'Motion & Interactive', 'Futuristic & Tech', 'Landing Page Styles', 'BI & Analytics', 'Art & Culture'];

  function first(s) { var m = /#[0-9a-f]{3,6}/i.exec(s || ''); return m ? m[0] : '#888'; }
  function S(id, name, cat, desc, o) {
    o.id = id; o.name = name; o.cat = cat; o.desc = desc;
    o.r = o.r == null ? 14 : o.r;
    o.panel = o.panel || (o.dark ? 'rgba(255,255,255,.06)' : '#ffffff');
    o.border = o.border || (o.dark ? '1px solid rgba(255,255,255,.1)' : '1px solid rgba(0,0,0,.08)');
    o.text = o.text || (o.dark ? '#f4f6fb' : '#15171c');
    o.muted = o.muted || (o.dark ? '#98a1b3' : '#6b7280');
    o.sw = o.sw || [first(o.bg), o.accent, o.text];
    o.k = o.k || {};
    T.push(o);
  }
  // existing styles that belong to a category on the guide
  var MAP = { glass: ['Modern SaaS', 'Frosted panels over bright colour'], aurora: ['Modern SaaS', 'Flowing gradients'], bento: ['Modern SaaS', 'Modular cards', { w: ['kpi'], l: 'bento' }],
    y2k: ['Retro & Nostalgia', 'Chrome and bubblegum'], vaporwave: ['Retro & Nostalgia', 'Sunset gradients'], pixel: ['Retro & Nostalgia', '8-bit look', { m: 'none' }],
    brutalism: ['Experimental & Artistic', 'Raw and bordered'], neobrutal: ['Experimental & Artistic', 'Bright colours, bold shadows', { m: 'bouncy' }], memphis: ['Experimental & Artistic', 'Clashing shapes'],
    cybercore: ['Gaming & Entertainment', 'Neon terminal', { fx: 'scan' }], synthwave: ['Retro & Nostalgia', 'Neon synthwave', { fx: 'scan' }] };
  T.forEach(function (t) { var m = MAP[t.id]; if (m) { t.cat = m[0]; t.desc = m[1]; t.k = m[2] || {}; } else { t.cat = 'Art & Culture'; t.k = t.k || {}; } });

  // ---- 01 Modern SaaS ----
  S('swiss', 'Minimalism & Swiss Style', 'Modern SaaS', 'Grid of key numbers, lots of white space', { bg: '#fafafa', border: '1px solid #e5e5e5', text: '#111', muted: '#6b6b6b', accent: '#e30613', r: 2, shadow: 'none', extra: '.section-title{font-weight:800;letter-spacing:.6px}', k: { w: ['kpi'], m: 'micro' } });
  S('neumorph', 'Neumorphism', 'Modern SaaS', 'Soft extruded panels', { bg: '#e6e9ef', panel: '#e6e9ef', border: '1px solid transparent', text: '#3a4256', muted: '#7c8598', accent: '#6c7ae0', r: 18, shadow: '8px 8px 16px #c5c9d1,-8px -8px 16px #ffffff', btnShadow: '4px 4px 10px #c5c9d1,-4px -4px 10px #fff', k: { m: 'micro' } });
  S('vibrant', 'Vibrant & Block-based', 'Modern SaaS', 'Bold colour blocks for each number', { bg: '#fdf6ec', border: '0 solid transparent', text: '#1b1b1f', muted: '#5d5d66', accent: '#3b5bfd', r: 14, shadow: 'none',
    extra: '.hero{background:#ff5a36 !important;color:#fff}.hero .label,.hero .sub{color:rgba(255,255,255,.85)}.kt:nth-child(4n+1){background:#ffd23f !important}.kt:nth-child(4n+2){background:#3bceac !important}.kt:nth-child(4n+3){background:#3b5bfd !important;color:#fff}.kt:nth-child(4n+3) .l{color:rgba(255,255,255,.8)}.kt:nth-child(4n){background:#ee4266 !important;color:#fff}.kt:nth-child(4n) .l{color:rgba(255,255,255,.8)}', k: { w: ['kpi'], m: 'micro' } });
  S('oled', 'Dark Mode (OLED)', 'Modern SaaS', 'True black, saves battery', { dark: 1, bg: '#000000', panel: '#0a0a0a', border: '1px solid #1f1f1f', text: '#ffffff', muted: '#8a8a8a', accent: '#00e5ff', r: 16, shadow: 'none' });
  S('clay', 'Claymorphism', 'Modern SaaS', 'Chunky, puffy and bouncy', { bg: '#f3e9ff', border: '3px solid #ffffff', text: '#3b2a5a', muted: '#8a78a8', accent: '#ff7eb6', r: 28, shadow: 'inset -6px -6px 12px rgba(160,120,220,.18),0 12px 24px rgba(140,100,220,.25)', btnShadow: 'inset -3px -3px 6px rgba(0,0,0,.12),0 6px 12px rgba(255,126,182,.4)', k: { m: 'bouncy' } });
  S('flat', 'Flat Design', 'Modern SaaS', 'Plain 2D shapes, no shadows', { bg: '#ecf0f1', border: '0 solid transparent', text: '#2c3e50', muted: '#7f8c8d', accent: '#e67e22', r: 4, shadow: 'none', extra: '.hero{background:#3498db !important;color:#fff}.hero .label,.hero .sub{color:rgba(255,255,255,.85)}' });
  S('softui', 'Soft UI Evolution', 'Modern SaaS', 'Soft look with clearer contrast', { bg: '#f0f2f7', panel: '#f7f8fb', border: '1px solid #e3e6ee', text: '#1f2433', muted: '#5b6375', accent: '#4f6bed', r: 16, shadow: '6px 6px 14px rgba(170,180,200,.35),-6px -6px 14px #fff', k: { m: 'micro' } });
  S('dimensional', 'Dimensional Layering', 'Modern SaaS', 'Stacked paper with depth', { bg: '#eef1f6', border: '1px solid #dfe3ea', text: '#18213a', muted: '#67708a', accent: '#5a4ff3', r: 14, shadow: '0 2px 4px rgba(0,0,0,.05),0 12px 24px rgba(20,40,80,.12),0 24px 48px rgba(20,40,80,.08)', extra: '.hero{box-shadow:0 30px 60px rgba(20,40,80,.18),8px 8px 0 #dcd8ff !important}' });
  S('swiss2', 'Swiss Modernism 2.0', 'Modern SaaS', 'Strict grid with a figures table', { bg: '#f5f5f0', border: '1px solid #111111', text: '#111111', muted: '#555555', accent: '#0047ff', r: 0, shadow: 'none', extra: '.section-title{border-top:2px solid #111;padding-top:6px;font-weight:800}', k: { w: ['kpi', 'table'], d: 'compact' } });
  S('bentogrid', 'Bento Grids', 'Modern SaaS', 'Mixed-size cards with an accent tile', { bg: '#f4f4f6', border: '0 solid transparent', text: '#16161a', muted: '#6e6e78', accent: '#ff6a3d', r: 22, shadow: '0 4px 14px rgba(0,0,0,.06)', extra: '.kt:first-child{background:#ff6a3d !important;color:#fff}.kt:first-child .l{color:rgba(255,255,255,.85)}', k: { w: ['kpi', 'bars'], l: 'bento' } });
  S('editorial', 'Editorial Grid / Magazine', 'Modern SaaS', 'Reads your month like a magazine', { bg: '#f7f3ec', panel: '#fffdf8', border: '1px solid #d9d0c0', text: '#1a1714', muted: '#6e665b', accent: '#b3261e', font: SERIF, hfont: SERIF, r: 0, shadow: 'none',
    extra: 'header h1{font-style:italic;font-size:26px}.section-title{font-style:italic;text-transform:none;font-size:18px;letter-spacing:0;border-bottom:1px solid #1a1714;padding-bottom:4px}.story p:first-child::first-letter{float:left;font-size:44px;line-height:.9;padding:4px 6px 0 0;color:#b3261e}', k: { w: ['story'] } });

  // ---- 02 Retro & Nostalgia ----
  S('retrofut', 'Retro-Futurism', 'Retro & Nostalgia', 'Neon synthwave with CRT lines', { dark: 1, bg: 'linear-gradient(transparent 60%,rgba(255,62,201,.25)),repeating-linear-gradient(90deg,rgba(255,62,201,.18) 0 1px,transparent 1px 40px),linear-gradient(180deg,#120024,#2a0040 70%,#120024)', panel: 'rgba(30,0,50,.75)', border: '1px solid #ff3ec9', text: '#ffe9ff', muted: '#c79bd8', accent: '#ff3ec9', hfont: COND, r: 10, extra: 'header h1{color:#5ef2ff;text-shadow:0 0 10px #5ef2ff}', k: { fx: 'scan' } });
  S('skeuo', 'Skeuomorphism', 'Retro & Nostalgia', 'Leather, wood and real buttons', { dark: 1, bg: 'repeating-linear-gradient(45deg,rgba(0,0,0,.05) 0 2px,transparent 2px 5px),linear-gradient(180deg,#6b4423,#3e2512)', panel: 'linear-gradient(180deg,#4a3020,#2e1c10)', border: '1px solid #1d1108', text: '#f3e6cf', muted: '#c4aa86', accent: '#d9a441', onAccent: '#2a1606', r: 12,
    shadow: 'inset 0 1px 0 rgba(255,255,255,.15),0 6px 14px rgba(0,0,0,.6)', btnShadow: 'inset 0 1px 0 rgba(255,255,255,.5),0 2px 3px rgba(0,0,0,.5)', extra: '.btn{background:linear-gradient(180deg,#e8b85a,#b8862b) !important}.section-title{text-shadow:0 1px 0 rgba(0,0,0,.6)}' });
  S('vintagefilm', 'Vintage Analog / Retro Film', 'Retro & Nostalgia', 'Faded colours and film grain', { bg: 'radial-gradient(600px 400px at 90% 0%,rgba(255,170,90,.35),transparent 70%),#e9dcc3', panel: '#f3e9d6', border: '1px solid #c9b48f', text: '#3d2f22', muted: '#7d6a55', accent: '#c0632f', font: SERIF, hfont: SERIF, r: 6, k: { fx: 'grain' } });

  // ---- 03 Gaming & Entertainment ----
  S('hyperreal', '3D & Hyperrealism', 'Gaming & Entertainment', 'Deep 3D panels, tilted cards', { dark: 1, bg: 'radial-gradient(circle at 50% 0%,#2b3240,#0b0e14 70%)', panel: 'linear-gradient(160deg,#3a4252,#1c212b)', border: '1px solid rgba(255,255,255,.08)', accent: '#ffb347', r: 18,
    shadow: 'inset 0 1px 0 rgba(255,255,255,.15),0 20px 40px rgba(0,0,0,.6),0 4px 8px rgba(0,0,0,.4)', extra: '.ccard{transform:perspective(800px) rotateX(5deg);box-shadow:0 24px 40px rgba(0,0,0,.6)}', k: { m: 'micro' } });
  S('cyberpunk', 'Cyberpunk UI', 'Gaming & Entertainment', 'Neon terminal with a live feed', { dark: 1, bg: 'repeating-linear-gradient(0deg,rgba(5,217,232,.06) 0 1px,transparent 1px 28px),#0a0014', panel: 'rgba(20,0,30,.85)', border: '1px solid #ff2a6d', text: '#d1f7ff', muted: '#7ad2e0', accent: '#05d9e8', font: MONO, r: 0,
    extra: '.hero,.list,.kt{clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px))}header h1{color:#ff2a6d;text-shadow:0 0 8px #ff2a6d}', k: { fx: 'scan', w: ['feed'] } });
  S('product3d', '3D Product Preview', 'Gaming & Entertainment', 'Cards shown like products on a stand', { bg: 'radial-gradient(circle at 50% 30%,#ffffff,#dfe3ea)', text: '#111111', accent: '#111111', r: 24, shadow: '0 30px 60px rgba(30,40,60,.18)', extra: '.ccard{transform:perspective(700px) rotateY(-8deg) rotateX(6deg);transition:transform .4s;box-shadow:0 30px 40px rgba(30,40,60,.35)}.ccard:active{transform:none}', k: { m: 'micro' } });
  S('rgbsplit', 'Chromatic Aberration / RGB Split', 'Gaming & Entertainment', 'VHS colour split on numbers', { dark: 1, bg: '#0d0d0d', panel: '#151515', border: '1px solid #2a2a2a', text: '#f0f0f0', muted: '#9a9a9a', accent: '#ff0044', r: 4, k: { fx: 'rgb scan' } });

  // ---- 04 Accessibility & Ethical ----
  S('accessible', 'Accessible & Ethical', 'Accessibility & Ethical', 'Bigger text and buttons, high contrast, no motion', { bg: '#ffffff', border: '2px solid #1a1a1a', text: '#000000', muted: '#333333', accent: '#0b5cad', r: 8, shadow: 'none', extra: ':focus-visible{outline:3px solid #ffbf00 !important;outline-offset:2px}', k: { d: 'large', m: 'none' } });
  S('inclusive', 'Inclusive Design', 'Accessibility & Ethical', 'Extra large, easy for older eyes and sunlight', { bg: '#fffdf5', border: '2px solid #2b2b2b', text: '#111111', muted: '#3a3a3a', accent: '#006d3c', r: 10, shadow: 'none', k: { d: 'xl', m: 'none' } });
  S('eink', 'E-Ink / Paper', 'Accessibility & Ethical', 'Black on paper, no animation', { bg: '#f4f4f0', panel: '#f4f4f0', border: '1px solid #000000', text: '#000000', muted: '#444444', accent: '#000000', onAccent: '#ffffff', font: SERIF, hfont: SERIF, r: 0, shadow: 'none', k: { m: 'none', fx: 'paper' } });

  // ---- 05 Experimental & Artistic ----
  S('liquidglass', 'Liquid Glass', 'Experimental & Artistic', 'Glass that shimmers and moves', { dark: 1, bg: 'radial-gradient(500px 400px at 20% 10%,rgba(120,220,255,.55),transparent 70%),radial-gradient(500px 500px at 90% 60%,rgba(255,120,220,.45),transparent 70%),#0b0d1f', panel: 'rgba(255,255,255,.12)', blur: 28, border: '1px solid rgba(255,255,255,.35)', accent: '#9ef0ff', onAccent: '#04202a', r: 30,
    extra: '@keyframes lg{0%{background-position:0 0}100%{background-position:400px 0}}.hero{background:linear-gradient(120deg,rgba(255,255,255,.18),rgba(160,240,255,.12),rgba(255,160,240,.14),rgba(255,255,255,.18)) !important;background-size:400px 100% !important;animation:lg 8s linear infinite}', k: { m: 'motion' } });
  S('exmin', 'Exaggerated Minimalism', 'Experimental & Artistic', 'One huge number, nothing else', { bg: '#ffffff', border: '0 solid transparent', text: '#000000', muted: '#8a8a8a', accent: '#000000', r: 0, shadow: 'none', extra: '.big{font-size:60px !important;letter-spacing:-3px;font-weight:800}.section-title{margin-top:44px}', k: { w: ['hero1'] } });
  S('genz', 'Gen Z Chaos / Maximalism', 'Experimental & Artistic', 'Stickers, tilts and noise', { bg: 'radial-gradient(#ff3ea5 1.6px,transparent 2px) 0 0/22px 22px,#ffef5a', border: '3px solid #000000', text: '#000000', muted: '#333333', accent: '#7b2cff', font: CASUAL, r: 18, shadow: '6px 6px 0 #ff3ea5',
    extra: '.list:nth-of-type(odd){transform:rotate(-1deg)}.hero{transform:rotate(1deg)}.section-title{background:#000;color:#fff !important;display:inline-block;padding:2px 8px;transform:rotate(-2deg)}', k: { m: 'bouncy' } });
  S('antipolish', 'Anti-Polish / Raw Aesthetic', 'Experimental & Artistic', 'Hand-drawn and unfinished', { bg: 'repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0 1px,transparent 1px 26px),#efeae0', panel: '#fbf8f1', border: '2px dashed #333333', text: '#222222', muted: '#555555', accent: '#d6452f', font: CASUAL, r: 3, shadow: 'none', extra: '.hero,.list{border-radius:255px 15px 225px 15px/15px 225px 15px 255px !important}', k: { fx: 'grain' } });
  S('gradmesh', 'Gradient Mesh / Aurora Evolved', 'Experimental & Artistic', 'Holographic edges', { dark: 1, bg: 'radial-gradient(500px 400px at 0% 0%,#ff9a9e55,transparent 70%),radial-gradient(500px 400px at 100% 40%,#a1c4fd66,transparent 70%),radial-gradient(500px 400px at 30% 100%,#d4fc7944,transparent 70%),#0f0c29', panel: 'rgba(255,255,255,.08)', blur: 14, accent: '#ffd6ff', onAccent: '#2a0a33', r: 22,
    extra: '.hero{border:1.5px solid transparent !important;background:linear-gradient(#1a1640ee,#1a1640ee) padding-box,linear-gradient(120deg,#ff9a9e,#fad0c4,#a1c4fd,#c2e9fb,#d4fc79) border-box !important}' });

  // ---- 06 Nature & Organic ----
  S('biophilic', 'Organic Biophilic', 'Nature & Organic', 'Leafy greens, soft rounded shapes', { bg: 'radial-gradient(500px 300px at 100% 0%,rgba(120,170,90,.25),transparent 70%),#eef3e8', panel: '#fbfdf7', border: '1px solid #cfdcc0', text: '#24361f', muted: '#62785a', accent: '#4c8a3f', r: 26, extra: '.hero{border-radius:34px 34px 34px 8px !important}' });
  S('biomimetic', 'Biomimetic / Organic 2.0', 'Nature & Organic', 'Cells that breathe', { dark: 1, bg: 'radial-gradient(circle at 20% 20%,rgba(110,242,192,.18) 0 60px,transparent 61px),radial-gradient(circle at 80% 60%,rgba(110,242,192,.12) 0 90px,transparent 91px),#0f2420', panel: 'rgba(30,70,60,.55)', blur: 10, text: '#e4fff4', muted: '#9cc9b8', accent: '#6ef2c0', onAccent: '#052018', r: 30,
    extra: '@keyframes br{0%,100%{transform:scale(1)}50%{transform:scale(1.012)}}.hero{animation:br 5s ease-in-out infinite}', k: { m: 'motion' } });
  S('naturedist', 'Nature Distilled', 'Nature & Organic', 'Earthy, handmade warmth', { bg: '#efe6d8', panel: '#f8f2e8', border: '1px solid #d8c7ad', text: '#3b2f25', muted: '#7d6b58', accent: '#a0522d', hfont: SERIF, r: 14 });

  // ---- 07 Motion & Interactive ----
  S('motiondriven', 'Motion-Driven', 'Motion & Interactive', 'Everything slides in', { bg: '#f6f7fb', accent: '#5b5bf7', r: 18, k: { m: 'motion', w: ['bars'] } });
  S('microint', 'Micro-interactions', 'Motion & Interactive', 'Small responses to every tap', { bg: '#ffffff', accent: '#00b37e', r: 14, k: { m: 'micro' } });
  S('kinetic', 'Kinetic Typography', 'Motion & Interactive', 'Big numbers that animate in', { dark: 1, bg: '#111111', panel: '#1a1a1a', text: '#ffffff', muted: '#a0a0a0', accent: '#ffe600', onAccent: '#111', hfont: COND, r: 6,
    extra: '@keyframes kt{0%{letter-spacing:8px;opacity:0}100%{letter-spacing:-1px;opacity:1}}.big{font-size:44px !important;font-weight:900;animation:kt .7s cubic-bezier(.2,.8,.2,1)}header h1{text-transform:uppercase;font-weight:900}', k: { m: 'motion', w: ['hero1'] } });
  S('parallax', 'Parallax Storytelling', 'Motion & Interactive', 'Your month told as a story', { bg: 'linear-gradient(180deg,#ffd9a8 0%,#ff9e7a 35%,#7a5ea8 70%,#2b2350 100%)', panel: 'rgba(255,255,255,.9)', accent: '#ff7a45', r: 20, k: { m: 'motion', w: ['story', 'bars'] } });
  S('tactile', 'Tactile Digital / Deformable UI', 'Motion & Interactive', 'Squishy panels that bounce', { bg: '#ffeef2', border: '2px solid #ffd1dc', text: '#3a1f28', muted: '#8a6370', accent: '#ff4f7b', r: 24, shadow: '0 8px 0 #ffd1dc', extra: '.list:active,.ccard:active,.hero:active,.kt:active{transform:scale(.97,.93)}', k: { m: 'bouncy' } });
  S('cursor', 'Interactive Cursor Design', 'Motion & Interactive', 'A glow follows your finger', { dark: 1, bg: '#0c0c14', panel: '#14141f', accent: '#a78bfa', r: 16, k: { m: 'micro', fx: 'touch' } });

  // ---- 08 Futuristic & Tech ----
  S('zero', 'Zero Interface', 'Futuristic & Tech', 'Almost no chrome, one number', { bg: '#fafafa', panel: 'transparent', border: '0 solid transparent', text: '#111111', muted: '#9a9a9a', accent: '#111111', r: 0, shadow: 'none', extra: 'header{background:transparent !important;border:0 !important}nav{box-shadow:none !important;border:0 !important;background:#fafafa !important}', k: { w: ['hero1'] } });
  S('ainative', 'AI-Native UI', 'Futuristic & Tech', 'Home talks to you, ask follow-ups', { bg: '#f7f7f5', border: '1px solid #ececea', text: '#1f1f1f', muted: '#6f6f6f', accent: '#c96442', r: 16, k: { w: ['chat'] } });
  S('hud', 'HUD / Sci-Fi FUI', 'Futuristic & Tech', 'Thin lines, readouts, live feed', { dark: 1, bg: 'repeating-linear-gradient(0deg,rgba(0,229,255,.05) 0 1px,transparent 1px 24px),repeating-linear-gradient(90deg,rgba(0,229,255,.05) 0 1px,transparent 1px 24px),#020b12', panel: 'rgba(0,30,40,.55)', border: '1px solid rgba(0,229,255,.45)', text: '#bff6ff', muted: '#5fb7c7', accent: '#00e5ff', onAccent: '#001418', font: MONO, r: 0, shadow: 'none', k: { fx: 'hud', w: ['kpi', 'feed'], d: 'compact' } });
  S('spatial', 'Spatial UI (VisionOS)', 'Futuristic & Tech', 'Floating glass panels', { dark: 1, bg: 'radial-gradient(700px 500px at 30% 20%,#c7a78a,transparent 70%),linear-gradient(180deg,#8aa1b8,#5e6b7a)', panel: 'rgba(255,255,255,.22)', blur: 30, border: '1px solid rgba(255,255,255,.4)', text: '#ffffff', muted: 'rgba(255,255,255,.78)', accent: '#ffffff', onAccent: '#111111', r: 32, shadow: '0 20px 50px rgba(0,0,0,.25)' });
  S('voice', 'Voice-First Multimodal', 'Futuristic & Tech', 'Listening orb and spoken-style answers', { dark: 1, bg: 'radial-gradient(400px 300px at 50% 10%,rgba(124,92,255,.35),transparent 70%),#0b0b12', panel: '#14141f', accent: '#7c5cff', onAccent: '#fff', r: 20, k: { w: ['chat'], orb: 1, m: 'motion' } });

  // ---- 09 Landing Page Styles ----
  S('herocentric', 'Hero-Centric Design', 'Landing Page Styles', 'A big hero with your key number', { dark: 1, bg: 'linear-gradient(180deg,#1b1035,#3b1c6e)', panel: 'rgba(255,255,255,.08)', accent: '#ffcf4a', onAccent: '#1b1035', r: 22, extra: '.hero1{padding:34px 22px !important;min-height:200px}.hero1 .big{font-size:50px !important}', k: { w: ['hero1'] } });
  S('conversion', 'Conversion-Optimized', 'Landing Page Styles', 'Clear “pay now” buttons and deadlines', { bg: '#ffffff', accent: '#ff5a1f', r: 12, k: { w: ['cta'] } });
  S('featurerich', 'Feature-Rich Showcase', 'Landing Page Styles', 'Everything at a glance', { bg: '#f8fafc', accent: '#2563eb', r: 14, k: { w: ['kpi', 'funnel'] } });
  S('mindirect', 'Minimal & Direct', 'Landing Page Styles', 'One number, one action', { bg: '#ffffff', border: '1px solid #eeeeee', text: '#111111', accent: '#111111', r: 10, shadow: 'none', k: { w: ['hero1'] } });
  S('socialproof', 'Social Proof-Focused', 'Landing Page Styles', 'Your wins and streaks first', { bg: '#fffaf3', accent: '#f59e0b', onAccent: '#1f1300', r: 16, k: { w: ['trust'] } });
  S('interdemo', 'Interactive Product Demo', 'Landing Page Styles', 'Try “what if I spend less?”', { dark: 1, bg: '#0f172a', panel: '#16213a', accent: '#38bdf8', onAccent: '#04121c', r: 14, k: { w: ['whatif'] } });
  S('trustauth', 'Trust & Authority', 'Landing Page Styles', 'Bank-like, calm and sure', { bg: '#f5f7fa', text: '#0b2545', muted: '#4b5d75', accent: '#13315c', hfont: SERIF, r: 6, extra: 'header{background:#0b2545 !important}header h1,header .sync{color:#fff !important}', k: { w: ['trust'] } });
  S('storytelling', 'Storytelling-Driven', 'Landing Page Styles', 'This month as a short story', { bg: '#fff7ed', accent: '#ea580c', hfont: SERIF, r: 16, k: { w: ['story', 'bars'] } });

  // ---- 10 BI & Analytics ----
  var bi = function (o) { o.r = o.r == null ? 8 : o.r; o.k.n = o.k.n || 'tab'; return o; };
  S('bidense', 'Data-Dense Dashboard', 'BI & Analytics', 'KPIs, 6-month table and chart, compact', bi({ bg: '#f3f4f6', border: '1px solid #e5e7eb', text: '#111827', muted: '#6b7280', accent: '#2563eb', r: 6, shadow: 'none', k: { w: ['kpi', 'table', 'bars'], d: 'compact' } }));
  S('biheat', 'Heatmap Dashboard', 'BI & Analytics', 'Which days you spend the most', bi({ dark: 1, bg: '#0f1117', panel: '#171a23', accent: '#f97316', k: { w: ['kpi', 'heat'] } }));
  S('biexec', 'Executive Dashboard', 'BI & Analytics', 'Big numbers and trend, nothing else', bi({ bg: '#ffffff', accent: '#0f766e', k: { w: ['kpiBig', 'bars'] } }));
  S('birt', 'Real-Time Monitoring', 'BI & Analytics', 'Live feed of new charges and alerts', bi({ dark: 1, bg: '#05070d', panel: '#0c111c', border: '1px solid #1c2533', accent: '#22c55e', k: { w: ['feed', 'kpi'], n: 'mono' } }));
  S('bidrill', 'Drill-Down Analytics', 'BI & Analytics', 'Tap any number to see what is inside', bi({ bg: '#f8fafc', accent: '#7c3aed', k: { w: ['kpi', 'drill'] } }));
  S('bicompare', 'Comparative Analysis Dashboard', 'BI & Analytics', 'This month vs last month, side by side', bi({ bg: '#ffffff', accent: '#0ea5e9', k: { w: ['compare', 'bars'] } }));
  S('bipredict', 'Predictive Analytics', 'BI & Analytics', 'Month-end forecast with a range', bi({ dark: 1, bg: '#0b1020', panel: '#121a33', accent: '#a78bfa', k: { w: ['forecast', 'bars'] } }));
  S('bibehav', 'User Behavior Analytics', 'BI & Analytics', 'Where money flows and when you spend', bi({ bg: '#fafaf9', accent: '#db2777', k: { w: ['funnel', 'hours'] } }));
  S('bifin', 'Financial Dashboard', 'BI & Analytics', 'Accounting numbers, statement style', bi({ bg: '#fbfbf8', border: '1px solid #d6d3c7', text: '#1c1917', muted: '#57534e', accent: '#166534', r: 4, shadow: 'none', k: { w: ['table', 'funnel'], d: 'compact', n: 'acct' } }));
  S('bisales', 'Sales Intelligence Dashboard', 'BI & Analytics', 'Budget as a target, top shops as a leaderboard', bi({ bg: '#f5f7ff', accent: '#4f46e5', k: { w: ['quota', 'leader'] } }));

  root.THEMES = T;
  root.THEME_CATS = CATS;
})(this);
