// AgilizaRI · cena 3D do topo
// Uma quadra em wireframe; um scanner percorre os lotes e o lote destacado
// fica "regular". O rótulo HTML (#hudTag) acompanha esse lote na tela.

// Usa o Three.js local (vendor/three.min.js, carregado antes como script comum),
// assim a cena funciona sem CDN e até abrindo o arquivo direto (file://).
(function () {
if (!window.THREE) { console.warn('Three.js não carregou, o topo fica sem a cena 3D.'); return; }

const canvas = document.getElementById('city');
const hero = canvas.parentElement;
const hud = document.getElementById('hudTag');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const C = {
    bg: 0x06071a,
    fill: 0x0a0c24,
    blue: new THREE.Color(0x4859f1),
    blue2: new THREE.Color(0x6e86ff),
    violet: new THREE.Color(0x8b5cf6),
    violet2: new THREE.Color(0xb79bff),
};

let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
    console.warn('WebGL indisponível, o topo fica sem a cena 3D.', err);
}

if (renderer) init();

function init() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(C.bg, 34, 82);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

    // ---------- aleatório com semente: a cidade é sempre a mesma ----------
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ---------- chão ----------
    const grid = new THREE.GridHelper(90, 45, 0x2a3190, 0x161a4a);
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    scene.add(grid);

    // ---------- prédios ----------
    const N = 9;
    const GAP = 3.3;
    const HL = { col: 6, row: 2 };     // lote destacado
    const buildings = [];
    const city = new THREE.Group();
    scene.add(city);

    const fillMat = new THREE.MeshBasicMaterial({
        color: C.fill, transparent: true, opacity: 0.9,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });

    for (let col = 0; col < N; col++) {
        for (let row = 0; row < N; row++) {
            if (col === 4 || row === 4) continue;           // avenidas
            const isHL = col === HL.col && row === HL.row;
            if (!isHL && rand() < 0.12) continue;           // terreno vazio

            const x = (col - (N - 1) / 2) * GAP;
            const z = (row - (N - 1) / 2) * GAP;
            const center = 1 - Math.min(1, Math.hypot(x, z) / 16);
            const h = isHL ? 6.2 : 0.6 + Math.pow(rand(), 1.8) * 6 + center * 4;
            const w = 1.7 + rand() * 0.8;
            const d = 1.7 + rand() * 0.8;

            const geo = new THREE.BoxGeometry(w, h, d);
            geo.translate(0, h / 2, 0);

            const group = new THREE.Group();
            group.position.set(x, 0, z);

            group.add(new THREE.Mesh(geo, fillMat));

            const edgeMat = new THREE.LineBasicMaterial({
                color: isHL ? C.violet2 : C.blue, transparent: true, opacity: isHL ? 1 : 0.55,
            });
            group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));

            // linhas dos andares
            const floors = [];
            for (let y = 0.55; y < h - 0.2; y += 0.55) {
                const a = w / 2 + 0.002, b = d / 2 + 0.002;
                floors.push(-a, y, -b, a, y, -b,  a, y, -b, a, y, b,  a, y, b, -a, y, b,  -a, y, b, -a, y, -b);
            }
            let floorMat = null;
            if (floors.length) {
                const fg = new THREE.BufferGeometry();
                fg.setAttribute('position', new THREE.Float32BufferAttribute(floors, 3));
                floorMat = new THREE.LineBasicMaterial({
                    color: isHL ? C.violet : C.blue, transparent: true, opacity: isHL ? 0.5 : 0.12,
                });
                group.add(new THREE.LineSegments(fg, floorMat));
            }

            group.scale.y = 0.001;
            city.add(group);
            buildings.push({ group, edgeMat, floorMat, x, z, h, isHL, delay: Math.hypot(x, z) * 0.045 + rand() * 0.25 });
        }
    }

    const hl = buildings.find(b => b.isHL);

    // contorno do lote destacado, pulsando no chão
    const lotSize = 3;
    const lotPts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => new THREE.Vector3(a * lotSize / 2, 0.02, b * lotSize / 2));
    const lotMat = new THREE.LineBasicMaterial({ color: C.violet2, transparent: true });
    const lot = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lotPts), lotMat);
    lot.position.set(hl.x, 0, hl.z);
    scene.add(lot);

    const lotFill = new THREE.Mesh(
        new THREE.PlaneGeometry(lotSize, lotSize),
        new THREE.MeshBasicMaterial({ color: C.violet, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    lotFill.rotation.x = -Math.PI / 2;
    lotFill.position.set(hl.x, 0.01, hl.z);
    scene.add(lotFill);

    // feixe vertical saindo do lote
    const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 9, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: C.violet2, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beam.position.set(hl.x, hl.h + 4.5, hl.z);
    scene.add(beam);

    // ---------- scanner ----------
    const scanTex = (() => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 2;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 256, 0);
        grad.addColorStop(0, 'rgba(139,92,246,0)');
        grad.addColorStop(0.85, 'rgba(110,134,255,0.35)');
        grad.addColorStop(1, 'rgba(183,155,255,1)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 2);
        return new THREE.CanvasTexture(c);
    })();

    const scan = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 34),
        new THREE.MeshBasicMaterial({ map: scanTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    scan.rotation.x = -Math.PI / 2;
    scan.position.y = 0.03;
    scene.add(scan);

    // ---------- partículas ----------
    const pCount = 260;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = (rand() - 0.5) * 60;
        pPos[i * 3 + 1] = rand() * 18;
        pPos[i * 3 + 2] = (rand() - 0.5) * 60;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
        color: C.blue2, size: 0.08, transparent: true, opacity: 0.7, depthWrite: false,
    }));
    scene.add(particles);

    // ---------- tamanho / enquadramento ----------
    let W = 1, H = 1, mobile = false;
    function resize() {
        W = hero.clientWidth;
        H = hero.clientHeight;
        mobile = W < 860;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        // no desktop a cidade fica à direita, deixando o texto livre
        if (mobile) camera.clearViewOffset();
        else camera.setViewOffset(W, H, -W * 0.2, 0, W, H);
        camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    // ---------- mouse ----------
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', e => {
        mouse.tx = e.clientX / window.innerWidth - 0.5;
        mouse.ty = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    // ---------- loop ----------
    const clock = new THREE.Clock();
    const tmp = new THREE.Vector3();
    const easeOut = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
    let running = true;
    let hudShown = false;

    function frame() {
        const t = reduceMotion ? 3 : clock.getElapsedTime();

        // prédios sobem na abertura
        for (const b of buildings) {
            b.group.scale.y = Math.max(0.001, easeOut((t - b.delay) / 1.4));
        }

        // câmera: entrada + órbita lenta + paralaxe do mouse
        mouse.x += (mouse.tx - mouse.x) * 0.04;
        mouse.y += (mouse.ty - mouse.y) * 0.04;
        const intro = easeOut(t / 3);
        const angle = 0.75 + (reduceMotion ? 0 : t * 0.035) + mouse.x * 0.35;
        const radius = (mobile ? 50 : 45) + (1 - intro) * 22;
        const height = 19 + (1 - intro) * 14 + mouse.y * 4;
        camera.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
        camera.lookAt(0, mobile ? 5 : 2.5, 0);

        // scanner atravessa a quadra e acende os prédios por onde passa
        const scanX = ((t * 5.2) % 46) - 23;
        scan.position.x = scanX - 2.5;
        scan.material.opacity = t > 1.5 ? 1 : 0;
        for (const b of buildings) {
            if (b.isHL) continue;
            const k = Math.exp(-Math.pow(b.x - scanX, 2) / 3);
            b.edgeMat.opacity = 0.6 + k * 0.4;
            b.edgeMat.color.copy(C.blue).lerp(C.violet2, k);
            if (b.floorMat) b.floorMat.opacity = 0.1 + k * 0.35;
        }

        // lote destacado
        const pulse = (Math.sin(t * 2.4) + 1) / 2;
        lot.scale.setScalar(1 + pulse * 0.18);
        lotMat.opacity = 1 - pulse * 0.6;
        lotFill.material.opacity = 0.08 + pulse * 0.12;
        beam.material.opacity = 0.3 + pulse * 0.35;
        hl.edgeMat.color.copy(C.violet).lerp(C.violet2, pulse);

        particles.rotation.y = t * 0.01;
        particles.position.y = Math.sin(t * 0.3) * 0.4;

        renderer.render(scene, camera);

        // rótulo HTML preso ao topo do lote destacado
        if (!mobile) {
            tmp.set(hl.x, hl.h * hl.group.scale.y + 0.6, hl.z).project(camera);
            const sx = (tmp.x * 0.5 + 0.5) * W;
            const sy = (-tmp.y * 0.5 + 0.5) * H;
            hud.style.transform = `translate(${sx - hud.offsetWidth / 2}px, ${sy - hud.offsetHeight - 46}px)`;
            if (!hudShown && t > 2.6) { hud.classList.add('on'); hudShown = true; }
        }

        if (running && !reduceMotion) requestAnimationFrame(frame);
    }

    // pausa quando o topo sai da tela ou a aba fica oculta
    let elapsedBeforePause = 0;
    new IntersectionObserver(([e]) => {
        if (reduceMotion) return;
        if (e.isIntersecting) {
            if (!running) {
                running = true;
                const keep = elapsedBeforePause;
                clock.start();
                clock.elapsedTime = keep;
                requestAnimationFrame(frame);
            }
        } else {
            elapsedBeforePause = clock.getElapsedTime();
            running = false;
        }
    }).observe(hero);

    frame();
}
})();
