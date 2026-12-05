// Dish, item and chest icons, used both in the scene and in the menus.
import { C, roundRect, star } from './draw-utils.js';

// ================================================================ Yemekler

/** Each dish is a simple shape of its own. size ≈ width. */
export function drawFood(ctx, id, x, y, size) {
  const s = size / 22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  const fill = (c) => { ctx.fillStyle = c; };
  const circ = (px, py, r) => { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); };
  const ell = (px, py, rx, ry) => { ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  const rrect = (px, py, w, h, r) => { roundRect(ctx, px, py, w, h, r); ctx.fill(); };
  const poly = (pts) => { ctx.beginPath(); for (const [px, py] of pts) ctx.lineTo(px, py); ctx.closePath(); ctx.fill(); };
  switch (id) {
    // ---- Istanbul
    case 'simit': {
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#d9822b';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#a65a12';
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const r = a * (Math.PI / 3);
        ctx.moveTo(Math.cos(r) * 4.2, Math.sin(r) * 4.2);
        ctx.lineTo(Math.cos(r + 0.5) * 10.8, Math.sin(r + 0.5) * 10.8);
      }
      ctx.stroke();
      ctx.fillStyle = '#fff6d6';
      for (let a = 0; a < 12; a++) {
        const r = a * 0.52;
        ctx.fillRect(Math.cos(r) * 7.5 - 0.7, Math.sin(r) * 7.5 - 0.7, 1.4, 1.4);
      }
      break;
    }
    case 'doner': {
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(-1, -12, 2, 24);
      ctx.fillStyle = '#c8692a';
      ctx.beginPath();
      ctx.moveTo(-7.5, -10);
      ctx.lineTo(7.5, -10);
      ctx.lineTo(4, 9);
      ctx.lineTo(-4, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f4a259';
      ctx.lineWidth = 1.4;
      for (let yy = -7; yy < 8; yy += 3.5) {
        ctx.beginPath();
        ctx.moveTo(-6 + (yy + 10) * 0.15, yy);
        ctx.lineTo(6 - (yy + 10) * 0.15, yy + 1);
        ctx.stroke();
      }
      ctx.fillStyle = '#868e96';
      ctx.fillRect(-8, -12, 16, 2.4);
      break;
    }
    case 'pide': {
      ctx.fillStyle = '#f0a04b';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(0, -10, 12, 0);
      ctx.quadraticCurveTo(0, 10, -12, 0);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.quadraticCurveTo(0, -5.5, 8, 0);
      ctx.quadraticCurveTo(0, 5.5, -8, 0);
      ctx.fill();
      ctx.fillStyle = '#e8432b';
      for (const dx of [-4, 0, 4]) ctx.fillRect(dx - 1, -1, 2, 2);
      ctx.fillStyle = '#fcc419';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'kunefe': {
      ctx.fillStyle = '#adb5bd';
      ctx.beginPath();
      ctx.ellipse(0, 3, 11.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffc078';
      ctx.lineWidth = 0.9;
      for (let i = -8; i <= 8; i += 2.5) {
        ctx.beginPath();
        ctx.moveTo(i, -4);
        ctx.lineTo(i + 2, 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#82c91e';
      ctx.beginPath();
      ctx.ellipse(0, -1, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tea': { // ince belli bardak
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, 9, 11, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d7dcec';
      ctx.beginPath(); ctx.ellipse(0, 9.6, 7, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d6402b';
      ctx.beginPath();
      ctx.moveTo(-6, -7); ctx.quadraticCurveTo(-3, 0, -6, 6); ctx.quadraticCurveTo(0, 10, 6, 6);
      ctx.quadraticCurveTo(3, 0, 6, -7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(-6.6, -11); ctx.lineTo(6.6, -11); ctx.lineTo(6, -7); ctx.lineTo(-6, -7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-3.4, -6, 1.8, 11);
      break;
    }
    case 'baklava': {
      for (const [dx, dy] of [[0, -4.5], [-6, 3], [6, 3]]) {
        ctx.fillStyle = '#d98a1f'; ctx.beginPath(); ctx.moveTo(dx - 6.5, dy); ctx.lineTo(dx, dy + 4.5); ctx.lineTo(dx + 6.5, dy); ctx.lineTo(dx + 6.5, dy + 3); ctx.lineTo(dx, dy + 7.5); ctx.lineTo(dx - 6.5, dy + 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffc24a'; ctx.beginPath(); ctx.moveTo(dx - 6.5, dy); ctx.lineTo(dx, dy - 4.5); ctx.lineTo(dx + 6.5, dy); ctx.lineTo(dx, dy + 4.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6cc24a'; ctx.beginPath(); ctx.ellipse(dx, dy, 2.4, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    // ---- New York
    case 'hotdog':
      ctx.rotate(-0.35);
      fill('#f2b25c'); ell(0, 2.5, 12, 5.5);
      fill('#d9503a'); rrect(-12.5, -3.5, 25, 6, 3);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = -9; i <= 9; i += 3) ctx.lineTo(i, i % 2 ? -1.6 : 0.6);
      ctx.stroke();
      fill('#ffc472'); ell(0, 5.5, 11, 3.2);
      break;
    case 'fries':
      for (const [dx, h] of [[-5, 9], [-2, 12], [1, 10], [4, 13], [6, 9]]) { fill(dx % 2 ? '#ffd23f' : '#ffc21a'); rrect(dx - 1.4, -h, 3, h + 2, 1); }
      fill('#e8433a'); poly([[-9, -1], [9, -1], [7, 11], [-7, 11]]);
      fill('#ffffff'); circ(0, 4.5, 2.6);
      break;
    case 'burger':
      fill('#f0a64a'); ctx.beginPath(); ctx.ellipse(0, -2, 11, 8, 0, Math.PI, 0); ctx.fill();
      fill('#fff2c2'); for (const [dx, dy] of [[-5, -6], [0, -8], [5, -6], [-2, -4.5], [3, -4]]) ell(dx, dy, 1.2, 0.7);
      fill('#6cc24a'); rrect(-12, -2.5, 24, 3.4, 1.7);
      fill('#ffd23f'); poly([[-10, 0], [10, 0], [6, 3.5], [0, 1.8], [-6, 3.5]]);
      fill('#8a4a32'); rrect(-11, 1.2, 22, 4.6, 2.3);
      fill('#f0a64a'); rrect(-11, 5.6, 22, 5, 2.5);
      break;
    case 'soda':
      fill('#e8433a'); poly([[-7, -6], [7, -6], [5, 11], [-5, 11]]);
      fill('#ffffff'); poly([[-6.4, -1], [6.4, -1], [6, 3], [-6, 3]]);
      fill('#dfe3ef'); rrect(-8.5, -9, 17, 3.6, 1.8);
      fill('#4aa8ff'); rrect(1, -13, 2, 6, 1);
      break;
    case 'donut':
      fill('#f2a65a'); circ(0, 0, 11);
      fill('#ff7eb6'); ctx.beginPath(); for (let a = 0; a <= 12; a++) { const r = 9 + (a % 2) * 1.2; ctx.lineTo(Math.cos(a * 0.52) * r, Math.sin(a * 0.52) * r); } ctx.fill();
      fill('#fff6e8'); circ(0, 0, 3.6);
      for (const [dx, dy, c] of [[-6, -3, '#ffd23f'], [4, -6, '#4aa8ff'], [6, 3, '#ffffff'], [-3, 6, '#6cc24a'], [-6, 3, '#4aa8ff'], [1, -7, '#ffffff']]) { fill(c); rrect(dx, dy, 2.6, 1.2, 0.6); }
      break;
    case 'pancakes':
      for (let i = 0; i < 3; i++) { fill('#d98a3a'); ell(0, 6 - i * 4, 11, 3.6); fill('#f6c272'); ell(0, 5 - i * 4, 11, 3.2); }
      fill('#c45a1a'); ell(0, -3.6, 8, 2.4); rrect(5, -4, 2.2, 7, 1.1);
      fill('#fff3a6'); rrect(-2.6, -7, 5.2, 3.6, 1);
      break;
    // ---- Rome
    case 'espresso':
      fill('#cfd4e6'); ell(0, 8, 11, 3.4);
      fill('#e8433a'); poly([[-7, -4], [7, -4], [5.5, 7], [-5.5, 7]]);
      ctx.strokeStyle = '#e8433a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(8, 1, 3, -1.4, 1.4); ctx.stroke();
      fill('#7a3e22'); ell(0, -4, 7, 2);
      fill('#c98a52'); ell(-1, -4.3, 3.4, 0.9);
      fill('#ffffff'); rrect(-5, 1, 10, 1.8, 0.9);
      break;
    case 'pizza':
      fill('#f0a64a'); poly([[-11, -8], [11, -8], [0, 12]]);
      fill('#ffd65a'); poly([[-8.6, -5.6], [8.6, -5.6], [0, 9]]);
      fill('#f0a64a'); rrect(-12, -10.5, 24, 5, 2.5);
      fill('#e8433a'); for (const [dx, dy] of [[-3.5, -2.5], [3.5, -1.5], [0, 3.5]]) circ(dx, dy, 2.3);
      fill('#6cc24a'); ell(2, -4, 1.6, 0.9); ell(-1, 1, 1.6, 0.9);
      break;
    case 'pasta':
      fill('#ffffff'); ell(0, 4, 12, 6);
      fill('#dfe3ef'); ell(0, 4.6, 8.4, 3.6);
      ctx.strokeStyle = '#ffd65a'; ctx.lineWidth = 1.8;
      for (const [dx, r] of [[-3, 4.5], [3, 4], [0, 3]]) { ctx.beginPath(); ctx.ellipse(dx, 0, r * 1.3, r * 0.9, 0, 0, Math.PI * 2); ctx.stroke(); }
      fill('#e8433a'); ell(0, -1.6, 4.6, 2.6);
      fill('#6cc24a'); ell(2.4, -3.6, 2, 1.1);
      break;
    case 'gelato':
      fill('#f0b45a'); poly([[-6, 0], [6, 0], [0, 12]]);
      ctx.strokeStyle = '#d98a3a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(2, 8); ctx.moveTo(4, 2); ctx.lineTo(-2, 8); ctx.stroke();
      fill('#8fd694'); circ(-2.6, -3, 5);
      fill('#ff9cc0'); circ(3, -5, 5.2);
      fill('#ffffff'); circ(1.8, -7, 1.4);
      break;
    case 'lasagna':
      fill('#ffffff'); rrect(-12, -1, 24, 12, 3);
      for (let i = 0; i < 3; i++) { fill('#f6c272'); rrect(-9, 5 - i * 5, 18, 2.4, 1); fill(i % 2 ? '#fff3d6' : '#d9503a'); rrect(-9, 2.6 - i * 5, 18, 2.4, 1); }
      fill('#ffd65a'); rrect(-9.5, -10.5, 19, 3, 1.5);
      fill('#6cc24a'); ell(4, -10, 2, 1);
      break;
    case 'tiramisu':
      fill('#fff3d6'); poly([[-10, -2], [10, -2], [10, 9], [-10, 9]]);
      fill('#c98a52'); rrect(-10, 1.5, 20, 2.6, 1); rrect(-10, 5.6, 20, 2.6, 1);
      fill('#7a3e22'); rrect(-10, -5, 20, 3.6, 1.6);
      fill('#ff5d73'); circ(3, -7.5, 2.6);
      fill('#6cc24a'); ell(5, -9.5, 1.6, 0.8);
      break;
    // ---- Tokyo
    case 'onigiri':
      ctx.save(); ctx.translate(0.6, 1.4); ctx.scale(1.1, 1.08); fill('#cfd4e6'); ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(4, -9, 11, 6); ctx.quadraticCurveTo(12, 10, 7, 10); ctx.lineTo(-7, 10); ctx.quadraticCurveTo(-12, 10, -11, 6); ctx.quadraticCurveTo(-4, -9, 0, -11); ctx.fill(); ctx.restore();
      fill('#ffffff'); ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(4, -9, 11, 6); ctx.quadraticCurveTo(12, 10, 7, 10); ctx.lineTo(-7, 10); ctx.quadraticCurveTo(-12, 10, -11, 6); ctx.quadraticCurveTo(-4, -9, 0, -11); ctx.fill();
      fill('#2f4f3a'); rrect(-5, 2, 10, 8.5, 1.5);
      fill('#ff8fa3'); circ(0, -3, 1.8);
      break;
    case 'matcha':
      fill('#4fb87a'); ell(0, -2, 10, 3.6);
      fill('#3a3f5c'); ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-9.5, 10, 0, 10); ctx.quadraticCurveTo(9.5, 10, 10, -2); ctx.fill();
      fill('#4fb87a'); rrect(-9, 2, 18, 2.4, 1.2);
      fill('#a6e3b4'); ell(-2, -2.4, 4, 1.4);
      break;
    case 'ramen':
      fill('#f6c272'); ell(0, -2, 11, 3.6);
      ctx.strokeStyle = '#ffd65a'; ctx.lineWidth = 1.3; ctx.beginPath(); for (const dy of [-3, -1.5]) { ctx.moveTo(-8, dy); ctx.bezierCurveTo(-4, dy - 2, -1, dy + 2, 3, dy); } ctx.stroke();
      fill('#ffffff'); ell(4.5, -2.6, 3, 2); fill('#ffb020'); circ(4.5, -2.6, 1.3);
      fill('#ff8fa3'); circ(-5, -3.2, 1.8);
      fill('#e8433a'); ctx.beginPath(); ctx.moveTo(-11, -2); ctx.quadraticCurveTo(-10, 10, 0, 10); ctx.quadraticCurveTo(10, 10, 11, -2); ctx.fill();
      fill('#ffffff'); rrect(-6, 3, 12, 1.8, 0.9);
      fill('#d98a3a'); ctx.save(); ctx.rotate(-0.45); rrect(-2, -16, 1.6, 13, 0.8); rrect(1.5, -16, 1.6, 13, 0.8); ctx.restore();
      break;
    case 'sushi':
      fill('#3a3f5c'); rrect(-12, 5, 24, 5, 2);
      for (const dx of [-5.5, 5.5]) {
        fill('#e6e9f4'); rrect(dx - 5, 0, 10, 8, 4);
        fill('#ffffff'); rrect(dx - 5, -1, 10, 7.5, 3.6);
        fill('#ff8a5a'); rrect(dx - 5.8, -5, 11.6, 6, 3);
        ctx.strokeStyle = '#ffd3b8'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(dx - 3, -4.5); ctx.lineTo(dx - 1.5, 0.5); ctx.moveTo(dx + 1, -4.5); ctx.lineTo(dx + 2.5, 0.5); ctx.stroke();
      }
      fill('#2f4f3a'); rrect(3.5, -3, 4, 10.5, 1);
      break;
    case 'tempura':
      for (const [dx, rot] of [[-3, -0.5], [4, 0.2]]) {
        ctx.save(); ctx.translate(dx, 1); ctx.rotate(rot);
        fill('#ffc14a'); ell(0, 0, 4.2, 9);
        fill('#ffe08a'); for (const dy of [-5, -1, 3]) circ(-1.4, dy, 1.4);
        fill('#ff6a3c'); poly([[0, -8.5], [-3, -13], [3, -13]]);
        ctx.restore();
      }
      break;
    case 'mochi':
      fill('#c9a26b'); ctx.save(); ctx.rotate(0.6); rrect(-1, -13, 2, 26, 1); ctx.restore();
      for (const [i, c] of [[-1, '#ff9cc0'], [0, '#fff0a8'], [1, '#8fd694']]) { fill(c); circ(i * 5.8 * 0.83, i * 5.8 * -0.56 + 0, 4.4); }
      break;
    // ---- Mexico City
    case 'taco':
      fill('#ffd65a'); ctx.beginPath(); ctx.arc(0, 4, 11, Math.PI, 0); ctx.closePath(); ctx.fill();
      fill('#6cc24a'); for (const dx of [-7, -3, 1, 5]) circ(dx, -2.5 + Math.abs(dx) * 0.1, 2.6);
      fill('#e8433a'); circ(-4.5, -3.8, 1.6); circ(3, -4, 1.6);
      fill('#ffcf3a'); ctx.beginPath(); ctx.arc(0, 4, 11, Math.PI * 1.02, Math.PI * 1.98); ctx.arc(0, 4, 7.6, Math.PI * 1.98, Math.PI * 1.02, true); ctx.fill();
      fill('#ffffff'); rrect(-11, 3.5, 22, 2, 1);
      break;
    case 'horchata':
      fill('#dfe3ef'); poly([[-6.5, -9], [6.5, -9], [5, 11], [-5, 11]]);
      fill('#fff7ea'); poly([[-6, -5], [6, -5], [5, 10], [-5, 10]]);
      fill('#c98a52'); ctx.save(); ctx.rotate(0.25); rrect(1, -15, 2, 12, 1); ctx.restore();
      fill('#f2dcc0'); for (const [dx, dy] of [[-2, -3], [2, -2], [0, -4]]) circ(dx, dy, 0.8);
      break;
    case 'nachos':
      for (const [dx, dy, r] of [[-5, 3, 0.3], [5, 3, -0.4], [0, -1, 0], [-1, 6, 3.1]]) {
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(r); fill('#ffc14a'); poly([[-6, 4], [6, 4], [0, -6]]); ctx.restore();
      }
      fill('#ffe94d'); ctx.beginPath(); ctx.moveTo(-6, -1); ctx.quadraticCurveTo(0, -5, 6, -1); ctx.quadraticCurveTo(4, 3, 2, 1); ctx.quadraticCurveTo(0, 5, -2, 1); ctx.quadraticCurveTo(-4, 4, -6, -1); ctx.fill();
      fill('#6cc24a'); circ(-2, -2, 1.2); circ(3, -1.5, 1.2);
      break;
    case 'burrito':
      ctx.rotate(-0.5);
      fill('#f6d08a'); rrect(-6, -12, 12, 22, 6);
      fill('#dfe3ef'); rrect(-6.4, 2, 12.8, 9, 3);
      fill('#ffffff'); rrect(-4, 4, 2, 5, 1);
      fill('#e8433a'); circ(-2, -10, 1.6); fill('#6cc24a'); circ(1.8, -10.4, 1.6);
      break;
    case 'churros':
      fill('#ff5d73'); poly([[-8, 2], [8, 2], [6, 11], [-6, 11]]);
      fill('#ffffff'); rrect(-6, 5, 12, 2.4, 1.2);
      for (const [dx, rot, h] of [[-3.5, -0.25, 15], [0.5, 0.05, 17], [4, 0.3, 14]]) {
        ctx.save(); ctx.translate(dx, 3); ctx.rotate(rot); fill('#e79a3c'); rrect(-2, -h, 4, h, 2); fill('#ffc472'); rrect(-0.6, -h + 1, 1.2, h - 2, 0.6); ctx.restore();
      }
      break;
    case 'quesadilla':
      for (const [dx, rot] of [[-4, -0.3], [4, 0.3]]) {
        ctx.save(); ctx.translate(dx, 2); ctx.rotate(rot);
        fill('#ffd65a'); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(7, 7); ctx.quadraticCurveTo(0, 10, -7, 7); ctx.closePath(); ctx.fill();
        fill('#e9a63a'); for (const [px, py] of [[-2, 0], [2, 4], [0, -4]]) circ(px, py, 1.1);
        fill('#ffe94d'); ell(5.5, 6, 2, 1.4);
        ctx.restore();
      }
      break;
    // ---- Paris
    case 'croissant':
      for (const [dx, dy, rx, ry, c] of [[-8.5, 3, 3.4, 4.4, '#e79a3c'], [8.5, 3, 3.4, 4.4, '#e79a3c'], [-4.6, -1.5, 4, 5.6, '#f6b45a'], [4.6, -1.5, 4, 5.6, '#f6b45a'], [0, -3, 4.6, 6.2, '#ffc472']]) { fill(c); ell(dx, dy, rx, ry); }
      fill('#fff0c8'); ell(-1.5, -5.6, 1.6, 2.2);
      break;
    case 'cafe':
      fill('#4aa8ff'); ctx.beginPath(); ctx.moveTo(-11, -4); ctx.quadraticCurveTo(-10, 10, 0, 10); ctx.quadraticCurveTo(10, 10, 11, -4); ctx.fill();
      fill('#ffffff'); rrect(-11, -1, 22, 2, 1);
      fill('#d9a170'); ell(0, -4, 11, 3.4);
      fill('#fff3e0'); ctx.beginPath(); ctx.moveTo(0, -1.8); ctx.bezierCurveTo(-5, -4.5, -2, -7.5, 0, -5.2); ctx.bezierCurveTo(2, -7.5, 5, -4.5, 0, -1.8); ctx.fill();
      break;
    case 'crepe':
      fill('#f6c272'); poly([[-11, -6], [11, -6], [0, 11]]);
      fill('#ffdc9a'); poly([[-11, -6], [4, -6], [-3, 5]]);
      ctx.strokeStyle = '#7a3e22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(6, -1); ctx.moveTo(-3, 1.5); ctx.lineTo(4, 3); ctx.stroke();
      fill('#ff5d73'); circ(6, -8, 3); fill('#6cc24a'); rrect(5, -12, 2.4, 2.4, 1);
      break;
    case 'baguette':
      ctx.rotate(-0.7);
      fill('#e79a3c'); rrect(-13, -4.2, 26, 8.4, 4.2);
      fill('#ffc472'); for (const dx of [-7, -1.5, 4]) { ctx.save(); ctx.translate(dx, 0); ctx.rotate(0.6); ell(0, 0, 3.4, 1.4); ctx.restore(); }
      break;
    case 'macaron':
      for (const [dy, c, d] of [[6, '#8fd694', '#c9f0cf'], [0, '#ff9cc0', '#ffe0ec'], [-6, '#ffd65a', '#fff3c4']]) {
        fill(c); ell(0, dy + 1.6, 9, 3); fill(d); rrect(-8.6, dy - 0.4, 17.2, 1.8, 0.9); fill(c); ell(0, dy - 1.6, 9, 3);
      }
      break;
    case 'souffle':
      fill('#7fb0f5'); rrect(-9, -1, 18, 11, 2);
      fill('#a9cbff'); for (let x = -7; x <= 7; x += 3.5) rrect(x - 0.6, 0, 1.2, 9, 0.6);
      fill('#f0a64a'); ctx.beginPath(); ctx.moveTo(-9.5, 0); ctx.quadraticCurveTo(-10, -11, 0, -11); ctx.quadraticCurveTo(10, -11, 9.5, 0); ctx.fill();
      fill('#ffd27a'); ell(-2, -6, 4.6, 2.6);
      fill('#ffffff'); for (const [dx, dy] of [[-3, -8], [2, -9], [4, -5], [-5, -4]]) circ(dx, dy, 0.8);
      break;
    // ---- Mumbai
    case 'chai':
      fill('#e07a4a'); poly([[-8, -4], [8, -4], [5.5, 10], [-5.5, 10]]);
      fill('#c95f33'); rrect(-8.6, -6, 17.2, 3, 1.5);
      fill('#d9a170'); ell(0, -4.5, 7, 1.6);
      for (let i = 0; i < 3; i++) { fill('rgba(255,255,255,0.75)'); circ(-3 + i * 3, -9 - (i % 2) * 2.5, 1.5); }
      break;
    case 'samosa':
      for (const [dx, dy, r] of [[-4, 3, -0.2], [5, 2, 0.25]]) {
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(r);
        fill('#e99a3a'); poly([[0, -9], [7, 7], [-7, 7]]);
        fill('#ffc472'); poly([[0, -6.5], [4.6, 5], [-4.6, 5]]);
        fill('#e99a3a'); circ(-1, 0, 0.9); circ(1.4, 3, 0.9);
        ctx.restore();
      }
      break;
    case 'curry':
      fill('#ffb020'); ell(0, -2, 11, 4);
      fill('#ffffff'); ell(5, -2.6, 4.4, 2.4);
      fill('#e8433a'); circ(-4, -2.4, 1.3); circ(-1, -1, 1.1);
      fill('#6cc24a'); ell(-6, -3, 1.8, 1);
      fill('#3d7bf7'); ctx.beginPath(); ctx.moveTo(-11, -2); ctx.quadraticCurveTo(-10, 10, 0, 10); ctx.quadraticCurveTo(10, 10, 11, -2); ctx.fill();
      fill('#ffd65a'); rrect(-7, 3, 14, 1.6, 0.8);
      break;
    case 'naan':
      ctx.rotate(-0.3);
      fill('#f0c27a'); ctx.beginPath(); ctx.moveTo(-11, -1); ctx.quadraticCurveTo(-10, -9, 2, -8); ctx.quadraticCurveTo(13, -4, 11, 4); ctx.quadraticCurveTo(6, 10, -4, 7); ctx.quadraticCurveTo(-12, 5, -11, -1); ctx.fill();
      fill('#c9772e'); for (const [dx, dy, r] of [[-5, -2, 1.8], [2, -4, 1.4], [5, 2, 2], [-1, 3, 1.3]]) ell(dx, dy, r, r * 0.7);
      fill('#6cc24a'); ell(-2, -1, 1.4, 0.7); ell(4, -1.5, 1.4, 0.7);
      break;
    case 'biryani':
      fill('#ffffff'); ell(0, 5, 12, 5);
      fill('#ffd65a'); ctx.beginPath(); ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-8, -9, 0, -9); ctx.quadraticCurveTo(8, -9, 10, 5); ctx.fill();
      fill('#ffffff'); for (const [dx, dy] of [[-5, 0], [3, -4], [5, 2], [-2, -5], [0, 2]]) ell(dx, dy, 1.4, 0.7);
      fill('#ff8a3c'); for (const [dx, dy] of [[-3, -2], [4, -1], [1, -7]]) ell(dx, dy, 1.4, 0.8);
      fill('#6cc24a'); ell(0, -8.6, 2, 1);
      break;
    case 'lassi':
      fill('#dfe3ef'); poly([[-6.5, -8], [6.5, -8], [5, 11], [-5, 11]]);
      fill('#ffb020'); poly([[-6, -3], [6, -3], [5, 10], [-5, 10]]);
      fill('#fff3d6'); ell(0, -4, 6.5, 2.4); circ(-3, -5, 2.4); circ(2, -5.4, 2.8);
      fill('#ff8a3c'); circ(4.5, -7, 1.6);
      break;
    default:
      break;
  }
  ctx.restore();
}

// ================================================================ Items and chests

/** Item icon; size ≈ width. */
export function drawItem(ctx, id, x, y, size) {
  const s = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.line;
  const fs = (fill) => { ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  switch (id) {
    case 'spoon':
      ctx.beginPath(); ctx.ellipse(-4, -4, 5, 7, -0.7, 0, Math.PI * 2); fs('#f4c27a');
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 10); ctx.lineWidth = 4; ctx.strokeStyle = C.line; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = '#f4c27a'; ctx.stroke();
      break;
    case 'apron':
      ctx.beginPath(); ctx.moveTo(-5, -10); ctx.lineTo(5, -10); ctx.lineTo(6, -3); ctx.lineTo(10, 10); ctx.lineTo(-10, 10); ctx.lineTo(-6, -3); ctx.closePath(); fs('#fff');
      ctx.beginPath(); roundRect(ctx, -4, 1, 8, 5, 1.5); fs('#ff7aa2');
      ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-11, -1); ctx.moveTo(6, -3); ctx.lineTo(11, -1); ctx.stroke();
      break;
    case 'teapot':
      ctx.beginPath(); ctx.ellipse(0, 5, 10, 6, 0, 0, Math.PI * 2); fs('#e8432b');
      ctx.beginPath(); ctx.ellipse(0, -5, 6.5, 5, 0, 0, Math.PI * 2); fs('#4dabf7');
      ctx.beginPath(); ctx.arc(0, -11, 2, 0, Math.PI * 2); fs('#ffc93c');
      ctx.beginPath(); ctx.moveTo(9, 3); ctx.lineTo(13, -1); ctx.stroke();
      break;
    case 'clock':
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); fs('#fff');
      ctx.lineWidth = 3; ctx.strokeStyle = '#4dabf7'; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.moveTo(0, 0); ctx.lineTo(4, 2); ctx.stroke();
      break;
    case 'pan':
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(12, 10); ctx.lineWidth = 4; ctx.stroke();
      ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-2, -2, 9.5, 0, Math.PI * 2); fs('#ff922b');
      ctx.beginPath(); ctx.arc(-2, -2, 6.5, 0, Math.PI * 2); fs('#495057');
      break;
    case 'nazar':
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); fs('#1c7ed6');
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); fs('#fff');
      ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, Math.PI * 2); fs('#74c0fc');
      ctx.beginPath(); ctx.arc(0, 0, 2.3, 0, Math.PI * 2); fs('#1c1c3c');
      break;
    case 'knife':
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(4, -7); ctx.quadraticCurveTo(10, -11, 9, -4); ctx.lineTo(-6, 11); ctx.closePath(); fs('#dee2e6');
      ctx.beginPath(); roundRect(ctx, -14, 7, 9, 5, 2); fs('#e8432b');
      break;
    case 'ladle':
      ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(2, 3); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 2.2; ctx.strokeStyle = C.gold; ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = C.line;
      ctx.beginPath(); ctx.arc(4, 5, 7, 0, Math.PI); ctx.closePath(); fs(C.gold);
      break;
    case 'skates':
      ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(-1, -10); ctx.lineTo(0, -1); ctx.lineTo(10, 1); ctx.lineTo(10, 6); ctx.lineTo(-9, 6); ctx.closePath(); fs('#cc5de8');
      for (const wx of [-6, 0, 7]) { ctx.beginPath(); ctx.arc(wx, 10, 3, 0, Math.PI * 2); fs('#ffc93c'); }
      break;
    case 'hourglass':
      ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(8, -11); ctx.lineTo(0, 0); ctx.lineTo(8, 11); ctx.lineTo(-8, 11); ctx.lineTo(0, 0); ctx.closePath(); fs('#e7f5ff');
      ctx.beginPath(); ctx.moveTo(-5, 9); ctx.lineTo(5, 9); ctx.lineTo(0, 3); ctx.closePath(); ctx.fillStyle = '#ffc93c'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(10, -12); ctx.moveTo(-10, 12); ctx.lineTo(10, 12); ctx.lineWidth = 3; ctx.stroke();
      break;
    case 'oven':
      ctx.beginPath(); ctx.moveTo(-12, 10); ctx.quadraticCurveTo(-12, -12, 0, -12); ctx.quadraticCurveTo(12, -12, 12, 10); ctx.closePath(); fs('#ff7a45');
      ctx.beginPath(); ctx.arc(0, 4, 6, Math.PI, 0); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.closePath(); fs('#2b2550');
      ctx.beginPath(); ctx.moveTo(-3, 9); ctx.quadraticCurveTo(0, 0, 3, 9); ctx.closePath(); ctx.fillStyle = '#ffd43b'; ctx.fill();
      break;
    case 'tray':
      ctx.beginPath(); ctx.ellipse(0, 3, 12, 7, 0, 0, Math.PI * 2); fs(C.gold);
      ctx.beginPath(); ctx.ellipse(0, 2, 8.5, 4.5, 0, 0, Math.PI * 2); fs('#ffe066');
      ctx.beginPath(); ctx.arc(0, -4, 4, Math.PI, 0); ctx.closePath(); fs('#fff');
      ctx.fillStyle = '#fff'; star(ctx, 8, -8, 3.5); ctx.fill();
      break;
    case 'rocket':
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-2, -10); ctx.lineTo(-1, -2); ctx.lineTo(9, 0); ctx.lineTo(9, 6); ctx.lineTo(-10, 6); ctx.closePath(); fs('#ff5d73');
      ctx.beginPath(); roundRect(ctx, -12, -6, 5, 9, 2); fs('#cfd4e6');
      ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-17, -5); ctx.lineTo(-15, -1.5); ctx.lineTo(-17, 2); ctx.closePath(); fs('#ffb020');
      for (const wx of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(wx, 9.5, 2.8, 0, Math.PI * 2); fs('#ffc93c'); }
      break;
    case 'spatula':
      ctx.save(); ctx.rotate(-0.6);
      ctx.beginPath(); roundRect(ctx, -2, -1, 4, 14, 2); fs('#e8433a');
      ctx.beginPath(); roundRect(ctx, -6.5, -14, 13, 13, 3); fs(C.gold);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.beginPath(); for (const dx of [-2.5, 0.5, 3.5]) { ctx.moveTo(dx - 0.5, -11); ctx.lineTo(dx - 0.5, -4); } ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fff'; star(ctx, 9, -9, 3.5); ctx.fill();
      break;
    case 'cat':
      ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-8, -13); ctx.lineTo(-3, -9); ctx.lineTo(3, -9); ctx.lineTo(8, -13); ctx.lineTo(9, -6); ctx.closePath(); fs('#ffffff');
      ctx.beginPath(); roundRect(ctx, -9, -9, 18, 21, 8); fs('#ffffff');
      ctx.beginPath(); roundRect(ctx, -9, -16, 5, 10, 2.5); fs('#ffffff');
      ctx.fillStyle = C.line; for (const ex of [-3.5, 3.5]) { ctx.beginPath(); ctx.arc(ex, -3, 1.2, Math.PI, 0); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 4, 4, 0, Math.PI * 2); fs(C.gold);
      ctx.beginPath(); roundRect(ctx, -9, 0, 18, 2.4, 1.2); ctx.fillStyle = '#e8433a'; ctx.fill();
      break;
    case 'plates':
      ctx.beginPath(); ctx.ellipse(-3, 4, 9.5, 5, 0, 0, Math.PI * 2); fs('#ffffff');
      ctx.beginPath(); ctx.ellipse(4, -2, 9.5, 5, 0, 0, Math.PI * 2); fs('#ffffff');
      ctx.beginPath(); ctx.ellipse(4, -3, 5, 2.4, 0, 0, Math.PI * 2); fs(C.gold);
      ctx.beginPath(); ctx.ellipse(-3, 3, 5, 2.4, 0, 0, Math.PI * 2); fs(C.gold);
      ctx.fillStyle = '#fff'; star(ctx, 10, -10, 3.5); ctx.fill();
      break;
    default:
      break;
  }
  ctx.restore();
}

const CHEST_COLORS = {
  bronze: { body: '#f08a4b', band: '#c4561c', lid: '#ff9f5a' },
  silver: { body: '#c5d3e8', band: '#7d8fb3', lid: '#dbe6f5' },
  gold:   { body: '#ffcc33', band: '#e08a00', lid: '#ffdd66' },
};

/** Chest; with open=true the lid is up and light shines out. */
export function drawChest(ctx, type, x, y, size, open = false) {
  const s = size / 40;
  const col = CHEST_COLORS[type];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.line;
  if (open) {
    const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 26);
    g.addColorStop(0, 'rgba(255,255,200,0.95)');
    g.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -6, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body
  ctx.fillStyle = col.body;
  roundRect(ctx, -18, -4, 36, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = col.band;
  ctx.fillRect(-12, -3, 5, 20);
  ctx.fillRect(7, -3, 5, 20);
  // Lid
  ctx.save();
  if (open) {
    ctx.translate(0, -4);
    ctx.rotate(-0.5);
    ctx.translate(0, 4);
  }
  ctx.fillStyle = col.lid;
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.quadraticCurveTo(-18, -18, 0, -18);
  ctx.quadraticCurveTo(18, -18, 18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = col.band;
  ctx.fillRect(-12, -16, 5, 12);
  ctx.fillRect(7, -16, 5, 12);
  ctx.restore();
  // Lock
  if (!open) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, -4, -8, 8, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(0, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

