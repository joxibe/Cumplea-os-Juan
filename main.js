import * as THREE from 'three';

// ============================================================
// SCENE SETUP
// ============================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
// ============================================================
// DAY / NIGHT — based on Bogotá time (UTC-5)
// ============================================================
function getBogotaHour() {
    const now = new Date();
    return ((now.getUTCHours() - 5) + 24) % 24;
}
const IS_NIGHT = (() => { const h = getBogotaHour(); return h >= 19 || h < 6; })();
//const IS_NIGHT = true; // PREVIEW: force night — change back to: (() => { const h = getBogotaHour(); return h >= 19 || h < 6; })()

const DAY_BG = 0xf5f2ee;
const NIGHT_BG = 0x0e1320;
const DAY_FOG = 0xf5f2ee;
const NIGHT_FOG = 0x0e1320;

scene.background = new THREE.Color(IS_NIGHT ? NIGHT_BG : DAY_BG);
scene.fog = new THREE.Fog(IS_NIGHT ? NIGHT_FOG : DAY_FOG, 30, 60);

// ============================================================
// RENDERER
// ============================================================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// ============================================================
// ORTHOGRAPHIC (ISOMETRIC) CAMERA
// ============================================================
const aspect = window.innerWidth / window.innerHeight;
// Responsive: farther out on mobile
let currentFrustum = window.innerWidth < 650 ? 24 : 18;
const camera = new THREE.OrthographicCamera(
    (currentFrustum * aspect) / -2,
    (currentFrustum * aspect) / 2,
    currentFrustum / 2,
    currentFrustum / -2,
    0.1,
    150
);
const MIN_FRUSTUM = 10;
const MAX_FRUSTUM = 32;

function applyCameraFrustum() {
    const asp = window.innerWidth / window.innerHeight;
    camera.left = (currentFrustum * asp) / -2;
    camera.right = (currentFrustum * asp) / 2;
    camera.top = currentFrustum / 2;
    camera.bottom = currentFrustum / -2;
    camera.updateProjectionMatrix();
}

// Isometric angle: camera pulled back & up to see full room
camera.position.set(14, 14, 14);
camera.lookAt(0, 1.5, 0); // look slightly above floor center

// ============================================================
// LIGHTS
// ============================================================
// Soft ambient — brighter in day, dimmer at night
const ambient = new THREE.AmbientLight(
    IS_NIGHT ? 0x1a2540 : 0xffffff,
    IS_NIGHT ? 0.3 : 0.85
);
scene.add(ambient);

// Main directional light
const dirLight = new THREE.DirectionalLight(
    IS_NIGHT ? 0x3050a0 : 0xfff8f0,
    IS_NIGHT ? 0.2 : 1.4
);
dirLight.position.set(8, 14, 6);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 50;
dirLight.shadow.camera.left = -10;
dirLight.shadow.camera.right = 10;
dirLight.shadow.camera.top = 10;
dirLight.shadow.camera.bottom = -10;
dirLight.shadow.bias = -0.001;
scene.add(dirLight);

// Fill light
const fillLight = new THREE.DirectionalLight(
    IS_NIGHT ? 0x101828 : 0xffeedd,
    IS_NIGHT ? 0.1 : 0.5
);
fillLight.position.set(-6, 8, -4);
scene.add(fillLight);

// ============================================================
// PALETTE
// ============================================================
const P = {
    floor: 0x7a5a3a, // rich dark walnut wood
    wallLeft: 0xdcd8d0, // warm cream / light gray
    wallBack: 0xd4d0c8, // slightly cooler cream
    bed_frame: 0x1e3d52, // deep petrol blue
    mattress: 0xd8d5cf, // pearl gray
    blanket: 0xbcbec2, // cool light gray
    pillow: 0xeae8e3, // near-white warm
    desk_top: 0x6b4c2e, // medium walnut
    desk_legs: 0x1a1a1a, // near-black matte metal
    monitor: 0x1a1a1a, // graphite
    screen: 0x1a2a4a, // deep blue screen
    keyboard: 0x1a1a1a,
    wardrobe: 0x2a4060, // slate navy
    wardrobe_h: 0xa0aab8, // brushed silver
    shelf: 0x6b4c2e, // walnut
    book1: 0x2e4a6e, // navy
    book2: 0x3a3a3a, // charcoal
    book3: 0x8b4513, // brown
    rug: 0x4a4855, // cool dark slate
    window_frame: 0xf0ede8, // off-white frame
    glass: 0xb8ddf0, // soft sky blue
    curtain: 0xeae6de, // warm cream curtain
    plant_pot: 0x8b5e3c,
    plant_leaf: 0x3a7a4a,
    chair_body: 0x1a1a1a, // black matte
    chair_seat: 0x252530, // dark charcoal seat
    nightstand: 0x6b4c2e, // walnut to match desk
};

// ============================================================
// HELPERS
// ============================================================
function mat(color, roughness = 0.85, metalness = 0.0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function box(w, h, d, color, roughness, metalness) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat(color, roughness, metalness));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function addTo(parent, child, x, y, z) {
    child.position.set(x, y, z);
    parent.add(child);
    return child;
}

// ============================================================
// ROOM GROUP  (pivot at floor center)
// ============================================================
const room = new THREE.Group();
scene.add(room);

// --- FLOOR ---
const floor = box(12, 0.15, 10, P.floor, 0.9);
floor.receiveShadow = true;
floor.castShadow = false;
addTo(room, floor, 0, -0.075, 0);

// Floor planks effect: thin darker strips
for (let i = -5; i <= 5; i += 0.9) {
    const plank = box(0.04, 0.01, 10, 0x8a6a50, 1.0);
    addTo(room, plank, i, 0.08, 0);
}

// --- BACK WALL (Z negative side) ---
const wallBack = box(12, 7, 0.15, P.wallBack, 0.95);
wallBack.receiveShadow = true;
addTo(room, wallBack, 0, 3.5 - 0.075, -5);

// --- UI OVERLAY text color fix for light background
document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('ui-overlay');
    if (overlay) overlay.style.setProperty('--txt-color', '#333');
});
// --- LEFT WALL ---
const wallLeft = box(0.15, 7, 10, P.wallLeft, 0.95);
addTo(room, wallLeft, -6, 3.5 - 0.075, 0);

// ============================================================
// WINDOW (back-right area of back wall)
// ============================================================
function createWindow() {
    const g = new THREE.Group();
    // Frame
    const frame = box(2.4, 3.0, 0.12, P.window_frame, 0.7);
    g.add(frame);
    // Glass
    const glass = box(2.0, 2.6, 0.06, P.glass, 0.1, 0.0);
    glass.material.transparent = true;
    glass.material.opacity = 0.35;
    glass.position.z = 0.01;
    g.add(glass);
    // Crossbar horizontal
    const h = box(2.0, 0.06, 0.1, P.window_frame, 0.7);
    g.add(h);
    // Crossbar vertical
    const v = box(0.06, 2.6, 0.1, P.window_frame, 0.7);
    g.add(v);
    // Curtains (left & right)
    const cL = box(0.4, 3.0, 0.08, P.curtain, 0.95);
    cL.position.set(-1.4, 0, 0.05);
    g.add(cL);
    const cR = box(0.4, 3.0, 0.08, P.curtain, 0.95);
    cR.position.set(1.4, 0, 0.05);
    g.add(cR);
    return g;
}
const windowObj = createWindow();
windowObj.position.set(2.5, 2.8, -4.93);
room.add(windowObj);

// ============================================================
// RUG
// ============================================================
// WINDOW LIGHT — warm sunlight pouring in through the window
const windowLight = new THREE.PointLight(0xfff0cc, 2.5, 12);
windowLight.position.set(2.5, 4.0, -4.0);
scene.add(windowLight);

// Secondary subtle glow near window area
const windowGlow = new THREE.PointLight(0xd4eeff, 0.8, 8);
windowGlow.position.set(3.5, 3.5, -3.5);
scene.add(windowGlow);
// Bedside/desk warm night lamp (only bright at night)
const nightLamp = new THREE.PointLight(0xffa060, IS_NIGHT ? 2.0 : 0.0, 6);
nightLamp.position.set(-5.5, 1.2, -0.3);
scene.add(nightLamp);

// Monitor glow at night
const monitorGlow = new THREE.PointLight(0x2040a0, IS_NIGHT ? 1.2 : 0.0, 4);
monitorGlow.position.set(2.5, 2.0, -3.5);
scene.add(monitorGlow);

// RUG — matched to new bed size
const rug = box(6.5, 0.04, 4.2, P.rug, 1.0);
addTo(room, rug, -3.2, 0.1, -3.3);

// ============================================================
// BED  — bigger, headboard flush against back wall, left side near left wall
// ============================================================
function createBed(length = 7.0, width = 3.8) {
    const g = new THREE.Group();
    // Base / frame
    const base = box(length, 0.45, width, P.bed_frame, 0.8);
    addTo(g, base, 0, 0.225, 0);
    // Headboard (attached to local -X side)
    const head = box(width, 1.2, 0.14, P.bed_frame, 0.8);
    head.rotation.y = Math.PI / 2;
    addTo(g, head, -length / 2 + 0.07, 1.0, 0);
    // Mattress
    const mattress = box(length - 0.2, 0.28, width - 0.2, P.mattress, 0.95);
    addTo(g, mattress, 0.1, 0.59, 0);
    // Blanket
    const blanket = box(length / 2, 0.13, width - 0.2, P.blanket, 0.98);
    addTo(g, blanket, length / 4, 0.73, 0);
    // Pillows — wide across Z (bed width direction)
    const pillow1 = box(0.65, 0.2, width / 3, P.pillow, 0.95);
    addTo(g, pillow1, -length / 2 + 0.5, 0.74, -width / 4);
    const pillow2 = box(0.65, 0.2, width / 3, P.pillow, 0.95);
    addTo(g, pillow2, -length / 2 + 0.5, 0.74, width / 4);
    // Decorative pillow (centrado, frente a las almohadas)
    const pillow3 = box(0.5, 0.2, 0.75, 0x3a3a4a, 0.95);
    addTo(g, pillow3, -length / 2 + 0.5, 0.75, 0);
    // Legs
    [-length / 2 + 0.2, length / 2 - 0.2].forEach(x => [-width / 2 + 0.2, width / 2 - 0.2].forEach(z => {
        const leg = box(0.16, 0.2, 0.16, P.bed_frame, 0.6);
        addTo(g, leg, x, 0.1, z);
    }));
    return g;
}
const bed = createBed(5.5, 3.2);
// Bed center: headboard (-X) against left wall (-6)
// half-length = 2.75 → centerX = -6 + 0.08 + 2.75 = -3.17 ≈ -3.2
// half-width  = 1.60 → centerZ = -5 + 0.08 + 1.60 = -3.32 ≈ -3.3
bed.position.set(-3.2, 0.08, -3.3);
room.add(bed);

// ============================================================
// NIGHTSTAND — next to bed, against left wall
// ============================================================
function createNightstand() {
    const g = new THREE.Group();
    const body = box(0.75, 0.58, 0.6, P.nightstand, 0.8);
    addTo(g, body, 0, 0.29, 0);
    // Drawer handle
    const handle = box(0.22, 0.04, 0.04, 0x8090a8, 0.5, 0.6);
    addTo(g, handle, 0, 0.29, 0.32);
    return g;
}
const ns = createNightstand();
// Against left wall, between wardrobe (Z≈1.5) and bed front (Z≈-1.7)
// Rotate so the handle faces into the room (+X direction)
ns.position.set(-5.5, 0.08, -0.3);
ns.rotation.y = Math.PI / 2;
room.add(ns);

// ============================================================
// WARDROBE — against left wall & back wall corner
// ============================================================
function createWardrobe() {
    const g = new THREE.Group();
    const body = box(2.0, 3.8, 0.75, P.wardrobe, 0.85);
    addTo(g, body, 0, 1.9, 0);
    // Door split line
    const split = box(0.04, 3.8, 0.05, 0x13203a, 1.0);
    addTo(g, split, 0, 1.9, 0.39);
    // Handles
    const h1 = box(0.06, 0.55, 0.06, P.wardrobe_h, 0.4, 0.7);
    addTo(g, h1, -0.3, 1.9, 0.41);
    const h2 = box(0.06, 0.55, 0.06, P.wardrobe_h, 0.4, 0.7);
    addTo(g, h2, 0.3, 1.9, 0.41);
    // Top trim
    const top = box(2.05, 0.09, 0.8, P.wardrobe, 0.7);
    addTo(g, top, 0, 3.84, 0);
    return g;
}
const wardrobe = createWardrobe();
// Left wall at -6, wardrobe (depth=0.75) rotated so front faces +X
// centerX = -6 + 0.08 + 0.375 = -5.55
// Placed beyond the foot of the bed (foot at X = -3.2 + 2.75 = -0.45)
wardrobe.position.set(-5.5, 0.08, 1.5);
wardrobe.rotation.y = Math.PI / 2;
room.add(wardrobe);

// ============================================================
// SHELF (on left wall, above bed)
// ============================================================
function createShelf() {
    const g = new THREE.Group();
    // Shelf board
    const board = box(2.2, 0.1, 0.35, P.shelf, 0.8);
    addTo(g, board, 0, 0, 0);
    // Books
    const bookData = [
        { x: -0.7, w: 0.14, h: 0.4, color: P.book1 },
        { x: -0.5, w: 0.18, h: 0.45, color: P.book2 },
        { x: -0.28, w: 0.12, h: 0.38, color: P.book3 },
        { x: -0.12, w: 0.16, h: 0.42, color: P.book1 },
        { x: 0.08, w: 0.10, h: 0.35, color: P.book2 },
    ];
    bookData.forEach(b => {
        const book = box(b.w, b.h, 0.3, b.color, 0.9);
        addTo(g, book, b.x, 0.05 + b.h / 2, 0);
    });
    // Small plant pot
    const pot = box(0.2, 0.22, 0.2, P.plant_pot, 0.85);
    addTo(g, pot, 0.65, 0.05 + 0.11, 0);
    const leaf = box(0.18, 0.28, 0.18, P.plant_leaf, 0.85);
    addTo(g, leaf, 0.65, 0.05 + 0.22 + 0.14, 0);
    return g;
}
const shelf = createShelf();
shelf.position.set(-2.8, 2.6, -4.93);
room.add(shelf);

// ============================================================
// DESK — bigger, flush against back wall
// ============================================================
function createDesk() {
    const g = new THREE.Group();
    // Desktop — wider and deeper
    const top = box(3.8, 0.1, 1.4, P.desk_top, 0.75);
    addTo(g, top, 0, 0.8, 0);
    // Legs
    [-1.82, 1.82].forEach(x => [-0.62, 0.62].forEach(z => {
        const leg = box(0.08, 0.8, 0.08, P.desk_legs, 0.5, 0.8);
        addTo(g, leg, x, 0.4, z);
    }));
    // Under-desk shelf
    const shelf2 = box(3.6, 0.06, 1.1, P.desk_top, 0.8);
    addTo(g, shelf2, 0, 0.3, 0);

    // Monitor 1 (main, bigger)
    const stand1 = box(0.08, 0.4, 0.08, P.desk_legs, 0.5, 0.8);
    addTo(g, stand1, 0.5, 1.22, -0.45);
    const base1 = box(0.38, 0.05, 0.26, P.desk_legs, 0.5, 0.8);
    addTo(g, base1, 0.5, 0.86, -0.45);
    const mon1 = box(1.6, 0.95, 0.07, P.monitor, 0.7, 0.1);
    addTo(g, mon1, 0.5, 1.69, -0.45);
    const scr1 = box(1.48, 0.86, 0.02, P.screen, 0.1, 0.0);
    scr1.material.emissive = new THREE.Color(0x0a1a35);
    scr1.material.emissiveIntensity = 0.4;
    addTo(g, scr1, 0.5, 1.69, -0.42);

    // Monitor 2 (secondary, angled left)
    const stand2 = box(0.08, 0.36, 0.08, P.desk_legs, 0.5, 0.8);
    addTo(g, stand2, -1.0, 1.18, -0.44);
    const mon2 = box(1.2, 0.75, 0.07, P.monitor, 0.7, 0.1);
    mon2.rotation.y = 0.28;
    addTo(g, mon2, -1.0, 1.52, -0.46);
    const scr2 = box(1.1, 0.67, 0.02, P.screen, 0.1, 0.0);
    scr2.material.emissive = new THREE.Color(0x0a1a35);
    scr2.material.emissiveIntensity = 0.3;
    scr2.rotation.y = 0.28;
    addTo(g, scr2, -1.0, 1.52, -0.43);

    // Keyboard
    const kbd = box(0.88, 0.05, 0.3, P.keyboard, 0.9, 0.05);
    addTo(g, kbd, 0.5, 0.88, 0.12);

    // Mouse
    const mouse = box(0.13, 0.05, 0.2, P.keyboard, 0.8, 0.05);
    addTo(g, mouse, 1.2, 0.88, 0.1);

    // Coffee mug
    const mug = box(0.15, 0.22, 0.15, 0x455a6a, 0.7);
    addTo(g, mug, -1.6, 0.91, 0.25);

    return g;
}
const desk = createDesk();
// Back wall at -5, desk half-depth 0.7 → centerZ = -5 + 0.08 + 0.7 = -4.22 ≈ -4.2
// Right side, centered in right half: room right wall at +6, clear of window
desk.position.set(2.5, 0.08, -3.5);
room.add(desk);

// ============================================================
// DESK CHAIR — bigger, pulled out from desk
// ============================================================
function createChair() {
    const g = new THREE.Group();
    // Seat
    const seat = box(0.85, 0.1, 0.85, P.chair_seat, 0.9);
    addTo(g, seat, 0, 0.56, 0);
    // Back
    const back = box(0.82, 0.9, 0.09, P.chair_body, 0.85);
    addTo(g, back, 0, 1.06, -0.38);
    // Headrest
    const headrest = box(0.5, 0.25, 0.08, P.chair_seat, 0.85);
    addTo(g, headrest, 0, 1.57, -0.4);
    // Cylinder base pole
    const pole = box(0.09, 0.5, 0.09, P.chair_body, 0.4, 0.8);
    addTo(g, pole, 0, 0.28, 0);
    // 5 Wheel arms
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const arm = box(0.42, 0.05, 0.07, P.chair_body, 0.5, 0.6);
        arm.rotation.y = angle;
        arm.position.set(Math.cos(angle) * 0.21, 0.05, Math.sin(angle) * 0.21);
        g.add(arm);
    }
    // Armrests
    const ar1 = box(0.06, 0.32, 0.06, P.chair_body, 0.5, 0.6);
    addTo(g, ar1, -0.42, 0.76, -0.06);
    const ar2 = box(0.06, 0.32, 0.06, P.chair_body, 0.5, 0.6);
    addTo(g, ar2, 0.42, 0.76, -0.06);
    return g;
}
const chair = createChair();
// Pulled out in front of desk (desk at Z=-3.5, depth 0.7 → front at -2.8, chair at -1.8)
chair.position.set(2.5, 0.08, -1.8);
room.add(chair);

// ============================================================
// WALL DECORATION (framed picture on left wall)
// ============================================================
function createPicture(w, h, color) {
    const g = new THREE.Group();
    const frame = box(w + 0.12, h + 0.12, 0.05, 0x1c1c1e, 0.8);
    g.add(frame);
    const canvas2d = box(w, h, 0.04, color, 0.9);
    canvas2d.position.z = 0.01;
    g.add(canvas2d);
    return g;
}
const pic = createPicture(0.9, 0.65, 0x2a3a50);
pic.rotation.y = Math.PI / 2;
pic.position.set(-5.92, 2.8, -2.5);
room.add(pic);

// Small second picture
const pic2 = createPicture(0.65, 0.65, 0x1a2535);
pic2.rotation.y = Math.PI / 2;
pic2.position.set(-5.92, 2.8, -1.3);
room.add(pic2);

// ============================================================
// ============================================================
// CLICKABLE MESSAGES — Day and Night variants for Juan's 18th
// ============================================================
const MESSAGES_DAY = [
    {
        name: 'bed', group: bed, emoji: '\u{1F6CF}\uFE0F',
        text: '\u00A1Felices 18, Juan! Los campeones tambi\u00E9n descansan bien. Ma\u00F1ana te espera una nueva aventura. \u2014 Tu padrino.'
    },
    {
        name: 'wardrobe', group: wardrobe, emoji: '\u{1F454}',
        text: 'A los 18 ya eliges qui\u00E9n quieres ser. \u00A1V\u00EDstete como el h\u00E9roe de tu propia historia, Juan!'
    },
    {
        name: 'nightstand', group: ns, emoji: '\u{1F319}',
        text: 'Cada noche que cierras los ojos es el fin de un nivel. Ma\u00F1ana empieza el siguiente. \u00A1t\u00FA puedes, crack!'
    },
    {
        name: 'chair', group: chair, emoji: '\u{1F3AE}',
        text: '\u00A1Esta silla ha visto grandes partidas! Pero s\u00E9 que las mejores victorias de Juan est\u00E1n por venir. \u00A1GG!'
    },
    {
        name: 'desk', group: desk, emoji: '\u{1F5A5}\uFE0F',
        text: '\u00A1Pantallas encendidas, mente encendida! Este escritorio es tu cuartel general. \u00A1\u00FAsalo con prop\u00F3sito, Juan!'
    },
    {
        name: 'shelf', group: shelf, emoji: '\u2764\uFE0F',
        text: 'Te amo hermano. No pasamos mucho tiempo juntos, pero siempre te tengo en mi mente. \u00A1Feliz cumplea\u00F1os!'
    },
    {
        name: 'rug', group: rug, emoji: '\u{1F45F}',
        text: 'Hasta donde pisas tiene estilo, Juan. \u00A1Que cada paso que des en la vida sea con seguridad!'
    },
];

const MESSAGES_NIGHT = [
    {
        name: 'bed', group: bed, emoji: '\u{1F319}',
        text: 'Que sue\u00F1es con tus mejores partidas, Juan. Mereces descansar. Buenas noches, crack. \u2014 Tu padrino.'
    },
    {
        name: 'wardrobe', group: wardrobe, emoji: '\u{1F311}',
        text: 'El cuarto duerme contigo. Ma\u00F1ana hay m\u00E1s mundos por conquistar. \u00A1Buenas noches, Juan!'
    },
    {
        name: 'nightstand', group: ns, emoji: '\u2B50',
        text: 'La noche tambi\u00E9n es tuya. Pero un buen gamer cuida su energ\u00EDa. \u00A1Cierra los ojos y recarga!'
    },
    {
        name: 'chair', group: chair, emoji: '\u{1F634}',
        text: 'La silla te espera ma\u00F1ana. Por ahora, \u00A1a la cama! Los mejores gamers saben cu\u00E1ndo parar.'
    },
    {
        name: 'desk', group: desk, emoji: '\u{1F30C}',
        text: 'Las pantallas pueden esperar. El universo de Juan no se va a ninguna parte. Buenas noches.'
    },
    {
        name: 'shelf', group: shelf, emoji: '\u2764\uFE0F',
        text: 'Incluso de noche pienso en ti, hermano. Que el universo te cuide mientras duermes. Te quiero.'
    },
    {
        name: 'rug', group: rug, emoji: '\u{1F319}',
        text: 'Pasos suaves de noche. As\u00ED me gusta, Juan. \u00A1Duerme bien y ma\u00F1ana pisas fuerte!'
    },
];

const MESSAGES = IS_NIGHT ? MESSAGES_NIGHT : MESSAGES_DAY;

// Assign userData to every mesh (works for Groups and bare Meshes)
MESSAGES.forEach(({ name, group, emoji, text }) => {
    if (!group) return;
    if (group.isMesh) {
        group.userData = { clickable: true, name, emoji, message: text };
    } else {
        group.traverse(child => {
            if (child.isMesh) {
                child.userData = { clickable: true, name, emoji, message: text };
            }
        });
    }
});

// TOAST HELPER
// ============================================================
const toast = document.getElementById('msg-toast');
const toastEm = document.getElementById('msg-emoji');
const toastTx = document.getElementById('msg-text');
const toastCl = document.getElementById('msg-close');
let toastTimer;

function showToast(emoji, text) {
    clearTimeout(toastTimer);
    toastEm.textContent = emoji;
    toastTx.textContent = text;
    toast.classList.remove('hidden');
    toast.classList.add('visible');
    // Auto-dismiss after 6 s
    toastTimer = setTimeout(hideToast, 6000);
}

function hideToast() {
    toast.classList.remove('visible');
    toast.classList.add('hidden');
}

toastCl.addEventListener('click', hideToast);

// ============================================================
// RAYCASTER
// ============================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function castClick(px, py) {
    pointer.x = (px / window.innerWidth) * 2 - 1;
    pointer.y = -(py / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const hit of hits) {
        if (hit.object.userData.clickable) {
            showToast(hit.object.userData.emoji, hit.object.userData.message);
            return;
        }
    }
}

window.addEventListener('click', e => castClick(e.clientX, e.clientY));

// ============================================================
// CAMERA TILT ON MOUSE/TOUCH MOVE
// ============================================================
let targetRotX = 0;
let targetRotY = 0;
let currentRotX = 0;
let currentRotY = 0;

const MAX_TILT = 0.08; // radians

window.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    targetRotY = nx * MAX_TILT;
    targetRotX = -ny * MAX_TILT * 0.5;
});

// Touch: drag = tilt, tap = click
let touchStartX = 0, touchStartY = 0;
window.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });

window.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    const nx = (t.clientX / window.innerWidth - 0.5) * 2;
    const ny = (t.clientY / window.innerHeight - 0.5) * 2;
    targetRotY = nx * MAX_TILT;
    targetRotX = -ny * MAX_TILT * 0.5;
}, { passive: true });

window.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    const dx = Math.abs(t.clientX - touchStartX);
    const dy = Math.abs(t.clientY - touchStartY);
    // Only count as tap if finger barely moved
    if (dx < 8 && dy < 8) castClick(t.clientX, t.clientY);
}, { passive: true });

// ============================================================
// ZOOM — Scroll wheel (desktop) + Pinch (mobile)
// ============================================================
window.addEventListener('wheel', e => {
    e.preventDefault();
    currentFrustum = Math.min(MAX_FRUSTUM, Math.max(MIN_FRUSTUM, currentFrustum + e.deltaY * 0.02));
    applyCameraFrustum();
}, { passive: false });

let pinchStartDist = 0;
window.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
        pinchStartDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
    } else {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }
}, { passive: true });

window.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
        // Pinch zoom
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
        if (pinchStartDist > 0) {
            const delta = (pinchStartDist - dist) * 0.06;
            currentFrustum = Math.min(MAX_FRUSTUM, Math.max(MIN_FRUSTUM, currentFrustum + delta));
            applyCameraFrustum();
            pinchStartDist = dist;
        }
        return;
    }
    // Single finger tilt
    const t = e.touches[0];
    const nx = (t.clientX / window.innerWidth - 0.5) * 2;
    const ny = (t.clientY / window.innerHeight - 0.5) * 2;
    targetRotY = nx * MAX_TILT;
    targetRotX = -ny * MAX_TILT * 0.5;
}, { passive: true });

// ============================================================
// RESIZE HANDLER
// ============================================================
window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Keep mobile zoom out on orientation change
    if (w < 650 && currentFrustum < 22) currentFrustum = 22;
    applyCameraFrustum();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// ============================================================
// ANIMATE
// ============================================================
const baseCamPos = new THREE.Vector3(10, 10, 10);
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();

    // Smooth lerp for mouse-driven tilt
    currentRotY += (targetRotY - currentRotY) * 0.06;
    currentRotX += (targetRotX - currentRotX) * 0.06;

    // Very subtle breathing bob on the room group
    room.rotation.y = currentRotY;
    room.rotation.x = currentRotX;
    room.position.y = Math.sin(elapsed * 0.4) * 0.03;

    renderer.render(scene, camera);
}

animate();
