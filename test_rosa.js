/**
 * TEST SUITE: Laterano Daily Holy Rosary (rosa)
 * Kiểm thử độ ổn định & cấu hình
 */

const fs = require('fs');
const path = require('path');

const results = [];
function recordResult(name, passed, details) {
  results.push({ name, passed, details });
  const mark = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${mark} | ${name}`);
  if (details) console.log(`   └─ ${details}`);
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 BẮT ĐẦU KIỂM THỬ DỰ ÁN: rosa (Laterano Daily Holy Rosary)');
  console.log('====================================================\n');

  const dir = __dirname;
  const indexPath = path.join(dir, 'index.html');
  const swPath = path.join(dir, 'sw.js');

  // TEST 1: Cấu trúc file
  try {
    const hasIndex = fs.existsSync(indexPath);
    const hasSw = fs.existsSync(swPath);
    recordResult('1. Cấu trúc file cơ bản', hasIndex && hasSw, `index: ${hasIndex}, sw: ${hasSw}`);
  } catch (e) {
    recordResult('1. Cấu trúc file cơ bản', false, e.message);
  }

  const html = fs.readFileSync(indexPath, 'utf8');

  // TEST 2: Kiểm tra lỗi escape literal \n trong HTML
  try {
    const hasLiteralSlashN = html.includes('</a>\\n');
    recordResult('2. Kiểm tra lỗi escape literal \\n trong HTML', !hasLiteralSlashN, !hasLiteralSlashN ? 'HTML sạch sẽ, không có lỗi chuỗi escape' : 'Phát hiện literal "\\n" trong mã HTML');
  } catch (e) {
    recordResult('2. Kiểm tra lỗi escape literal \\n trong HTML', false, e.message);
  }

  // TEST 3: Cô lập vùng nhớ cache Service Worker
  try {
    const sw = fs.readFileSync(swPath, 'utf8');
    const hasUniqueCache = sw.includes('hihi-rosa-');
    const hasScopedDelete = sw.includes('CACHE_PREFIX') || sw.includes('hihi-rosa-');
    recordResult('3. Cô lập vùng nhớ Cache Service Worker', hasUniqueCache && hasScopedDelete, `Cache name: ${hasUniqueCache}, Scoped delete: ${hasScopedDelete}`);
  } catch (e) {
    recordResult('3. Cô lập vùng nhớ Cache Service Worker', false, e.message);
  }

  // TEST 4: Kiểm tra đầy đủ 12 file audio (VN/EN/ID) trên GitHub Pages CDN + GitHub Releases (audio-v1) + R2 dự phòng
  try {
    const vars = [
      'LINK_MUNG_VN', 'LINK_VUI_VN', 'LINK_THUONG_VN', 'LINK_SANG_VN',
      'LINK_JOYFUL_EN', 'LINK_SORROWFUL_EN', 'LINK_GLORIOUS_EN', 'LINK_LUMINOUS_EN',
      'LINK_JOYFUL_ID', 'LINK_SORROWFUL_ID', 'LINK_GLORIOUS_ID', 'LINK_LUMINOUS_ID'
    ];
    const resolved = {};
    for (const v of vars) {
      const m = html.match(new RegExp(`const\\s+${v}\\s*=\\s*GITHUB_AUDIO_CDN\\s*\\+\\s*"([^"]+)"`));
      if (m && m[1]) resolved[v] = m[1];
    }
    const files = Object.values(resolved);
    const cdnChecks = await Promise.all(files.map(async (f) => {
      const r = await fetch('https://ngxuanhai123.github.io/rosa-audio/' + f, { method: 'HEAD' });
      return r.ok && String(r.headers.get('content-type') || '').startsWith('audio/');
    }));
    const releaseChecks = await Promise.all(files.map(async (f) => {
      const cleanName = f.split('?')[0];
      const r = await fetch('https://github.com/ngxuanhai123/rosa/releases/download/audio-v1/' + cleanName, { method: 'HEAD' });
      return r.ok;
    }));
    const hasFallback = html.includes('const GITHUB_RELEASE_CDN') && html.includes('const AUDIO_FALLBACK_R2') && html.includes('state.fallbackQueue');
    const passed = files.length === 12 && cdnChecks.every(Boolean) && releaseChecks.every(Boolean) && hasFallback;
    recordResult('4. Đầy đủ 12 file audio (VN/EN/ID) trên Pages CDN + Releases audio-v1 + R2 dự phòng', passed, `CDN audio/*: ${cdnChecks.filter(Boolean).length}/12, Release: ${releaseChecks.filter(Boolean).length}/12, Failover: ${hasFallback}`);
  } catch (e) {
    recordResult('4. Đầy đủ 12 file audio (VN/EN/ID) trên Pages CDN + Releases audio-v1 + R2 dự phòng', false, e.message);
  }

  // TEST 5: Kiểm tra volume mặc định là 50% (0.5) khi localStorage trống
  try {
    const hasDefaultHtmlVal = html.includes('id="volumeRange" type="range" min="0" max="1" step="0.01" value="0.5"');
    const resolveVol = (raw) => {
      const parsed = (raw !== null && String(raw).trim() !== '') ? Number(raw) : NaN;
      return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0.5;
    };
    const usesSafeNullCheck = html.includes('const rawSavedVolume = localStorage.getItem("rosary_volume");') && html.includes(': 0.5;');
    const passed = hasDefaultHtmlVal && usesSafeNullCheck && resolveVol(null) === 0.5 && resolveVol('') === 0.5 && resolveVol('0') === 0 && resolveVol('0.8') === 0.8;
    recordResult('5. Volume mặc định là 50% (tránh lỗi Number(null) === 0)', passed, `html50=${hasDefaultHtmlVal}, defaultOnNull=${resolveVol(null)}`);
  } catch (e) {
    recordResult('5. Volume mặc định là 50% (tránh lỗi Number(null) === 0)', false, e.message);
  }

  // TEST 6: Kiểm tra thương hiệu Laterano Daily Holy Rosary & footer Laterano Study có hiệu ứng tim đập
  try {
    const hasTitle = html.includes('<title>Laterano Daily Holy Rosary</title>');
    const hasBrandHeading = html.includes('<h1 class="brand-title">Laterano Daily Holy Rosary</h1>');
    const hasMediaArtist = html.includes('artist: "Laterano Daily Holy Rosary"');
    const hasFooter = html.includes('class="hihi-site-footer"') && html.includes('&copy; 2025 Laterano Study. Được phát triển với') && html.includes('bởi Xuân Hải');
    const hasHeartPulse = html.includes('class="hihi-heart-icon"') && html.includes('@keyframes hihiHeartPulse') && html.includes('@media (prefers-reduced-motion: no-preference)');
    const passed = hasTitle && hasBrandHeading && hasMediaArtist && hasFooter && hasHeartPulse;
    recordResult('6. Thương hiệu Laterano Daily Holy Rosary & footer Laterano Study tim đập', passed, `title=${hasTitle}, h1=${hasBrandHeading}, footer=${hasFooter}, pulse=${hasHeartPulse}`);
  } catch (e) {
    recordResult('6. Thương hiệu Laterano Daily Holy Rosary & footer Laterano Study tim đập', false, e.message);
  }

  // TEST 7: Kiểm tra tính toàn vẹn container MP4 (ftyp + moov không bị hỏng atom) trên Mulia (id-glorious.m4a)
  try {
    const mGlorious = html.match(/const\s+LINK_GLORIOUS_ID\s*=\s*GITHUB_AUDIO_CDN\s*\+\s*"([^"]+)"/);
    const gloriousFile = (mGlorious && mGlorious[1]) ? mGlorious[1] : 'id-glorious.m4a';
    const r = await fetch('https://ngxuanhai123.github.io/rosa-audio/' + gloriousFile, {
      headers: { Range: 'bytes=0-319999' }
    });
    const buf = Buffer.from(await r.arrayBuffer());
    let pos = 0, validBoxes = true, sawFtyp = false, sawMoov = false;
    while (pos + 8 <= buf.length) {
      const size = buf.readUInt32BE(pos);
      const type = buf.toString('ascii', pos + 4, pos + 8);
      if (size < 8 || !/^[\x20-\x7E]{4}$/.test(type)) { validBoxes = false; break; }
      if (type === 'ftyp') sawFtyp = true;
      if (type === 'moov') {
        sawMoov = true;
        // Kiểm tra các sub-box cấp 1 trong moov (mvhd, trak, udta...) đều hợp lệ
        let sub = pos + 8;
        const moovEnd = Math.min(pos + size, buf.length);
        while (sub + 8 <= moovEnd) {
          const sSize = buf.readUInt32BE(sub);
          const sType = buf.toString('ascii', sub + 4, sub + 8);
          if (sSize < 8 || sub + sSize > pos + size || !/^[\x20-\x7E]{4}$/.test(sType)) {
            validBoxes = false;
            break;
          }
          sub += sSize;
        }
      }
      if (type === 'mdat') break;
      pos += size;
    }
    const noMemLeak = !/INVALID_BUFFER_SIZE|PADDING_MODE/.test(buf.toString('latin1'));
    const passed = (r.status === 206 || r.status === 200) && validBoxes && sawFtyp && sawMoov && noMemLeak;
    recordResult('7. Toàn vẹn MP4 header (ftyp/moov) cho Mulia (Rabu & Minggu - id-glorious.m4a)', passed, `status=${r.status}, ftyp=${sawFtyp}, moov=${sawMoov}, validBoxes=${validBoxes}, clean=${noMemLeak}`);
  } catch (e) {
    recordResult('7. Toàn vẹn MP4 header (ftyp/moov) cho Mulia (Rabu & Minggu - id-glorious.m4a)', false, e.message);
  }

  const passedCount = results.filter(r => r.passed).length;
  console.log('\n====================================================');
  console.log(`📊 KẾT QUẢ KIỂM THỬ: ${passedCount}/${results.length} bài test vượt qua`);
  console.log('====================================================\n');
}

runTests();
