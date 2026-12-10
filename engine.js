"use strict";

(() => {
  const palette = {
    sky: ["#17152e", "#241939", "#372044", "#49274d", "#633054", "#7c3d61", "#a35271", "#c36b80"],
    rock: ["#1f142e", "#281936", "#342142", "#48274d"],
  };
  const heart = ["01100110", "12211221", "12222221", "12222221", "01222210", "00122100", "00011000"];
  const playerArt = [
    "....hhh......", "...hhrrh.....", "..hhrrrrh....", "..hrrrrrrh...", ".hhhsrsrrhh..",
    ".hhsososshh..", ".hhsosossrh..", ".hhsspssrhh..", "..hssssswh...", "...bdwdbbb...",
    "..bbdddgbbb..", "..sbbgggbbs..", "..ssgggggss..", "...gggggg....", "...bb..bb....",
    "..bwb..bwb...", "..bbb..bbb...",
  ];
  const playerPalette = { h: "#301b37", r: "#713653", s: "#ffd1aa", o: "#37243c", p: "#ea7799", w: "#fff0cc", b: "#30203e", d: "#ff73a9", g: "#b74983" };

  function block(ctx, color, x, y, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function pixelHeart(ctx, x, y, scale = 1, color = "#ff81ae", shadow = "#b74a79") {
    heart.forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel !== "0") block(ctx, pixel === "1" ? shadow : color, x + dx * scale, y + dy * scale, scale, scale);
    }));
    block(ctx, "#ffe0e8", x + scale * 2, y + scale * 2, scale, scale);
  }

  function playerSprite(ctx, x, y, scale, facing = 1, stride = 0, blink = false) {
    playerArt.forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel === ".") return;
      const flip = facing === 1 ? dx : row.length - dx - 1;
      const step = dy >= 14 ? (dx > 5 ? stride : -stride) : 0;
      const color = blink && pixel === "o" && dy === 5 ? playerPalette.s : playerPalette[pixel];
      block(ctx, color, x + flip * scale, y + (dy + step) * scale, scale, scale);
    }));
  }

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function spark(ctx, x, y, color, size = 1) {
    block(ctx, color, x - size * 2, y, size * 5, size);
    block(ctx, color, x, y - size * 2, size, size * 5);
  }

  function moon(ctx, cx, cy, radius) {
    const colors = ["#8e507958", "#a9618057", "#b76c8e66", "#ffe6af"];
    for (let i = 0; i < colors.length; i++) {
      const r = radius + (3 - i) * 5;
      for (let y = -r; y <= r; y += 2) {
        const width = Math.floor(Math.sqrt(r * r - y * y) / 2) * 2;
        block(ctx, colors[i], cx - width, cy + y, width * 2, 2);
      }
    }
    const spots = [[-10, -10, 8, 3], [8, -15, 7, 3], [13, 2, 12, 4], [7, 6, 12, 3], [-17, 9, 12, 3], [-14, 12, 6, 2]];
    for (const [x, y, w, h] of spots) {
      block(ctx, "#f2beaa", cx + Math.round(x * radius / 28), cy + Math.round(y * radius / 28), Math.max(2, Math.round(w * radius / 28)), h);
    }
  }

  function skyline(ctx, width, height, rng, baseline, color, windowColor, spacing) {
    for (let x = -5; x < width; x += spacing + Math.floor(rng() * 7)) {
      const w = Math.round(4 + rng() * 15);
      const y = Math.round(height * baseline - rng() * height * .19);
      block(ctx, color, x, y, w, height - y);
      block(ctx, color, x + 2, y - 3, Math.max(2, w - 4), 3);
      if (rng() > .65) block(ctx, color, x + Math.floor(w / 2), y - 9, 1, 8);
      for (let dy = y + 5; dy < height * baseline + 16; dy += 6) {
        for (let dx = x + 3; dx < x + w - 2; dx += 4) {
          if (rng() > .62) block(ctx, windowColor, dx, dy, 2, 2);
        }
      }
    }
  }

  function layer(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function makeSky(width, height, hero) {
    const backdrop = layer(width, height);
    const ctx = backdrop.getContext("2d");
    const rng = random(hero ? 12719 : 7353);
    palette.sky.forEach((color, i) => {
      const y = Math.floor(i * height / 11);
      block(ctx, color, 0, y, width, height - y);
    });
    for (let i = 0; i < 95; i++) {
      const x = rng() * width;
      const y = rng() * height * .66;
      const color = ["#ffe1b9", "#e9a4c0", "#a67ba4", "#794f7f"][Math.floor(rng() * 4)];
      block(ctx, color, x, y, i % 8 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
    }
    const radius = hero ? 28 : 20;
    const moonArt = layer(2 * (radius + 17), 2 * (radius + 17));
    moon(moonArt.getContext("2d"), radius + 17, radius + 17, radius);
    const clouds = Array.from({ length: 14 }, () => [rng() * width, height * (.32 + rng() * .31), 14 + Math.round(rng() * 34)]);
    const cities = [
      [.70, "#613553", "#e598a1", 12, .09],
      [.82, "#3c264b", "#ac637f", 16, .18],
      [.94, "#241b38", "#df8998", 19, .28],
    ].map(([baseline, color, lights, spacing, rate]) => {
      const city = layer(width, height);
      skyline(city.getContext("2d"), width, height, rng, baseline, color, lights, spacing);
      return { city, rate };
    });
    const lights = Array.from({ length: 24 }, () => [rng() * width, height * (.70 + rng() * .29)]);

    return (target, time, camera = 0) => {
      target.drawImage(backdrop, 0, 0);
      const moonX = width * (hero ? .796 : .77) + Math.round(Math.sin(time / 4100) * 5);
      const moonY = height * .29 + Math.round(Math.sin(time / 2700) * 4);
      target.drawImage(moonArt, Math.round(moonX - moonArt.width / 2), Math.round(moonY - moonArt.height / 2));
      [[.57, .16], [.88, .32], [.95, .12], [.68, .08]].forEach(([x, y], i) => {
        if (Math.sin(time / 450 + i * 2) > -.72) spark(target, width * x, height * y, i % 2 ? "#ffe0b3" : "#dd92b3");
      });
      clouds.forEach(([x, y, w], i) => {
        const drift = (x + time * (.003 + i % 4 * .0015)) % (width + 45) - 35;
        block(target, "#d68baa42", drift, y, w, 2);
        block(target, "#f2abba29", drift + 8, y + 2, Math.round(w * .8), 2);
      });
      for (const { city, rate } of cities) {
        const shift = Math.round((camera * rate + time * rate / 27) % width);
        target.drawImage(city, -shift, 0);
        target.drawImage(city, width - shift, 0);
      }
      for (let i = 0; i < lights.length; i++) {
        if (Math.sin(time / 530 + i * 5) < .1) continue;
        const [x, y] = lights[i];
        const lit = ((x - camera * .28 - time * .01) % width + width) % width;
        block(target, "#eca3a4a0", lit, y, 2, 1);
      }
    };
  }

  function blossomTree(ctx, x, y) {
    block(ctx, "#26162f", x - 2, y - 36, 7, 39);
    block(ctx, "#64394f", x + 2, y - 30, 2, 27);
    const rng = random(29383);
    const colors = ["#603056", "#8f436d", "#bf5a85", "#e779a0", "#f6a0b6", "#ffc1c9"];
    for (let i = 0; i < 185; i++) {
      const dx = Math.round((rng() - .5) * 72);
      const dy = Math.round((rng() - .5) * 40);
      if (dx * dx / 1296 + dy * dy / 400 > 1) continue;
      const color = colors[Math.floor(rng() * colors.length)];
      block(ctx, color, x + dx, y - 48 + dy, 3 + Math.round(rng() * 8), 2 + Math.round(rng() * 5));
    }
  }

  function tile(ctx, x, y, width, height, seed, unstable = false, active = false) {
    const rng = random(seed);
    block(ctx, "#140e22", x, y, width, height);
    block(ctx, unstable ? "#ad6276" : "#905773", x, y, width, 3);
    block(ctx, unstable ? "#eab290" : "#e68bab", x, y, width, 1);
    block(ctx, "#604064", x, y + 3, width, 3);
    for (let row = 0; row < height - 7; row += 8) {
      for (let col = 0; col < width - 1; col += 11) {
        const color = palette.rock[Math.floor(rng() * palette.rock.length)];
        const w = Math.min(10, width - col - 1);
        const h = Math.min(6, height - row - 7);
        block(ctx, color, x + col + 1, y + row + 7, w, h);
        if (rng() > .55) block(ctx, "#604063", x + col + 2, y + row + 7, Math.min(4, w), 1);
      }
    }
    if (unstable) {
      for (let offset = 4; offset < width - 3; offset += 9) {
        const crack = active ? 8 : 3;
        block(ctx, "#25192b", x + offset, y, 2, crack);
        block(ctx, "#25192b", x + offset + 2, y + crack - 1, 3, 1);
      }
    }
  }

  function flag(ctx, x, y, checkpoint = false, lit = false, time = 0) {
    const cloth = checkpoint ? (lit ? "#c6f0b8" : "#c6a3d6") : "#ff85ba";
    block(ctx, "#ffeece", x, y - 32, 2, 32);
    block(ctx, "#f5c584", x - 1, y - 34, 4, 3);
    const sway = Math.round(Math.sin(time / 140) * 2);
    block(ctx, checkpoint ? "#62436b" : "#92385e", x + 2, y - 30, 17 + sway, 13);
    block(ctx, cloth, x + 2, y - 30, 16 + sway, 10);
    pixelHeart(ctx, x + 6, y - 29, 1, "#fff0e6", cloth);
    block(ctx, "#bd799b", x - 3, y - 2, 8, 2);
  }

  function makeBackdrop(canvas, hero) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const backdrop = makeSky(width, height, true);
    const foreground = layer(width, height);
    const foregroundCtx = foreground.getContext("2d");
    if (hero) {
      blossomTree(foregroundCtx, 441, 172);
      tile(foregroundCtx, 217, 176, 80, 34, 172);
      tile(foregroundCtx, 319, 153, 101, 57, 592);
      tile(foregroundCtx, 436, 174, 28, 36, 251);
    }
    const rng = random(251);
    const petals = Array.from({ length: 22 }, () => [rng(), rng(), rng()]);
    return (time) => {
      backdrop(ctx, time);
      ctx.drawImage(foreground, 0, 0);
      const sway = Math.round(Math.sin(time / 330));
      if (hero) {
        flag(ctx, 385, 153, false, false, time);
        playerSprite(ctx, 339 + Math.round(Math.sin(time / 1400) * 5), 119 - Math.max(0, sway), 2, 1, 0, time % 3600 > 3460);
      }
      pixelHeart(ctx, 347, 95 + 4 * sway, 2);
      pixelHeart(ctx, 308 + 2 * sway, 124 + Math.round(Math.sin(time / 430 + 3) * 4), 1, "#f6adbf");
      pixelHeart(ctx, 412, 102 - 3 * sway, 1, "#f7bebf");
      petals.forEach(([seedX, seedY, tint]) => {
        const x = (hero ? 261 : 163) + (seedX * 180 + time / 100) % 194;
        const y = 74 + (seedY * 112 + time / 65) % 112;
        block(ctx, tint > .6 ? "#f7adbd" : "#c76d98", x, y, 2, 1);
      });
    };
  }

  function makePlatformer(canvas, callbacks) {
    const ctx = canvas.getContext("2d");
    const sky = makeSky(canvas.width, canvas.height, false);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const finish = { x: 2224, y: 146 };
    const worldWidth = 2256;
    const platforms = [
      [0, 145, 128], [145, 145, 62], [231, 137, 70], [320, 125, 32, true],
      [373, 145, 68], [465, 143, 75], [566, 144, 72], [665, 131, 48, true],
      [738, 138, 71], [834, 125, 55], [917, 147, 77],
      [1020, 137, 76], [1119, 130, 43, true], [1185, 139, 44, true], [1255, 145, 89],
      [1369, 132, 69], [1461, 145, 51], [1536, 140, 75],
      [1637, 142, 69], [1732, 128, 39, true], [1794, 145, 44], [1865, 135, 69],
      [1959, 148, 73], [2058, 134, 47], [2134, 146, 122],
    ].map(([x, y, width, fragile], index) => ({ x, y, width, fragile, index, touched: null, instant: [16, 21].includes(index) }));
    const lifeOf = (platform) => platform.instant ? 5 : 22;
    const checkpoints = [{ x: 486, y: 143 }, { x: 945, y: 147 }, { x: 1561, y: 140 }];
    const spikes = [
      { x: 175, y: 145, width: 13 },
      { x: 603, y: 144, width: 15, cycle: 116 },
      { x: 858, y: 125, width: 11 },
      { x: 1294, y: 145, width: 19 },
      { x: 1487, y: 145, width: 12 },
      { x: 1901, y: 135, width: 14, cycle: 103 },
      { x: 2181, y: 146, width: 14 },
      { x: 96, y: 145, width: 14, trigger: 74 },
      { x: 508, y: 143, width: 12, trigger: 492 },
      { x: 968, y: 147, width: 12, trigger: 952 },
      { x: 2085, y: 134, width: 12, trigger: 2066 },
    ].map((spike) => ({ armed: null, ...spike }));
    const walls = [
      { x: 1318 + 12, y: 145, width: 14, height: 14, trigger: 1312, drop: true },
      { x: 1922, y: 135, width: 14, height: 14, trigger: 1904, drop: true },
      { x: 1818, y: 145, width: 10, height: 26, trigger: 1798 },
      { x: 2208, y: 146, width: 10, height: 30, trigger: 2196 },
    ].map((wall) => ({ armed: null, ...wall }));
    const enemies = [
      [254, 285, 137], [397, 428, 145], [764, 794, 138], [1044, 1074, 137],
      [1390, 1424, 132], [1658, 1692, 142], [1980, 2017, 148],
    ].map(([left, right, y], index) => ({ left, right, y, index, defeated: false }));
    const letters = [
      { x: 78, y: 99, text: "Жи анхны захиагаа олчихлоо! Хайтай жүү. ♡" },
      { x: 518, y: 97, text: "Дараагийх бүр хэцүү болно жүү" },
      { x: 1578, y: 94, text: "Бараг дуушлаа ♡" },
    ].map((letter, index) => ({ ...letter, index, opened: null, read: false }));
    const player = { x: 24, y: 129, width: 10, height: 16, vy: 0, facing: 1, ground: true, moving: false };
    const controls = { left: new Set(), right: new Set(), jump: new Set() };
    const step = 1000 / 60;
    let checkpointIndex = -1;
    let jumping = 0;
    let frame = 0;
    let active = false;
    let lastTime = null;
    let carry = 0;

    function cameraPosition() {
      return Math.round(Math.max(0, Math.min(worldWidth - canvas.width, player.x - 99)));
    }

    function intersects(x, y, width, height) {
      return player.x + player.width > x && player.x < x + width &&
        player.y + player.height > y && player.y < y + height;
    }

    function wallRect(wall) {
      if (wall.armed === null) return null;
      const age = frame - wall.armed;
      if (wall.drop) {
        const rest = wall.y - wall.height;
        const top = Math.min(rest, Math.round(-wall.height + .55 * age * age));
        return { top, bottom: top + wall.height, falling: top < rest };
      }
      const height = Math.min(wall.height, 5 + age * 5);
      return { top: wall.y - height, bottom: wall.y, falling: false };
    }

    function spikeHeight(spike) {
      if (spike.trigger !== undefined) return spike.armed === null ? 0 : Math.min(9, 3 + (frame - spike.armed) * 3);
      if (!spike.cycle) return 8;
      const beat = (frame + 27) % spike.cycle;
      if (beat < 35) return 0;
      if (beat < 42) return 2;
      if (beat < spike.cycle - 13) return 9;
      return 3;
    }

    function drawSpikes(x, y, width, height, color) {
      block(ctx, "#422539", x, y - 1, width, 1);
      if (!height) return;
      for (let offset = 0; offset < width - 2; offset += 5) {
        block(ctx, color, x + offset + 2, y - height, 1, height);
        block(ctx, color, x + offset + 1, y - Math.max(1, height - 2), 3, Math.max(1, height - 2));
      }
    }

    function enemyPosition(enemy) {
      const wave = (frame * .027 + enemy.index * .38) % 2;
      return enemy.left + (wave <= 1 ? wave : 2 - wave) * (enemy.right - enemy.left);
    }

    function letterPosition(letter, time) {
      const age = Math.max(0, frame - letter.opened);
      const lift = Math.sin(Math.PI * Math.min(age, 27) / 27);
      return {
        x: letter.x + 3 + Math.min(16, age) + Math.round(Math.sin(time / 280) * Math.min(4, age / 3)),
        y: letter.y + 3 - Math.round(20 * lift) + Math.round(Math.sin(time / 200) * 3),
      };
    }

    function drawLetter(x, y) {
      block(ctx, "#ab5581", x - 1, y - 1, 14, 10);
      block(ctx, "#ffe5be", x, y, 12, 8);
      block(ctx, "#ad6382", x + 1, y + 1, 2, 1);
      block(ctx, "#ad6382", x + 9, y + 1, 2, 1);
      block(ctx, "#ad6382", x + 3, y + 2, 6, 1);
      block(ctx, "#f481ac", x + 5, y + 3, 2, 2);
    }

    const tileCache = new Map();
    function cachedTile(x, y, width, height, seed, unstable, activated) {
      const key = [width, height, seed, Number(Boolean(unstable)), Number(Boolean(activated))].join(":");
      let art = tileCache.get(key);
      if (!art) {
        art = layer(width, height);
        tile(art.getContext("2d"), 0, 0, width, height, seed, unstable, activated);
        tileCache.set(key, art);
      }
      ctx.drawImage(art, Math.round(x), Math.round(y));
    }

    function draw(time) {
      const camera = cameraPosition();
      const visualTime = reducedMotion.matches ? 0 : time;
      sky(ctx, visualTime, camera);
      for (let i = 0; i < 6; i++) {
        const x = (39 + i * 71 + visualTime / (29 + i)) % 350 - 15;
        const y = 38 + (i * 29 + 8 * Math.sin(visualTime / 570 + i)) % 82;
        ctx.globalAlpha = .44;
        pixelHeart(ctx, x, y, 1, "#eca2ba", "#9b537e");
        ctx.globalAlpha = 1;
      }
      drawSpikes(-camera % 5, canvas.height, canvas.width + 5, 7, "#75405e");
      for (const platform of platforms) {
        const x = platform.x - camera;
        if (x > canvas.width || x + platform.width < 0) continue;
        const age = platform.touched === null ? -1 : frame - platform.touched;
        const life = lifeOf(platform);
        const fall = age >= life ? Math.round((age - life + 1) ** 2 * .48) : 0;
        if (platform.y + fall >= canvas.height) continue;
        const shake = !platform.instant && age >= 0 && age < life ? [0, -2, 1, 2][age % 4] : 0;
        ctx.globalAlpha = age >= life ? Math.max(.15, 1 - (age - life) * .065) : 1;
        cachedTile(x + shake, platform.y + fall + (!platform.instant && age < life && age % 4 === 1 ? 1 : 0), platform.width,
          platform.fragile ? 13 : canvas.height - platform.y, 112 * (platform.index + 1), platform.fragile, age >= 0);
        ctx.globalAlpha = 1;
        if (!platform.instant && age >= 1 && age < 32) {
          for (let i = 0; i < 5; i++) {
            const debrisY = platform.y + ((age * 2 + i * 5) % 30);
            block(ctx, "#f3b499", x + (i * 9 + age) % platform.width, debrisY, 2, 2);
          }
        }
      }
      for (const wall of walls) {
        const rect = wallRect(wall);
        const x = wall.x - camera;
        if (!rect || x + wall.width < 0 || x > canvas.width) continue;
        cachedTile(x, rect.top, wall.width, rect.bottom - rect.top, 700 + wall.x, rect.falling, false);
      }
      for (const spike of spikes) {
        const x = spike.x - camera;
        if (x + spike.width < 0 || x > canvas.width) continue;
        const height = spikeHeight(spike);
        if (spike.trigger !== undefined && !height) continue;
        drawSpikes(x, spike.y, spike.width, height, height <= 3 ? "#ffb291" : "#fb95b0");
      }
      for (const enemy of enemies) {
        if (enemy.defeated) continue;
        const x = enemyPosition(enemy) - camera;
        if (x < -12 || x > canvas.width) continue;
        const bump = frame % 16 < 8 ? 1 : 0;
        block(ctx, "#392036", x, enemy.y - 7 - bump, 12, 6 + bump);
        block(ctx, "#d673a1", x + 1, enemy.y - 7 - bump, 10, 4);
        block(ctx, "#ffb68f", x + 3, enemy.y - 6 - bump, 2, 2);
        block(ctx, "#ffb68f", x + 7, enemy.y - 6 - bump, 2, 2);
        block(ctx, "#342038", x + (bump ? 0 : 1), enemy.y - 2, 4, 2);
        block(ctx, "#342038", x + (bump ? 7 : 8), enemy.y - 2, 4, 2);
      }
      checkpoints.forEach((point, i) => {
        const x = point.x - camera;
        if (x >= -25 && x <= canvas.width + 5) flag(ctx, x, point.y, true, checkpointIndex >= i, visualTime);
      });
      if (finish.x - camera <= canvas.width + 5 && finish.x - camera >= -25) {
        flag(ctx, finish.x - camera, finish.y, false, false, visualTime);
        pixelHeart(ctx, finish.x + 4 - camera, finish.y - 47 - Math.round(Math.sin(visualTime / 170) * 3), 1);
      }
      for (const letter of letters) {
        const x = letter.x - camera;
        if (x < -25 || x > canvas.width) continue;
        const bounce = letter.opened === null ? 0 : Math.max(0, 5 - (frame - letter.opened));
        const y = letter.y - bounce;
        block(ctx, "#633346", x, y, 16, 14);
        block(ctx, letter.opened === null ? "#efb47e" : "#b97b81", x + 1, y + 1, 14, 10);
        block(ctx, "#3d2740", x + 2, y + 2);
        block(ctx, "#3d2740", x + 13, y + 2);
        if (letter.opened === null) {
          block(ctx, "#fff0bf", x + 5, y + 3, 7, 2);
          block(ctx, "#fff0bf", x + 9, y + 5, 2, 2);
          block(ctx, "#fff0bf", x + 7, y + 7, 2, 3);
        } else if (!letter.read) {
          const position = letterPosition(letter, visualTime);
          drawLetter(position.x - camera, position.y);
        }
      }
      const stride = player.ground ? (player.moving && frame % 12 < 6 ? 1 : 0) : -1;
      const bob = player.ground && !player.moving && !reducedMotion.matches ? Math.round(Math.sin(time / 240)) : 0;
      playerSprite(ctx, player.x - camera - 1, player.y - 1 - bob, 1, player.facing, stride, visualTime % 3100 > 2970);
    }

    function reveal(letter) {
      if (letter.read) return;
      letter.read = true;
      callbacks.onReadLetter(letter);
    }

    function clearControls() {
      for (const sources of Object.values(controls)) sources.clear();
      jumping = 0;
      player.moving = false;
    }

    function stop() {
      active = false;
      clearControls();
    }

    function update() {
      frame++;
      const direction = Number(controls.right.size > 0) - Number(controls.left.size > 0);
      player.moving = direction !== 0;
      if (direction) player.facing = direction;
      player.x = Math.max(0, Math.min(worldWidth - player.width, player.x + direction * 1.62));
      for (const spike of spikes) if (spike.trigger !== undefined && spike.armed === null && player.x >= spike.trigger) spike.armed = frame;
      for (const wall of walls) if (wall.armed === null && player.x >= wall.trigger) wall.armed = frame;
      for (const wall of walls) {
        const rect = wallRect(wall);
        if (!rect || rect.falling) continue;
        if (player.x + player.width > wall.x && player.x < wall.x + wall.width &&
          player.y + player.height > rect.top + 1 && player.y < rect.bottom) {
          player.x = direction < 0 ? wall.x + wall.width : wall.x - player.width;
        }
      }

      if (jumping > 0 && player.ground) {
        player.vy = -5.65;
        player.ground = false;
        jumping = 0;
      }
      if (jumping > 0) jumping--;
      const oldTop = player.y;
      const oldFoot = oldTop + player.height;
      player.vy = Math.min(8, player.vy + .39);
      player.y += player.vy;
      player.ground = false;

      if (player.vy < 0) {
        for (const letter of letters) {
          if (letter.opened !== null || player.x >= letter.x + 16 || player.x + player.width <= letter.x) continue;
          const lowerEdge = letter.y + 14;
          if (oldTop < lowerEdge || player.y > lowerEdge) continue;
          player.y = lowerEdge;
          player.vy = 0;
          letter.opened = frame;
          callbacks.onBox(letter);
          break;
        }
      }
      if (player.vy >= 0) {
        for (const platform of platforms) {
          if (platform.touched !== null && frame - platform.touched >= lifeOf(platform)) continue;
          if (player.x >= platform.x + platform.width || player.x + player.width <= platform.x) continue;
          if (oldFoot > platform.y || player.y + player.height < platform.y) continue;
          player.y = platform.y - player.height;
          player.vy = 0;
          player.ground = true;
          if ((platform.fragile || platform.instant) && platform.touched === null) {
            platform.touched = frame;
            callbacks.onCrumble();
          }
          break;
        }
      }
      if (player.vy >= 0 && !player.ground) {
        for (const wall of walls) {
          const rect = wallRect(wall);
          if (!rect || rect.falling) continue;
          if (player.x >= wall.x + wall.width || player.x + player.width <= wall.x) continue;
          if (oldFoot > rect.top || player.y + player.height < rect.top) continue;
          player.y = rect.top - player.height;
          player.vy = 0;
          player.ground = true;
          break;
        }
      }
      for (const letter of letters) {
        if (letter.opened === null || letter.read || frame - letter.opened < 10) continue;
        const item = letterPosition(letter, reducedMotion.matches ? 0 : lastTime);
        if (intersects(item.x - 2, item.y - 2, 16, 12)) reveal(letter);
      }
      for (const [index, point] of checkpoints.entries()) {
        if (index <= checkpointIndex || !player.ground || player.x + player.width < point.x || player.x > point.x + 25) continue;
        if (player.y + player.height !== point.y) continue;
        checkpointIndex = index;
        callbacks.onCheckpoint(index + 1);
      }

      const hitSpike = spikes.some((spike) => {
        const height = spikeHeight(spike);
        return height > 2 && intersects(spike.x + 2, spike.y - height + 1, spike.width - 3, height - 1);
      });
      const crushed = walls.some((wall) => {
        const rect = wallRect(wall);
        return rect && rect.falling && intersects(wall.x, rect.top, wall.width, wall.height);
      });
      if (hitSpike || crushed || player.y > canvas.height + 7) {
        stop();
        callbacks.onDeath(hitSpike ? "spike" : crushed ? "block" : "fall");
        return;
      }
      for (const enemy of enemies) {
        if (enemy.defeated) continue;
        const x = enemyPosition(enemy);
        if (!intersects(x + 1, enemy.y - 8, 10, 8)) continue;
        if (player.vy > 0 && oldFoot <= enemy.y - 6) {
          enemy.defeated = true;
          player.vy = -4.2;
        } else {
          stop();
          callbacks.onDeath("enemy");
          return;
        }
      }
      if (player.ground && player.x + player.width >= finish.x) {
        stop();
        callbacks.onWin();
      }
    }

    function tick(time) {
      if (!active) return;
      lastTime ??= time;
      carry += Math.max(0, Math.min(time - lastTime, 100));
      lastTime = time;
      while (carry >= step && active) {
        carry -= step;
        update();
      }
    }

    return {
      reset(full = false) {
        stop();
        if (full) {
          checkpointIndex = -1;
          letters.forEach((letter) => { letter.opened = null; letter.read = false; });
        } else {
          for (const letter of letters) if (letter.opened !== null) letter.opened = 0;
        }
        const point = checkpoints[checkpointIndex] || { x: 24, y: 145 };
        Object.assign(player, { x: point.x, y: point.y - player.height, vy: 0, facing: 1, ground: true });
        for (const platform of platforms) platform.touched = null;
        for (const spike of spikes) spike.armed = null;
        for (const wall of walls) wall.armed = null;
        for (const enemy of enemies) enemy.defeated = false;
        frame = 0;
      },
      start() {
        if (active) return;
        lastTime = null;
        carry = 0;
        active = true;
      },
      stop,
      tick,
      draw,
      control(name, source, pressed) {
        const sources = controls[name];
        if (!pressed) {
          sources.delete(source);
          return;
        }
        if (!active || sources.has(source)) return;
        sources.add(source);
        if (name === "jump") jumping = 7;
      },
      readLetter(index) {
        const letter = letters[index];
        if (letter && letter.opened !== null) reveal(letter);
      },
      tapLetter(x, y, time) {
        const camera = cameraPosition();
        for (const letter of letters) {
          if (letter.opened === null || letter.read) continue;
          const item = letterPosition(letter, reducedMotion.matches ? 0 : time);
          if (x + camera >= item.x - 10 && x + camera <= item.x + 22 && y >= item.y - 10 && y <= item.y + 18) {
            reveal(letter);
            return;
          }
        }
      },
      get active() { return active; },
      get checkpointLit() { return checkpointIndex >= 0; },
    };
  }

  window.LoveQuestArt = { makeBackdrop, makePlatformer };
})();

