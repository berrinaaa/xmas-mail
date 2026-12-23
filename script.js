// Ambil elemen
const welcomeScene = document.getElementById("welcome");
const treeScene = document.getElementById("tree-scene");
const letterScene = document.getElementById("letter-scene");

const startButton = document.getElementById("start-button");
const cardInner = document.getElementById("card-inner");

const canvas = document.getElementById("tree-canvas");
const ctx = canvas.getContext("2d");

const bgMusic = document.getElementById("bg-music");

let animationId = null;

// Fungsi pindah scene
function showScene(scene) {
    document.querySelectorAll(".scene").forEach(item => {
        item.classList.remove("active");
    });
    scene.classList.add("active");
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ==================================
// MEMBUAT DATA POHON PINUS (DAUN, ORNAMEN)
// ==================================
function createTreeData(width, height) {
    const centerX = width / 2;
    const topY = height * 0.10;
    const bottomY = height * 0.86;
    const treeHeight = bottomY - topY;
    const maxRadius = Math.min(width * 0.48, 200);

    const needles = [];
    const ornaments = [];
    const layers = 42; // Kepadatan tingkat ranting dari bawah ke atas

    for (let i = 0; i < layers; i++) {
        // t = 0 (paling bawah) sampai 1 (paling atas)
        const t = i / (layers - 1);
        const y = bottomY - t * treeHeight;
        const layerRadius = maxRadius * Math.pow(1 - t, 0.88) + 6;

        // Jumlah ranting per lapisan
        const count = Math.floor(14 + (1 - t) * 24);

        for (let j = 0; j < count; j++) {
            const spread = (Math.random() - 0.5) * 2; // -1 kiri sampai 1 kanan
            const xEnd = centerX + spread * layerRadius * (0.65 + Math.random() * 0.35);
            const droop = 10 + (1 - t) * 18 + Math.random() * 8; // Daun melengkung ke bawah
            const yEnd = y + droop;

            // Variasi warna hijau pinus agar terlihat berlapis
            const palette = [
                "#0F382A",
                "#154734",
                "#1D5B42",
                "#24694D",
                "#2E7A58"
            ];
            const color = palette[Math.floor(Math.random() * palette.length)];

            needles.push({
                t, // kapan daun ini muncul (berdasarkan progress cahaya)
                xStart: centerX + spread * (layerRadius * 0.12),
                yStart: y - 4,
                xEnd,
                yEnd,
                width: 1.5 + (1 - t) * 1.4,
                color,
                highlight: Math.random() > 0.72 // Sebagian daun kena pantulan cahaya emas
            });
        }

        // Tambahkan ornamen lampu emas di beberapa titik
        if (i % 3 === 0 && i < layers - 2) {
            const orbCount = Math.max(1, Math.floor((1 - t) * 5));
            for (let k = 0; k < orbCount; k++) {
                ornaments.push({
                    t: Math.min(1, t + 0.03),
                    x: centerX + (Math.random() - 0.5) * 1.65 * layerRadius,
                    y: y + Math.random() * 14,
                    size: 1.8 + Math.random() * 1.8,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }
    }

    // Data kotak hadiah simetris (3 di kiri, 3 di kanan)
    const gifts = [
        // Pasangan paling belakang/luar (muncul lebih dulu)
        { xOffset: -92, w: 36, h: 30, body: "#741F30", ribbon: "#D5B477", t: 0.14 },
        { xOffset: 92,  w: 36, h: 30, body: "#741F30", ribbon: "#D5B477", t: 0.14 },

        // Pasangan tengah
        { xOffset: -54, w: 42, h: 36, body: "#1D5B42", ribbon: "#D5B477", t: 0.22 },
        { xOffset: 54,  w: 42, h: 36, body: "#1D5B42", ribbon: "#D5B477", t: 0.22 },

        // Pasangan depan dekat batang (muncul paling akhir)
        { xOffset: -24, w: 28, h: 24, body: "#F4EBDD", ribbon: "#741F30", t: 0.30 },
        { xOffset: 24,  w: 28, h: 24, body: "#F4EBDD", ribbon: "#741F30", t: 0.30 }
    ];

    // Jangan lupa tambahkan `gifts` di return
    return { centerX, topY, bottomY, treeHeight, maxRadius, needles, ornaments, gifts };
}

// Fungsi menggambar bintang 5 sudut di puncak pohon
function drawStar(cx, cy, outerRadius, innerRadius, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;

    ctx.shadowColor = "rgba(255, 232, 160, 0.95)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#FFF1B8";

    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// Fungsi menggambar satu kotak hadiah dengan efek pop-up pudar
function drawGiftBox(cx, baseY, w, h, bodyColor, ribbonColor, progress) {
    if (progress <= 0) return;

    // Easing pop-up halus (sedikit membal di akhir)
    const easeOutBack = (x) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };

    const scale = easeOutBack(Math.min(progress, 1));
    const alpha = Math.min(progress * 1.4, 1);

    ctx.save();
    ctx.globalAlpha = alpha;
    // Titik tumpu skala di bagian bawah tengah agar tumbuh dari lantai
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // 1. Kotak utama
    ctx.fillStyle = bodyColor;
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 8;
    ctx.fillRect(-w / 2, -h, w, h);

    // 2. Tutup kotak sedikit lebih lebar
    ctx.shadowBlur = 0;
    const lidH = Math.max(6, h * 0.22);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-w / 2 - 2, -h - 2, w + 4, lidH);

    // Garis bayangan tipis di bawah tutup
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(-w / 2, -h + lidH - 2, w, 2);

    // 3. Pita vertikal & horizontal
    ctx.fillStyle = ribbonColor;
    const ribbonW = Math.max(4, w * 0.16);
    ctx.fillRect(-ribbonW / 2, -h - 2, ribbonW, h + 2);
    ctx.fillRect(-w / 2, -h / 2 - ribbonW / 2, w, ribbonW);

    // 4. Simpul pita di atas kotak
    ctx.strokeStyle = ribbonColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-5, -h - 5, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(5, -h - 5, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
}

// ==================================
// ANIMASI UTAMA: POHON + CAHAYA SPIRAL
// ==================================
function animateChristmasTree() {
    return new Promise(resolve => {
        // Sesuaikan resolusi canvas agar tajam di layar HP & laptop
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const width = rect.width;
        const height = rect.height;
        const tree = createTreeData(width, height);

        const buildDuration = 6000; // Durasi pohon tersusun (6 detik)
        const starDuration = 1000;  // Durasi bintang bersinar di akhir (1 detik)
        const waves = 5;            // Jumlah putaran spiral cahaya

        const startTime = performance.now();

        function render(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / buildDuration, 1);

            ctx.clearRect(0, 0, width, height);

            // 1. Batang pohon kecil di bawah
            const trunkAlpha = Math.min(progress / 0.15, 1);
            ctx.save();
            ctx.globalAlpha = trunkAlpha;
            ctx.fillStyle = "#3D231A";
            const trunkW = 14;             // Lebih ramping (sebelumnya 20)
            const trunkH = height * 0.055; // Lebih pendek (sebelumnya 0.08)
            ctx.fillRect(tree.centerX - trunkW / 2, tree.bottomY, trunkW, trunkH);
            ctx.restore();

            // 2. Gambar daun/jarum pinus sesuai progress (bawah -> atas)
            for (const needle of tree.needles) {
                if (progress < needle.t) continue;

                // Efek tumbuh mulus per daun
                const localP = Math.min((progress - needle.t) / 0.1, 1);
                const curX = needle.xStart + (needle.xEnd - needle.xStart) * localP;
                const curY = needle.yStart + (needle.yEnd - needle.yStart) * localP;

                ctx.beginPath();
                ctx.moveTo(needle.xStart, needle.yStart);
                ctx.quadraticCurveTo(
                    (needle.xStart + curX) / 2,
                    needle.yStart + 2,
                    curX,
                    curY
                );
                ctx.strokeStyle = needle.color;
                ctx.lineWidth = needle.width;
                ctx.lineCap = "round";
                ctx.stroke();

                // Sentuhan ujung emas halus
                if (needle.highlight && localP > 0.7) {
                    ctx.beginPath();
                    ctx.arc(curX, curY, 0.9, 0, Math.PI * 2);
                    ctx.fillStyle = "rgba(213, 180, 119, 0.45)";
                    ctx.fill();
                }
            }

            // 3. Lampu ornamen mini berkedip di sela daun
            for (const orb of tree.ornaments) {
                if (progress < orb.t) continue;
                const twinkle = 0.55 + Math.sin(now * 0.004 + orb.phase) * 0.45;
                ctx.save();
                ctx.globalAlpha = twinkle;
                ctx.fillStyle = "#FFF4C4";
                ctx.shadowColor = "rgba(213, 180, 119, 0.9)";
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(orb.x, orb.y, orb.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // 4. Cahaya spiral emas yang menyusun pohon
            if (progress < 1) {
                const trailCount = 26;
                for (let i = 0; i < trailCount; i++) {
                    const p = Math.max(0, progress - i * 0.006);
                    const angle = p * Math.PI * 2 * waves;
                    const r = (tree.maxRadius + 10) * Math.pow(1 - p, 0.88);
                    const x = tree.centerX + Math.cos(angle) * r;
                    const y = tree.bottomY - p * tree.treeHeight;
                    const fade = 1 - i / trailCount;

                    ctx.save();
                    ctx.globalAlpha = fade;
                    ctx.fillStyle = "#FFF6CC";
                    ctx.shadowColor = "rgba(255, 215, 130, 0.95)";
                    ctx.shadowBlur = 12 * fade;
                    ctx.beginPath();
                    ctx.arc(x, y, 2.2 + fade * 2.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            // 5. Bintang di puncak setelah pohon selesai tersusun
            if (progress >= 0.92) {
                const starProgress = Math.min((progress - 0.92) / 0.08, 1);
                drawStar(tree.centerX, tree.topY - 12, 16 * starProgress, 7 * starProgress, starProgress);
            }

            // 6. Kotak hadiah (di DALAM render, agar bisa baca `elapsed` & tampil di DEPAN pohon!)
            const floorY = tree.bottomY + height * 0.055; // Tepat di dasar batang
            const giftStartTime = buildDuration + 300;
            const giftPopDuration = 500;

            for (let i = 0; i < tree.gifts.length; i++) {
                const gift = tree.gifts[i];
                const pairIndex = Math.floor(i / 2);
                const delay = pairIndex * 250;
                const giftElapsed = elapsed - (giftStartTime + delay);

                if (giftElapsed <= 0) continue;

                const localP = Math.min(giftElapsed / giftPopDuration, 1);
                drawGiftBox(
                    tree.centerX + gift.xOffset,
                    floorY,
                    gift.w,
                    gift.h,
                    gift.body,
                    gift.ribbon,
                    localP
                );
            }

            // Perpanjang durasi total supaya semua kado selesai muncul sebelum kartu naik
            const totalDuration = buildDuration + starDuration + 1500;
            if (elapsed < totalDuration) {
                animationId = requestAnimationFrame(render);
            } else {
                resolve();
            }
        } // <--- kurung kurawal penutup render(now) ada di SINI

        if (animationId) cancelAnimationFrame(animationId);
        animationId = requestAnimationFrame(render);
    });
}

// ==================================
// ALUR SCENE 1 -> SCENE 2 -> SCENE 3
// ==================================
async function buildTree() {
    // Putar lagu saat tombol ditekan
    if (bgMusic) {
        bgMusic.volume = 0; // Mulai dari 0 (senyap)
        bgMusic.play().catch(err => {
            console.log("Audio gagal diputar:", err);
        });

        const targetVolume = 0.5;   // Volume akhir (0.0 sampai 1.0)
        const fadeDuration = 3000;  // Lama fade-in dalam ms (3000 = 3 detik)
        const stepTime = 100;       // Naik setiap 0.1 detik
        const volumeStep = targetVolume / (fadeDuration / stepTime);

        const fadeIn = setInterval(() => {
            if (bgMusic.volume + volumeStep < targetVolume) {
                bgMusic.volume += volumeStep;
            } else {
                bgMusic.volume = targetVolume;
                clearInterval(fadeIn); // Berhenti jika sudah mencapai volume target
            }
        }, stepTime);
    }

    showScene(treeScene);
    startButton.disabled = true;
    await wait(500);
    showScene(treeScene);
    await wait(500);
    startButton.disabled = true;
    letterScene.classList.remove("active");
    cardInner.classList.remove("is-flipped");

    await wait(500);

    // Jalankan animasi pohon sampai selesai
    await animateChristmasTree();
    await wait(100);
    // Setelah selesai, otomatis munculkan overlay gelap + kartu flip
    letterScene.classList.add("active");
    startButton.disabled = false;
}

// Event klik tombol awal
startButton.addEventListener("click", buildTree);

// Klik kartu untuk membalik kertas
cardInner.addEventListener("click", () => {
    cardInner.classList.toggle("is-flipped");
});

// Klik area hitam di luar kartu untuk menutup kartu & melihat pohon
letterScene.addEventListener("click", (event) => {
    if (event.target === letterScene) {
        letterScene.classList.remove("active");
        setTimeout(() => {
            cardInner.classList.remove("is-flipped");
        }, 400);
    }
});