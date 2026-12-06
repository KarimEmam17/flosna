/* Flosna — 50 design styles (+ the original console look). Each style is a small set of values turned into CSS. */
(function (root) {
  'use strict';
  var SANS = "system-ui,-apple-system,Roboto,'Segoe UI',sans-serif",
    SERIF = "'Noto Serif',Georgia,'Times New Roman',serif",
    MONO = "'Roboto Mono','Courier New',monospace",
    CURS = "cursive",
    CASUAL = "casual,'Comic Sans MS','Comic Neue',cursive",
    COND = "sans-serif-condensed,'Arial Narrow',Roboto,sans-serif",
    SMALLC = "sans-serif-smallcaps," + SANS,
    SMONO = "serif-monospace,'Courier New',monospace";

  // helpers for background patterns
  var dots = function (c, s, r) { return 'radial-gradient(' + c + ' ' + (r || 1.2) + 'px, transparent ' + ((r || 1.2) + 0.4) + 'px) 0 0/' + s + 'px ' + s + 'px'; };
  var lines = function (c, s, a) { return 'repeating-linear-gradient(' + (a || 0) + 'deg,' + c + ' 0 1px,transparent 1px ' + s + 'px)'; };

  var T = [
    { id: 'glass', name: 'Glassmorphism', base: true, sw: ['#5865f2', '#ec4899', '#14b8a6'] },
    { id: 'console', name: 'Console Night', dark: 1, sw: ['#06122b', '#3D8BFF', '#ffffff'],
      bg: 'radial-gradient(1200px 700px at 85% -10%,rgba(40,110,255,.35),transparent 60%),radial-gradient(900px 600px at -10% 30%,rgba(20,60,170,.35),transparent 60%),linear-gradient(180deg,#06122b,#030814 55%,#02040b)',
      panel: 'linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03))', border: '1px solid rgba(255,255,255,.12)', text: '#F4F7FF', muted: '#9FB0CC', accent: '#3D8BFF', r: 20, blur: 16, stars: 1, waves: 1, nav: 'bar' },

    { id: 'neoclassical', name: 'Neoclassical', sw: ['#f4f1ea', '#b08d3a', '#2c2a26'],
      bg: 'radial-gradient(800px 300px at 20% 10%,rgba(160,150,130,.18),transparent 70%),radial-gradient(600px 240px at 80% 60%,rgba(170,160,140,.15),transparent 70%),linear-gradient(180deg,#f6f3ec,#e8e3d7)',
      panel: '#fbf9f4', border: '1px solid #cdbf9b', text: '#2c2a26', muted: '#7a7263', accent: '#b08d3a', font: SERIF, hfont: SERIF, r: 6, shadow: '0 6px 20px rgba(90,80,50,.12)',
      extra: '.section-title{letter-spacing:3px}.hero{border-top:3px double #b08d3a}' },
    { id: 'baroque', name: 'Baroque', dark: 1, sw: ['#3b1d0f', '#d4a13a', '#f3e2c0'],
      bg: 'radial-gradient(900px 600px at 50% 0%,#4a2413,transparent 70%),radial-gradient(circle at 50% 100%,#1a0905,#0b0403)',
      panel: 'linear-gradient(160deg,rgba(70,32,14,.92),rgba(30,12,6,.95))', border: '2px solid #b8862b', text: '#f3e2c0', muted: '#c9ab7c', accent: '#d4a13a', font: SERIF, hfont: SERIF, r: 4, shadow: '0 12px 40px rgba(0,0,0,.7)',
      extra: '.hero{outline:1px solid rgba(212,161,58,.5);outline-offset:-8px}header h1{font-style:italic}' },
    { id: 'aurora', name: 'Aurora', dark: 1, sw: ['#0b1026', '#7cf7d4', '#b48cff'],
      bg: 'radial-gradient(700px 400px at 10% 10%,rgba(0,255,200,.35),transparent 65%),radial-gradient(700px 500px at 90% 30%,rgba(160,90,255,.45),transparent 65%),radial-gradient(600px 400px at 50% 90%,rgba(255,90,170,.3),transparent 65%),#070a1c',
      panel: 'linear-gradient(140deg,rgba(255,255,255,.14),rgba(255,255,255,.04))', border: '1px solid rgba(255,255,255,.22)', text: '#f2f6ff', muted: '#b8c4e6', accent: '#7cf7d4', onAccent: '#06202a', r: 26, blur: 24, waves: 1 },
    { id: 'ethereal', name: 'Ethereal', sw: ['#f6f3ff', '#a99be0', '#4b4a63'],
      bg: 'radial-gradient(700px 500px at 20% 10%,rgba(200,190,255,.55),transparent 70%),radial-gradient(600px 500px at 90% 70%,rgba(180,230,245,.6),transparent 70%),#f7f6fc',
      panel: 'rgba(255,255,255,.6)', border: '1px solid rgba(255,255,255,.9)', text: '#4b4a63', muted: '#8f8da8', accent: '#a99be0', hfont: SERIF, r: 24, blur: 14, shadow: '0 12px 40px rgba(150,140,200,.18)' },
    { id: 'filigree', name: 'Filigree', dark: 1, sw: ['#0e1020', '#c9a557', '#efe6cf'],
      bg: 'radial-gradient(circle at 50% 0%,#191c33,#0b0c18)', panel: '#13162a', border: '1px solid #c9a557', text: '#efe6cf', muted: '#b5a983', accent: '#c9a557', onAccent: '#1a1406', font: SERIF, hfont: SERIF, r: 2,
      extra: '.hero,.list{outline:1px solid rgba(201,165,87,.35);outline-offset:-6px}.section-title::before{content:"❦ ";color:#c9a557}' },
    { id: 'acanthus', name: 'Acanthus', sw: ['#e9e6dc', '#4f7a3a', '#c2a14a'],
      bg: 'radial-gradient(600px 300px at 0% 0%,rgba(79,122,58,.18),transparent 70%),radial-gradient(600px 300px at 100% 100%,rgba(194,161,74,.18),transparent 70%),#ebe8de',
      panel: '#f6f4ed', border: '1px solid #8aa06f', text: '#2e3a28', muted: '#6d7a63', accent: '#4f7a3a', font: SERIF, hfont: SERIF, r: 12,
      extra: '.section-title::before{content:"❧ ";color:#4f7a3a}' },
    { id: 'anthropomorphic', name: 'Anthropomorphic', sw: ['#fff6e6', '#ff7a59', '#222222'],
      bg: dots('rgba(255,122,89,.25)', 26, 3) + ',#fff6e6', panel: '#ffffff', border: '3px solid #222', text: '#222', muted: '#6a5f55', accent: '#ff7a59', font: CASUAL, hfont: CASUAL, r: 28, shadow: '0 5px 0 #222', btnShadow: '0 4px 0 #222',
      extra: '.appicon,.tile .art{border:3px solid #222 !important;box-shadow:0 4px 0 #222}header h1::after{content:" ◕‿◕"}' },
    { id: 'pixel', name: 'Pixel Art', dark: 1, sw: ['#1b1b2f', '#ffcc00', '#f8f8f2'],
      bg: lines('rgba(255,255,255,.05)', 8) + ',' + lines('rgba(255,255,255,.05)', 8, 90) + ',#1b1b2f', panel: '#2a2a4a', border: '4px solid #f8f8f2', text: '#f8f8f2', muted: '#b9b9d6', accent: '#ffcc00', onAccent: '#1b1b2f', font: MONO, hfont: MONO, r: 0, shadow: '6px 6px 0 #000', btnShadow: '4px 4px 0 #000',
      extra: '*{border-radius:0 !important}.ccard{border:4px solid #f8f8f2}header h1{text-transform:uppercase;letter-spacing:2px}' },
    { id: 'sketch', name: 'Conceptual Sketch', sw: ['#f7f5ef', '#333333', '#999999'],
      bg: lines('rgba(80,110,160,.12)', 26) + ',#f7f5ef', panel: '#fbfaf6', border: '1.5px dashed #444', text: '#222', muted: '#666', accent: '#333', font: CASUAL, hfont: CASUAL, r: 6, shadow: 'none',
      extra: '.ccard,.tile .art,.appicon{filter:grayscale(1) contrast(1.1)}.hero{transform:rotate(-.4deg)}' },
    { id: 'luxury', name: 'Luxury Typography', dark: 1, sw: ['#0b0b0b', '#c8a96a', '#f1e9d2'],
      bg: '#0b0b0b', panel: '#121212', border: '1px solid #3a3220', text: '#f1e9d2', muted: '#a39880', accent: '#c8a96a', onAccent: '#0b0b0b', font: SERIF, hfont: SERIF, r: 0, shadow: 'none',
      extra: 'header h1{text-transform:uppercase;letter-spacing:6px;font-weight:400}.section-title{letter-spacing:4px}.hero .big{letter-spacing:1px}' },
    { id: 'japandi', name: 'Japandi', sw: ['#f2eee7', '#8a6f52', '#3a362f'],
      bg: '#f2eee7', panel: '#faf8f4', border: '1px solid #e0d8cc', text: '#3a362f', muted: '#8b8377', accent: '#8a6f52', r: 8, shadow: 'none',
      extra: 'header h1{font-weight:300;letter-spacing:2px}' },
    { id: 'memphis', name: 'Memphis', sw: ['#fffdf5', '#2ec4f1', '#ff3d7f'],
      bg: dots('rgba(255,61,127,.35)', 40, 4) + ',' + lines('rgba(46,196,241,.25)', 60, 45) + ',#fffdf5', panel: '#ffffff', border: '3px solid #111', text: '#111', muted: '#555', accent: '#2ec4f1', onAccent: '#111', r: 4, shadow: '6px 6px 0 #ff3d7f', btnShadow: '4px 4px 0 #ffd400',
      extra: '.chip.on,.seg button.on{background:#ffd400 !important;color:#111 !important}' },
    { id: 'bohemian', name: 'Bohemian', dark: 1, sw: ['#2b1a24', '#d9822b', '#7b2d5b'],
      bg: 'repeating-radial-gradient(circle at 50% 30%,rgba(217,130,43,.07) 0 8px,transparent 8px 22px),radial-gradient(circle at 50% 0%,#4a2238,#21131b)', panel: 'rgba(58,35,48,.92)', border: '1px solid #c98b4a', text: '#f6e4cf', muted: '#cfae95', accent: '#d9822b', font: SERIF, hfont: SERIF, r: 16 },
    { id: 'shabby', name: 'Shabby Chic', sw: ['#fbf4f2', '#d49aa7', '#9fb8c9'],
      bg: 'radial-gradient(600px 400px at 0% 0%,rgba(212,154,167,.25),transparent 70%),radial-gradient(500px 400px at 100% 80%,rgba(159,184,201,.25),transparent 70%),#fbf4f2',
      panel: '#fffaf8', border: '1px solid #ead2d3', text: '#5b4a4f', muted: '#9a8589', accent: '#d49aa7', hfont: CURS, r: 14, shadow: '0 6px 18px rgba(212,154,167,.18)', extra: 'header h1{font-size:28px}' },
    { id: 'cottage', name: 'Farmhouse / Cottagecore', sw: ['#f5efe2', '#b4532a', '#6b8f5a'],
      bg: lines('rgba(180,83,42,.08)', 18) + ',' + lines('rgba(180,83,42,.08)', 18, 90) + ',#f5efe2', panel: '#fffdf6', border: '1px solid #c9b48f', text: '#3d3324', muted: '#7d6c55', accent: '#b4532a', font: SERIF, hfont: SERIF, r: 10 },
    { id: 'victorian', name: 'Victorian', dark: 1, sw: ['#1d0f12', '#c49a45', '#7f1d1d'],
      bg: 'repeating-linear-gradient(45deg,rgba(127,29,29,.12) 0 10px,transparent 10px 20px),radial-gradient(circle at 50% 0%,#3a1a20,#140a0c)', panel: '#2a1418', border: '2px solid #8f6b2e', text: '#f0e0c8', muted: '#c4a988', accent: '#c49a45', onAccent: '#1d0f12', font: SERIF, hfont: SERIF, r: 4 },
    { id: 'artdeco', name: 'Art Deco', dark: 1, sw: ['#0f1416', '#d4af37', '#1f5f5b'],
      bg: 'repeating-conic-gradient(from 0deg at 50% 0%,rgba(212,175,55,.10) 0 2deg,transparent 2deg 10deg),#0f1416', panel: '#141b1e', border: '1px solid #d4af37', text: '#f4ecd8', muted: '#b8ad8e', accent: '#d4af37', onAccent: '#0f1416', font: SANS, hfont: COND, r: 0,
      extra: 'header h1,.section-title{text-transform:uppercase;letter-spacing:4px}.hero{border-width:2px;border-style:double}' },
    { id: 'artnouveau', name: 'Art Nouveau', sw: ['#efe6d2', '#8d6a3f', '#7c8b5a'],
      bg: 'radial-gradient(700px 400px at 100% 0%,rgba(124,139,90,.25),transparent 70%),#efe6d2', panel: '#f8f2e3', border: '1px solid #7c8b5a', text: '#3b3a2a', muted: '#7a7556', accent: '#8d6a3f', font: SERIF, hfont: SERIF, r: 32, extra: '.list{border-radius:32px 8px 32px 8px}' },
    { id: 'mysticwest', name: 'Mystical Western', dark: 1, sw: ['#2a1d14', '#e0a458', '#7a5c8e'],
      bg: 'radial-gradient(500px 300px at 80% 0%,rgba(224,164,88,.25),transparent 70%),radial-gradient(400px 300px at 10% 90%,rgba(122,92,142,.3),transparent 70%),#22170f', panel: '#3a281b', border: '1px solid #c28a4e', text: '#f3dfc1', muted: '#c8a984', accent: '#e0a458', onAccent: '#2a1d14', font: SMONO, hfont: SMONO, r: 6,
      extra: '.section-title::before{content:"☾ "}' },
    { id: 'kitsch', name: 'Kitsch', sw: ['#ff9ad5', '#fff7a8', '#00c2a8'],
      bg: 'repeating-linear-gradient(135deg,#ff9ad5 0 22px,#ffe066 22px 44px)', panel: '#fff7a8', border: '3px solid #ff2e93', text: '#2b0040', muted: '#6b3d7a', accent: '#00c2a8', onAccent: '#2b0040', font: CASUAL, hfont: CASUAL, r: 18, shadow: '4px 4px 0 #2b0040' },
    { id: 'y2k', name: 'Y2K', sw: ['#dfe6ee', '#6a5cff', '#9fb2c8'],
      bg: 'linear-gradient(160deg,#eef3f8,#c4d0de 45%,#eef3f8 60%,#b9c6d6)', panel: 'linear-gradient(180deg,#ffffff,#d6dfea)', border: '1px solid #8fa0b5', text: '#1b2233', muted: '#5d6b80', accent: '#6a5cff', r: 22,
      shadow: 'inset 0 1px 0 #fff,0 8px 24px rgba(60,80,120,.25)', extra: 'header h1{font-family:' + MONO + ';letter-spacing:1px}.btn{background:linear-gradient(180deg,#9d93ff,#5a4bff) !important}' },
    { id: 'bauhaus', name: 'Bauhaus', sw: ['#f2efe6', '#e63946', '#1d4ed8'],
      bg: '#f2efe6', panel: '#ffffff', border: '3px solid #111', text: '#111', muted: '#555', accent: '#e63946', r: 0, shadow: 'none',
      extra: '.section-title::before{content:"";display:inline-block;width:12px;height:12px;background:#1d4ed8;border-radius:50%;margin-right:8px}.chip.on{background:#1d4ed8 !important;color:#fff !important}.hero{border-left:12px solid #ffcc00}' },
    { id: 'brutalism', name: 'Brutalism', sw: ['#ffffff', '#000000', '#888888'],
      bg: '#ffffff', panel: '#ffffff', border: '2px solid #000', text: '#000', muted: '#444', accent: '#000', onAccent: '#fff', font: MONO, hfont: MONO, r: 0, shadow: 'none', nav: 'bar',
      extra: '.ccard{border-radius:0;border:2px solid #000}.tile .art,.appicon{border-radius:0 !important}' },
    { id: 'cybercore', name: 'Cybercore', dark: 1, sw: ['#000000', '#00ff66', '#00aa44'],
      bg: lines('rgba(0,255,102,.07)', 22) + ',' + lines('rgba(0,255,102,.05)', 22, 90) + ',#000', panel: 'rgba(0,20,8,.85)', border: '1px solid #00ff66', text: '#b6ffcf', muted: '#5fd48c', accent: '#00ff66', onAccent: '#001a0a', font: MONO, hfont: MONO, r: 4, shadow: '0 0 18px rgba(0,255,102,.25)',
      extra: 'header h1,.hero .big{text-shadow:0 0 10px #00ff66}header h1::before{content:"> "}' },
    { id: 'synthwave', name: 'Synthwave', dark: 1, sw: ['#1a0033', '#ff3cac', '#00e5ff'],
      bg: 'linear-gradient(180deg,#14002b 0%,#2b0a4d 45%,#6a0f6b 70%,#ff3cac 100%)', panel: 'rgba(30,0,50,.72)', border: '1px solid #ff3cac', text: '#ffe6ff', muted: '#d6a6ff', accent: '#00e5ff', onAccent: '#14002b', r: 12, blur: 10, shadow: '0 0 24px rgba(255,60,172,.35)',
      extra: 'body::after{content:"";display:block !important;position:fixed;left:-50%;right:-50%;bottom:-10%;height:45%;opacity:.55;pointer-events:none;z-index:0;background:' + lines('rgba(0,229,255,.8)', 34) + ',' + lines('rgba(0,229,255,.8)', 34, 90) + ';transform:perspective(300px) rotateX(70deg);animation:none !important;filter:none}header h1{text-shadow:0 0 12px #ff3cac;font-style:italic}' },
    { id: 'vaporwave', name: 'Vaporwave', sw: ['#ff9ff3', '#a29bfe', '#74b9ff'],
      bg: 'linear-gradient(180deg,#ff9ff3,#a29bfe 50%,#74b9ff)', panel: 'rgba(255,255,255,.35)', border: '1px solid #fff', text: '#2d1b4e', muted: '#5a3f7d', accent: '#ff4dc4', r: 6, blur: 8, hfont: MONO,
      extra: 'header h1{letter-spacing:6px;text-transform:uppercase}.hero{box-shadow:6px 6px 0 rgba(45,27,78,.4)}' },
    { id: 'popart', name: 'Pop Art', sw: ['#ffe600', '#ff1f3d', '#1e5eff'],
      bg: dots('rgba(255,31,61,.45)', 14, 3.2) + ',#ffe600', panel: '#ffffff', border: '4px solid #000', text: '#000', muted: '#333', accent: '#ff1f3d', r: 10, shadow: '6px 6px 0 #000', btnShadow: '4px 4px 0 #000',
      extra: 'header h1{font-weight:900;font-style:italic;text-transform:uppercase}.hero .big{font-weight:900}' },
    { id: 'bento', name: 'Bento Box', sw: ['#f2f2f4', '#0a84ff', '#1c1c1e'],
      bg: '#f2f2f4', panel: '#ffffff', border: '1px solid #e5e5ea', text: '#1c1c1e', muted: '#6e6e73', accent: '#0a84ff', r: 24, shadow: '0 2px 12px rgba(0,0,0,.06)',
      extra: '.stats{gap:12px}.hero .big{font-weight:700}' },
    { id: 'graffiti', name: 'Graffiti', dark: 1, sw: ['#2b2b2b', '#39ff14', '#ff2bd6'],
      bg: dots('rgba(255,255,255,.06)', 6, 1) + ',radial-gradient(600px 300px at 80% 10%,rgba(255,43,214,.3),transparent 70%),#2b2b2b', panel: '#333333', border: '3px solid #39ff14', text: '#ffffff', muted: '#c9c9c9', accent: '#ff2bd6', font: SANS, hfont: CASUAL, r: 12, shadow: '0 0 0 3px #000',
      extra: 'header h1{font-weight:900;transform:rotate(-2deg);color:#39ff14;text-shadow:3px 3px 0 #ff2bd6}' },
    { id: 'tenebrism', name: 'Tenebrism', dark: 1, sw: ['#000000', '#c58b3c', '#e8d9c0'],
      bg: 'radial-gradient(500px 420px at 50% 0%,rgba(255,200,120,.22),transparent 70%),#000', panel: '#0d0b09', border: '1px solid #2a2219', text: '#e8d9c0', muted: '#9c8b72', accent: '#c58b3c', onAccent: '#000', font: SERIF, hfont: SERIF, r: 8, shadow: '0 20px 50px rgba(0,0,0,.9)' },
    { id: 'gothic', name: 'Gothic', dark: 1, sw: ['#120b18', '#9b4dca', '#5b2a6e'],
      bg: 'radial-gradient(400px 300px at 20% 10%,rgba(155,77,202,.3),transparent 70%),radial-gradient(400px 300px at 80% 30%,rgba(180,30,60,.22),transparent 70%),#0e0812', panel: '#1c1024', border: '1px solid #5b2a6e', text: '#e9dff0', muted: '#b29cc2', accent: '#9b4dca', font: SERIF, hfont: SERIF, r: 2,
      extra: 'header h1,.section-title{text-transform:uppercase;letter-spacing:3px}.section-title::before{content:"✝ "}' },
    { id: 'pointillism', name: 'Pointillism', sw: ['#fbf7f0', '#e07a5f', '#3d85c6'],
      bg: dots('rgba(224,122,95,.35)', 12, 2) + ',' + 'radial-gradient(rgba(61,133,198,.3) 2px,transparent 2.4px) 6px 6px/12px 12px,#fbf7f0', panel: 'rgba(255,255,255,.88)', border: '1px solid #e7dccd', text: '#3a3a3a', muted: '#777', accent: '#e07a5f', r: 16 },
    { id: 'mixedmedia', name: 'Mixed Media', sw: ['#ece6da', '#e94f37', '#1d1d1d'],
      bg: lines('rgba(0,0,0,.04)', 3, 30) + ',#ece6da', panel: '#ffffff', border: '1px solid #1d1d1d', text: '#1d1d1d', muted: '#555', accent: '#e94f37', r: 3, shadow: '3px 3px 0 #1d1d1d',
      extra: '.hero{transform:rotate(-.6deg)}.list:nth-child(odd){transform:rotate(.25deg)}header h1{font-family:' + SERIF + ';font-style:italic}' },
    { id: 'steampunk', name: 'Steampunk', dark: 1, sw: ['#24170e', '#b87333', '#c9a227'],
      bg: 'repeating-radial-gradient(circle at 90% 10%,rgba(184,115,51,.12) 0 6px,transparent 6px 18px),radial-gradient(circle at 50% 0%,#3a2516,#1a110a)', panel: '#33221a', border: '2px solid #b87333', text: '#f1dcc2', muted: '#c7a987', accent: '#c9a227', onAccent: '#24170e', font: SERIF, hfont: SERIF, r: 6, shadow: 'inset 0 0 18px rgba(0,0,0,.5),0 8px 20px rgba(0,0,0,.5)',
      extra: '.section-title::before{content:"⚙ "}' },
    { id: 'kawaii', name: 'Kawaii', sw: ['#fff0f6', '#ff8fb8', '#8be0c4'],
      bg: dots('rgba(255,143,184,.35)', 30, 3) + ',#fff0f6', panel: '#ffffff', border: '2px solid #ffc2d9', text: '#5a3d55', muted: '#a07b97', accent: '#ff8fb8', font: CASUAL, hfont: CASUAL, r: 26, shadow: '0 6px 0 #ffd6e7',
      extra: 'header h1::after{content:" ♡"}.section-title::before{content:"✿ "}' },
    { id: 'coquette', name: 'Coquette', sw: ['#fff5f7', '#e8879e', '#f6c9d3'],
      bg: 'radial-gradient(500px 300px at 50% 0%,rgba(232,135,158,.22),transparent 70%),#fff5f7', panel: '#fffafb', border: '1px solid #f6c9d3', text: '#6b4450', muted: '#a8808b', accent: '#e8879e', hfont: CURS, font: SERIF, r: 18,
      extra: '.section-title::after{content:" ♡";color:#e8879e}header h1{font-size:30px}' },
    { id: 'surrealism', name: 'Surrealism', sw: ['#87ceeb', '#6c4ab6', '#f7c59f'],
      bg: 'radial-gradient(160px 60px at 20% 18%,rgba(255,255,255,.9),transparent 70%),radial-gradient(200px 70px at 75% 35%,rgba(255,255,255,.8),transparent 70%),linear-gradient(180deg,#87ceeb,#f7c59f)',
      panel: 'rgba(255,255,255,.72)', border: '1px solid #fff', text: '#2b2440', muted: '#5b5175', accent: '#6c4ab6', font: SERIF, hfont: SERIF, r: 18, blur: 6,
      extra: '.hero{border-radius:60px 14px 60px 14px}.list{border-radius:14px 40px 14px 40px}' },
    { id: 'utilitarian', name: 'Utilitarian', sw: ['#e8e8e3', '#4a5a3a', '#222222'],
      bg: '#e8e8e3', panel: '#f4f4f0', border: '1px solid #b8b8b0', text: '#222', muted: '#5f5f58', accent: '#4a5a3a', font: MONO, hfont: MONO, r: 2, shadow: 'none', nav: 'bar' },
    { id: 'midcentury', name: 'Mid-Century', sw: ['#f4ead5', '#e07a2f', '#3a7d6e'],
      bg: 'radial-gradient(240px 120px at 85% 8%,rgba(224,122,47,.35),transparent 70%),radial-gradient(260px 140px at 10% 60%,rgba(58,125,110,.25),transparent 70%),#f4ead5', panel: '#fffaf0', border: '1px solid #d7c3a0', text: '#2f2a24', muted: '#7a6c58', accent: '#e07a2f', r: 16,
      extra: '.chip.on{background:#3a7d6e !important;color:#fff !important}' },
    { id: 'scrapbook', name: 'Scrapbook', sw: ['#e9dcc3', '#d1495b', '#00798c'],
      bg: dots('rgba(120,90,50,.12)', 5, 0.8) + ',#e9dcc3', panel: '#fffdf7', border: '0 solid transparent', text: '#3a2f25', muted: '#7a6a58', accent: '#d1495b', font: CASUAL, hfont: CASUAL, r: 4, shadow: '2px 4px 10px rgba(0,0,0,.18)',
      extra: '.hero{transform:rotate(-.8deg)}.list{transform:rotate(.3deg)}.hero::before{content:"";position:absolute;top:-10px;left:40%;width:90px;height:22px;background:rgba(0,121,140,.35);transform:rotate(-4deg)}.hero{position:relative}' },
    { id: 'frutiger', name: 'Neo Frutiger Aero', sw: ['#b6f0ff', '#12a4d9', '#7ddf64'],
      bg: 'radial-gradient(60px 60px at 15% 20%,rgba(255,255,255,.8),transparent 70%),radial-gradient(40px 40px at 80% 40%,rgba(255,255,255,.7),transparent 70%),radial-gradient(90px 90px at 60% 85%,rgba(255,255,255,.6),transparent 70%),linear-gradient(180deg,#9fe8ff,#d8fff0 70%,#a8ef9a)',
      panel: 'linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,.45))', border: '1px solid rgba(255,255,255,.95)', text: '#0d3b4c', muted: '#3f6f80', accent: '#12a4d9', r: 22, blur: 12, shadow: 'inset 0 1px 0 #fff,0 8px 24px rgba(18,164,217,.25)',
      extra: '.btn{background:linear-gradient(180deg,#6fd3ff,#0f8fd0) !important}' },
    { id: 'darkacademia', name: 'Dark Magic Academia', dark: 1, sw: ['#0d0a07', '#c9a45c', '#3b2a1a'],
      bg: 'radial-gradient(300px 260px at 85% 5%,rgba(255,190,90,.22),transparent 70%),#0d0a07', panel: '#17120c', border: '1px solid #8a6d3b', text: '#eadbbd', muted: '#a8977a', accent: '#c9a45c', onAccent: '#0d0a07', font: SERIF, hfont: SERIF, r: 4,
      extra: '.section-title::before{content:"✦ ";color:#c9a45c}header h1{font-style:italic}' },
    { id: 'lightacademia', name: 'Light Academia', sw: ['#f3ebdd', '#8b6b47', '#3e3426'],
      bg: 'radial-gradient(600px 300px at 80% 0%,rgba(255,220,160,.35),transparent 70%),#f3ebdd', panel: '#fbf6ec', border: '1px solid #d6c6a8', text: '#3e3426', muted: '#87775c', accent: '#8b6b47', font: SERIF, hfont: SERIF, r: 6 },
    { id: 'wabisabi', name: 'Wabi Sabi', sw: ['#e8e2d8', '#7b6a58', '#a89b8a'],
      bg: 'radial-gradient(500px 300px at 30% 20%,rgba(255,255,255,.5),transparent 70%),#e8e2d8', panel: '#f1ece4', border: '1px solid #cfc5b5', text: '#3b3630', muted: '#837a6f', accent: '#7b6a58', r: 18, shadow: 'none',
      extra: '.hero{border-radius:28px 12px 30px 10px}.list{border-radius:14px 26px 12px 22px}' },
    { id: 'southwest', name: 'South West / Wild West', sw: ['#f1dcc3', '#c4552b', '#2a9d8f'],
      bg: 'linear-gradient(180deg,#f6e3cc,#ebc9a4)', panel: '#fbeedd', border: '1px solid #c86b3c', text: '#3e2416', muted: '#83614b', accent: '#c4552b', font: SMONO, hfont: SMONO, r: 8,
      extra: '.chip.on{background:#2a9d8f !important;color:#fff !important}header h1{text-transform:uppercase;letter-spacing:2px}' },
    { id: 'nautical', name: 'Nautical', sw: ['#f3f6fa', '#1f3a5f', '#c0392b'],
      bg: 'repeating-linear-gradient(0deg,rgba(31,58,95,.06) 0 14px,transparent 14px 28px),#f3f6fa', panel: '#ffffff', border: '2px solid #1f3a5f', text: '#13243a', muted: '#52637a', accent: '#1f3a5f', hfont: SERIF, r: 8,
      extra: '.section-title::before{content:"⚓ ";color:#c0392b}' },
    { id: 'rebus', name: 'Rebus', sw: ['#fafafa', '#ff6b00', '#222222'],
      bg: '#fafafa', panel: '#ffffff', border: '1px solid #e6e6e6', text: '#222', muted: '#777', accent: '#ff6b00', r: 14,
      extra: '.appicon{width:44px !important;height:44px !important;font-size:16px}.section-title{font-size:14px}' },
    { id: 'modular', name: 'Modular Typography', sw: ['#f0f0f0', '#111111', '#ff3b30'],
      bg: '#f0f0f0', panel: '#ffffff', border: '0 solid transparent', text: '#111', muted: '#666', accent: '#111', onAccent: '#fff', font: SANS, hfont: COND, r: 0, shadow: 'none', nav: 'bar',
      extra: 'header h1{font-size:34px;font-weight:900;letter-spacing:-1px;text-transform:uppercase}.section-title{color:#111;font-weight:900;font-size:16px;letter-spacing:0}.hero .big{font-weight:900;letter-spacing:-1px}' },
    { id: 'neobrutal', name: 'Neo-Brutalism', sw: ['#fef6e4', '#ff90e8', '#ffc900'],
      bg: '#fef6e4', panel: '#ffffff', border: '3px solid #000', text: '#000', muted: '#333', accent: '#ff90e8', onAccent: '#000', r: 12, shadow: '5px 5px 0 #000', btnShadow: '3px 3px 0 #000',
      extra: '.chip.on{background:#ffc900 !important;color:#000 !important}.ccard{border:3px solid #000;box-shadow:5px 5px 0 #000}header h1{font-weight:900}' }
  ];

  function css(t) {
    if (t.base) return '';
    var dark = !!t.dark, text = t.text, muted = t.muted, accent = t.accent;
    var onA = t.onAccent || (dark ? '#0a0a0a' : '#ffffff');
    var r = t.r, br = Math.min(r, 14), blur = t.blur || 0;
    var bf = blur ? '-webkit-backdrop-filter:blur(' + blur + 'px) saturate(150%);backdrop-filter:blur(' + blur + 'px) saturate(150%);' : '-webkit-backdrop-filter:none;backdrop-filter:none;';
    var shadow = t.shadow != null ? t.shadow : (dark ? '0 10px 30px rgba(0,0,0,.45)' : '0 6px 20px rgba(0,0,0,.08)');
    var line = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
    var input = dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.9)';
    var font = t.font || SANS, hfont = t.hfont || font;
    var sheet = dark ? 'linear-gradient(180deg,rgba(20,20,28,.96),rgba(10,10,16,.98))' : '#ffffff';
    if (typeof t.panel === 'string' && t.panel.charAt(0) === '#' && dark) sheet = t.panel;
    var navBar = t.nav === 'bar';
    var s = '';
    s += ':root{--text:' + text + ';--muted:' + muted + ';--dim:' + muted + ';--accent:' + accent + ';--line:' + line + ';--panel:' + input + ';--panel2:' + input + '}';
    s += 'html{background:' + (dark ? '#000' : '#fff') + '}';
    s += 'body{background:' + t.bg + ' !important;background-attachment:fixed !important;color:' + text + ';font-family:' + font + '}';
    s += 'body::before{display:' + (t.stars ? 'block' : 'none') + '}body::after{display:' + (t.waves ? 'block' : 'none') + '}';
    s += 'header{background:' + (dark ? 'rgba(0,0,0,.72)' : 'rgba(255,255,255,.85)') + ';' + bf + 'border-bottom:1px solid ' + line + '}';
    s += 'header h1{font-family:' + hfont + ';color:' + text + ';font-weight:600}';
    s += '.hero,.list,.stat,.kt{background:' + t.panel + ' !important;border:' + t.border + ' !important;border-radius:' + r + 'px;box-shadow:' + shadow + ' !important;' + bf + 'color:' + text + '}';
    s += '.stat,.kt{border-radius:' + Math.min(r, 18) + 'px}';
    s += '.hero .label,.hero .sub,.stat .l,.muted,.item .s,.section-title,.datehdr{color:' + muted + '}';
    s += '.section-title{font-family:' + hfont + '}.section-title button{color:' + accent + '}';
    s += '.item{border-top-color:' + line + '}.kv,.months td{border-top-color:' + line + '}.months th{color:' + muted + '}';
    s += '.chip{background:' + input + ';border:' + t.border + ';color:' + muted + ';border-radius:' + Math.min(r, 99) + 'px;box-shadow:none;' + bf + '}';
    s += '.chip.on{background:' + accent + ';color:' + onA + ';box-shadow:none}';
    s += '.seg{background:' + input + ';border:' + t.border + ';border-radius:' + br + 'px;' + bf + '}.seg button{color:' + muted + '}.seg button.on{background:' + accent + ';color:' + onA + ';box-shadow:none;border-radius:' + Math.max(0, br - 3) + 'px}';
    s += '.btn{background:' + accent + ' !important;color:' + onA + ';border:' + (t.btnShadow ? t.border : '1px solid transparent') + ';border-radius:' + br + 'px;box-shadow:' + (t.btnShadow || 'none') + '}';
    s += '.btn.ghost{background:' + input + ' !important;color:' + text + ';border:' + t.border + '}';
    s += '.btn.danger{background:rgba(255,92,92,.16) !important;color:#d93b3b}';
    s += 'input,select,textarea{background:' + input + ';color:' + text + ';border:' + t.border + ';border-radius:' + br + 'px;font-family:' + font + ';' + bf + '}';
    s += '.iconbtn{background:' + input + ';border:' + t.border + ';color:' + text + ';border-radius:' + (r > 12 ? '50%' : br + 'px') + ';' + bf + '}';
    s += '.alybtn{border-radius:' + (r > 12 ? 99 : br) + 'px}';
    if (!dark) s += '.alybtn{color:#6b3fd0;background:rgba(140,90,255,.14);border:1px solid rgba(107,63,208,.35)}.alybtn.on{background:#8c5aff;color:#fff}';
    s += 'nav{' + (navBar ? 'margin:0;border-radius:0;' : 'margin:0 10px 10px;border-radius:' + Math.min(r + 4, 26) + 'px;') + 'background:' + (dark ? 'rgba(10,10,16,.94)' : 'rgba(255,255,255,.97)') + ';border:' + t.border + ';' + bf + 'box-shadow:' + shadow + '}';
    s += 'nav button{color:' + muted + ';font-family:' + font + '}nav button.on{color:' + text + ';text-shadow:none}nav button.on svg{color:' + accent + ';filter:none}nav button.on::after{background:' + accent + ';box-shadow:none}';
    s += '.sheet{background:' + sheet + ';color:' + text + ';border:' + t.border + ';border-bottom:0;' + bf + '}.sheet .grab{background:' + line + '}';
    s += '.scrim{background:rgba(0,0,0,.35)}';
    s += '.raw{background:' + (dark ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.04)') + ';color:' + muted + ';border-color:' + line + '}';
    s += '.toast{background:' + text + ';color:' + (dark ? '#000' : '#fff') + '}';
    s += '.ccard{border-radius:' + Math.max(r, 4) + 'px;-webkit-backdrop-filter:none;backdrop-filter:none;color:#fff}';
    s += '.ccard.HSBC{background:linear-gradient(135deg,#2E343D 0%,#1A1E24 100%) !important}.ccard.BM{background:linear-gradient(135deg,#7A1F3D 0%,#3D0E1E 100%) !important}.ccard.INSTAPAY{background:linear-gradient(135deg,#1D3B5C,#0F1E30) !important}';
    s += '.ccard .due{background:rgba(0,0,0,.28) !important;border:0 !important}';
    s += '.tick{border-color:' + line + ';background:' + input + '}';
    if (!dark) s += '.notice{color:#7a5300}.notice.blue{color:#1f5fa8}.pill{background:rgba(0,0,0,.06)}.ic.in{background:rgba(30,150,90,.12)}.tilegrid .tile .nm{color:' + text + '}';
    s += (t.extra || '');
    return s;
  }

  root.THEMES = T;
  root.themeCSS = css;
})(this);
