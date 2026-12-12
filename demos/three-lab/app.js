import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('canvas-container');
const infoTitle = document.getElementById('infoTitle');
const infoMeta = document.getElementById('infoMeta');
const demoSelect = document.getElementById('demoSelect');
const spinBtn = document.getElementById('spinBtn');
const resetBtn = document.getElementById('resetBtn');
const zenBtn = document.getElementById('zenBtn');
const zenRestore = document.getElementById('zenRestore');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const DEFAULT_BG = 0x050508;
const scene = new THREE.Scene();
scene.background = new THREE.Color(DEFAULT_BG);
scene.fog = new THREE.Fog(DEFAULT_BG, 1800, 3800);

const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 1, 5000);
camera.position.set(0, 0, 2400);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 400;
controls.maxDistance = 3800;

const raycaster = new THREE.Raycaster();
raycaster.params.Points.threshold = 18;
raycaster.params.Line.threshold = 14;

const pointer = new THREE.Vector2(99, 99);
let pointerActive = false;
let autoSpin = true;
let activeDemo = null;
let activeKey = 'buffergeometry';

// Shared lighting
const ambientLight = new THREE.AmbientLight(0x444455, 2.2);
scene.add(ambientLight);

const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.4);
dirLight1.position.set(1, 1, 1);
scene.add(dirLight1);

const dirLight2 = new THREE.DirectionalLight(0xdbe8ff, 2.2);
dirLight2.position.set(0, -1, 0);
scene.add(dirLight2);

const clock = new THREE.Clock();

function disposeObject(obj) {
    if (!obj) return;
    obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) {
                child.material.forEach((m) => m.dispose());
            } else {
                child.material.dispose();
            }
        }
    });
}

// ---------------------------------------------------------------------------
// 1. webgl_interactive_buffergeometry (5,000 colored triangles + face raycast)
// ---------------------------------------------------------------------------
function createBufferGeometryDemo() {
    const group = new THREE.Group();
    const triangles = 5000;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(triangles * 3 * 3);
    const normals = new Float32Array(triangles * 3 * 3);
    const colors = new Float32Array(triangles * 3 * 3);

    const color = new THREE.Color();
    const n = 800;
    const n2 = n / 2;
    const d = 120;
    const d2 = d / 2;

    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const pC = new THREE.Vector3();
    const cb = new THREE.Vector3();
    const ab = new THREE.Vector3();

    for (let i = 0; i < positions.length; i += 9) {
        const x = Math.random() * n - n2;
        const y = Math.random() * n - n2;
        const z = Math.random() * n - n2;

        const ax = x + Math.random() * d - d2;
        const ay = y + Math.random() * d - d2;
        const az = z + Math.random() * d - d2;

        const bx = x + Math.random() * d - d2;
        const by = y + Math.random() * d - d2;
        const bz = z + Math.random() * d - d2;

        const cx = x + Math.random() * d - d2;
        const cy = y + Math.random() * d - d2;
        const cz = z + Math.random() * d - d2;

        positions[i] = ax;
        positions[i + 1] = ay;
        positions[i + 2] = az;

        positions[i + 3] = bx;
        positions[i + 4] = by;
        positions[i + 5] = bz;

        positions[i + 6] = cx;
        positions[i + 7] = cy;
        positions[i + 8] = cz;

        pA.set(ax, ay, az);
        pB.set(bx, by, bz);
        pC.set(cx, cy, cz);

        cb.subVectors(pC, pB);
        ab.subVectors(pA, pB);
        cb.cross(ab).normalize();

        const nx = cb.x;
        const ny = cb.y;
        const nz = cb.z;

        normals[i] = nx;
        normals[i + 1] = ny;
        normals[i + 2] = nz;
        normals[i + 3] = nx;
        normals[i + 4] = ny;
        normals[i + 5] = nz;
        normals[i + 6] = nx;
        normals[i + 7] = ny;
        normals[i + 8] = nz;

        const vx = x / n + 0.5;
        const vy = y / n + 0.5;
        const vz = z / n + 0.5;
        color.setRGB(vx, vy, vz);

        colors[i] = color.r;
        colors[i + 1] = color.g;
        colors[i + 2] = color.b;
        colors[i + 3] = color.r;
        colors[i + 4] = color.g;
        colors[i + 5] = color.b;
        colors[i + 6] = color.r;
        colors[i + 7] = color.g;
        colors[i + 8] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();

    const material = new THREE.MeshPhongMaterial({
        color: 0xaaaaaa,
        specular: 0xffffff,
        shininess: 250,
        side: THREE.DoubleSide,
        vertexColors: true
    });

    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 3), 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(lineGeo, lineMat);
    line.visible = false;
    group.add(line);

    const defaultMeta = '5,000 triangles · hover to inspect';

    return {
        title: 'Interactive BufferGeometry',
        defaultMeta,
        cameraPos: [0, 0, 2400],
        group,
        update(dt, elapsed) {
            if (autoSpin) {
                mesh.rotation.x = elapsed * 0.15;
                mesh.rotation.y = elapsed * 0.25;
            }
            line.rotation.copy(mesh.rotation);

            if (!pointerActive) {
                line.visible = false;
                return;
            }

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObject(mesh);

            if (intersects.length > 0) {
                const intersect = intersects[0];
                const face = intersect.face;
                const linePos = line.geometry.attributes.position;
                const meshPos = mesh.geometry.attributes.position;

                linePos.copyAt(0, meshPos, face.a);
                linePos.copyAt(1, meshPos, face.b);
                linePos.copyAt(2, meshPos, face.c);
                linePos.copyAt(3, meshPos, face.a);
                linePos.needsUpdate = true;

                line.visible = true;
                infoMeta.textContent = `triangle #${intersect.faceIndex.toLocaleString()} · dist ${Math.round(intersect.distance)}`;
            } else {
                line.visible = false;
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 2. webgl_interactive_cubes (floating cubes + hover emissive + click spin)
// ---------------------------------------------------------------------------
function createCubesDemo() {
    const group = new THREE.Group();
    const count = 650;
    const boxGeo = new THREE.BoxGeometry(26, 26, 26);
    const cubes = [];
    let hovered = null;

    for (let i = 0; i < count; i++) {
        const hue = (i / count) * 0.85 + 0.05;
        const mat = new THREE.MeshLambertMaterial({
            color: new THREE.Color().setHSL(hue, 0.72, 0.56)
        });
        const cube = new THREE.Mesh(boxGeo, mat);

        cube.position.set(
            (Math.random() - 0.5) * 900,
            (Math.random() - 0.5) * 900,
            (Math.random() - 0.5) * 900
        );
        cube.rotation.set(
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2
        );
        const s = 0.65 + Math.random() * 1.15;
        cube.scale.set(s, s, s);
        cube.userData = { baseScale: s, spinBoost: 0, index: i };

        group.add(cube);
        cubes.push(cube);
    }

    const defaultMeta = `${count} cubes · hover to highlight, click to spin`;

    function onClick() {
        if (hovered) {
            hovered.userData.spinBoost = 9.0;
        }
    }
    renderer.domElement.addEventListener('click', onClick);

    return {
        title: 'Interactive Cubes',
        defaultMeta,
        cameraPos: [0, 0, 1850],
        group,
        cleanup() {
            renderer.domElement.removeEventListener('click', onClick);
        },
        update(dt) {
            if (autoSpin) {
                group.rotation.y += dt * 0.14;
                group.rotation.x += dt * 0.05;
            }

            for (let i = 0; i < cubes.length; i++) {
                const c = cubes[i];
                if (c.userData.spinBoost > 0.01) {
                    c.rotation.x += dt * c.userData.spinBoost;
                    c.rotation.y += dt * c.userData.spinBoost * 1.2;
                    c.userData.spinBoost *= Math.pow(0.25, dt);
                }
            }

            if (!pointerActive) return;

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObjects(cubes, false);

            if (intersects.length > 0) {
                const hit = intersects[0].object;
                if (hovered !== hit) {
                    if (hovered) {
                        hovered.material.emissive.setHex(0x000000);
                        const bs = hovered.userData.baseScale;
                        hovered.scale.set(bs, bs, bs);
                    }
                    hovered = hit;
                    hovered.material.emissive.setHex(0x553366);
                    const bs = hovered.userData.baseScale * 1.28;
                    hovered.scale.set(bs, bs, bs);
                }
                infoMeta.textContent = `cube #${hovered.userData.index} · click to spin`;
            } else if (hovered) {
                hovered.material.emissive.setHex(0x000000);
                const bs = hovered.userData.baseScale;
                hovered.scale.set(bs, bs, bs);
                hovered = null;
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 3. webgl_buffergeometry_points (20,000 colored particles + raycast marker)
// ---------------------------------------------------------------------------
function createPointsDemo() {
    const group = new THREE.Group();
    const particles = 20000;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particles * 3);
    const colors = new Float32Array(particles * 3);
    const color = new THREE.Color();

    const n = 950;
    const n2 = n / 2;

    for (let i = 0; i < positions.length; i += 3) {
        const x = Math.random() * n - n2;
        const y = Math.random() * n - n2;
        const z = Math.random() * n - n2;

        positions[i] = x;
        positions[i + 1] = y;
        positions[i + 2] = z;

        const vx = x / n + 0.5;
        const vy = y / n + 0.5;
        const vz = z / n + 0.5;
        color.setRGB(vx, vy, vz);

        colors[i] = color.r;
        colors[i + 1] = color.g;
        colors[i + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();

    const material = new THREE.PointsMaterial({
        size: 13,
        vertexColors: true,
        transparent: true,
        opacity: 0.9
    });

    const points = new THREE.Points(geometry, material);
    group.add(points);

    const marker = new THREE.Mesh(
        new THREE.SphereGeometry(14, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
    );
    marker.visible = false;
    group.add(marker);

    const defaultMeta = '20,000 points · hover to sample';

    return {
        title: 'BufferGeometry Points',
        defaultMeta,
        cameraPos: [0, 0, 2350],
        group,
        update(dt, elapsed) {
            if (autoSpin) {
                points.rotation.x = elapsed * 0.16;
                points.rotation.y = elapsed * 0.28;
            }

            if (!pointerActive) {
                marker.visible = false;
                return;
            }

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObject(points);

            if (intersects.length > 0) {
                const hit = intersects[0];
                marker.position.copy(hit.point);
                marker.visible = true;
                infoMeta.textContent = `point #${hit.index.toLocaleString()} · dist ${Math.round(hit.distance)}`;
            } else {
                marker.visible = false;
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 4. webgl_buffergeometry_lines (10,000-vertex 3D colorful line ribbon)
// ---------------------------------------------------------------------------
function createLinesDemo() {
    const group = new THREE.Group();
    const segments = 10000;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(segments * 3);
    const colors = new Float32Array(segments * 3);
    const color = new THREE.Color();

    const r = 520;
    for (let i = 0; i < segments; i++) {
        const t = i / segments;
        const angle = t * Math.PI * 64;
        const spiral = Math.sin(t * Math.PI * 10);

        const x = Math.cos(angle) * r * (0.45 + 0.55 * spiral) + (Math.random() - 0.5) * 18;
        const y = (t - 0.5) * 900 + Math.cos(angle * 0.35) * 60;
        const z = Math.sin(angle) * r * (0.45 + 0.55 * spiral) + (Math.random() - 0.5) * 18;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        color.setHSL((t * 1.2) % 1.0, 0.85, 0.58);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();

    const material = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85
    });

    const line = new THREE.Line(geometry, material);
    group.add(line);

    const marker = new THREE.Mesh(
        new THREE.SphereGeometry(12, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    marker.visible = false;
    group.add(marker);

    const defaultMeta = '10,000 line vertices · drag to orbit';

    return {
        title: 'BufferGeometry Lines',
        defaultMeta,
        cameraPos: [0, 120, 2150],
        group,
        update(dt, elapsed) {
            if (autoSpin) {
                line.rotation.x = elapsed * 0.14;
                line.rotation.y = elapsed * 0.24;
            }

            if (!pointerActive) {
                marker.visible = false;
                return;
            }

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObject(line);

            if (intersects.length > 0) {
                const hit = intersects[0];
                marker.position.copy(hit.point);
                marker.visible = true;
                infoMeta.textContent = `vertex #${hit.index.toLocaleString()} · dist ${Math.round(hit.distance)}`;
            } else {
                marker.visible = false;
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 5. webgl_instancing_raycast (10x10x10 InstancedMesh icosahedrons + paint)
// ---------------------------------------------------------------------------
function createInstancingRaycastDemo() {
    const group = new THREE.Group();
    const amount = 10;
    const count = amount * amount * amount;
    const spacing = 54;
    const offset = (amount - 1) * spacing * 0.5;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x667799, 2.2);
    hemiLight.position.set(0, 1, 0);
    group.add(hemiLight);

    const geometry = new THREE.IcosahedronGeometry(19, 3);
    const material = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        shininess: 90
    });

    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const matrix = new THREE.Matrix4();
    const white = new THREE.Color(0xffffff);
    const color = new THREE.Color();

    let idx = 0;
    for (let x = 0; x < amount; x++) {
        for (let y = 0; y < amount; y++) {
            for (let z = 0; z < amount; z++) {
                matrix.setPosition(
                    x * spacing - offset,
                    y * spacing - offset,
                    z * spacing - offset
                );
                mesh.setMatrixAt(idx, matrix);
                mesh.setColorAt(idx, white);
                idx++;
            }
        }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    group.add(mesh);

    let paintedCount = 0;
    let lastHoveredId = -1;
    const defaultMeta = '1,000 instances · hover to paint';

    function onClick() {
        if (lastHoveredId >= 0) {
            mesh.setColorAt(lastHoveredId, color.setHex(Math.random() * 0xffffff));
            mesh.instanceColor.needsUpdate = true;
        }
    }
    renderer.domElement.addEventListener('click', onClick);

    return {
        title: 'Instancing Raycast',
        defaultMeta,
        cameraPos: [760, 560, 960],
        group,
        cleanup() {
            renderer.domElement.removeEventListener('click', onClick);
        },
        update(dt) {
            if (autoSpin) {
                group.rotation.y += dt * 0.16;
                group.rotation.x += dt * 0.05;
            }

            if (!pointerActive) {
                lastHoveredId = -1;
                return;
            }

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObject(mesh);

            if (intersects.length > 0) {
                const instanceId = intersects[0].instanceId;
                lastHoveredId = instanceId;
                mesh.getColorAt(instanceId, color);

                if (color.equals(white)) {
                    mesh.setColorAt(instanceId, color.setHex(Math.random() * 0xffffff));
                    mesh.instanceColor.needsUpdate = true;
                    paintedCount++;
                }

                infoMeta.textContent = `instance #${instanceId} · ${paintedCount.toLocaleString()}/1,000 painted`;
            } else {
                lastHoveredId = -1;
                infoMeta.textContent = paintedCount > 0
                    ? `${paintedCount.toLocaleString()}/1,000 painted · click to repaint`
                    : defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 6. webgl_interactive_raycasting_points (3 wave point clouds + trail spheres)
// ---------------------------------------------------------------------------
function createRaycastingPointsDemo() {
    const group = new THREE.Group();
    const width = 64;
    const length = 96;
    const pointclouds = [];

    function generatePointCloudGeometry(color, w, l) {
        const geometry = new THREE.BufferGeometry();
        const numPoints = w * l;
        const positions = new Float32Array(numPoints * 3);
        const colors = new Float32Array(numPoints * 3);

        let k = 0;
        for (let i = 0; i < w; i++) {
            for (let j = 0; j < l; j++) {
                const u = i / w - 0.5;
                const v = j / l - 0.5;
                const x = u * 420;
                const y = (Math.cos(u * Math.PI * 4) + Math.sin(v * Math.PI * 8)) * 22;
                const z = v * 620;

                positions[3 * k] = x;
                positions[3 * k + 1] = y;
                positions[3 * k + 2] = z;

                const intensity = (y / 22 + 2.2) / 4.2;
                colors[3 * k] = color.r * intensity;
                colors[3 * k + 1] = color.g * intensity;
                colors[3 * k + 2] = color.b * intensity;
                k++;
            }
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.computeBoundingBox();
        return geometry;
    }

    const specs = [
        { color: new THREE.Color(0xff4d6d), x: -460 },
        { color: new THREE.Color(0x4cc9f0), x: 0 },
        { color: new THREE.Color(0xb5ff4d), x: 460 }
    ];

    specs.forEach((s) => {
        const geo = generatePointCloudGeometry(s.color, width, length);
        const mat = new THREE.PointsMaterial({ size: 8, vertexColors: true });
        const pc = new THREE.Points(geo, mat);
        pc.position.x = s.x;
        group.add(pc);
        pointclouds.push(pc);
    });

    const spheres = [];
    const sphereGeo = new THREE.SphereGeometry(12, 16, 16);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 40; i++) {
        const s = new THREE.Mesh(sphereGeo, sphereMat);
        s.visible = false;
        group.add(s);
        spheres.push(s);
    }

    let spheresIndex = 0;
    let toggle = 0;
    const defaultMeta = '18,432 points · hover to leave markers';

    return {
        title: 'Raycasting Points',
        defaultMeta,
        cameraPos: [0, 520, 1280],
        group,
        update(dt) {
            if (autoSpin) {
                group.rotation.y += dt * 0.14;
            }

            toggle += dt;

            for (let i = 0; i < spheres.length; i++) {
                const s = spheres[i];
                if (s.visible) {
                    s.scale.multiplyScalar(Math.pow(0.45, dt));
                    if (s.scale.x < 0.08) s.visible = false;
                }
            }

            if (!pointerActive) return;

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObjects(pointclouds, false);

            if (intersects.length > 0 && toggle > 0.02) {
                const hit = intersects[0];
                const sphere = spheres[spheresIndex];
                const localPt = group.worldToLocal(hit.point.clone());
                sphere.position.copy(localPt);
                sphere.scale.set(1, 1, 1);
                sphere.visible = true;
                spheresIndex = (spheresIndex + 1) % spheres.length;
                toggle = 0;
                infoMeta.textContent = `point #${hit.index.toLocaleString()} · dist ${Math.round(hit.distance)}`;
            } else if (intersects.length === 0) {
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 7. webgl_interactive_points (custom ShaderMaterial points + hover scale)
// ---------------------------------------------------------------------------
function createInteractivePointsDemo() {
    const group = new THREE.Group();
    const PARTICLE_SIZE = 28;

    const baseGeo = new THREE.BoxGeometry(520, 520, 520, 14, 14, 14);
    const posAttr = baseGeo.getAttribute('position');

    // Deduplicate vertices for clean grid points
    const uniquePositions = [];
    const seen = new Set();
    for (let i = 0; i < posAttr.count; i++) {
        const x = Math.round(posAttr.getX(i) * 10) / 10;
        const y = Math.round(posAttr.getY(i) * 10) / 10;
        const z = Math.round(posAttr.getZ(i) * 10) / 10;
        const key = `${x},${y},${z}`;
        if (!seen.has(key)) {
            seen.add(key);
            uniquePositions.push(x, y, z);
        }
    }
    baseGeo.dispose();

    const count = uniquePositions.length / 3;
    const positions = new Float32Array(uniquePositions);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
        color.setHSL(0.02 + 0.65 * (i / count), 0.9, 0.56);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
        sizes[i] = PARTICLE_SIZE * 0.55;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
        uniforms: {
            color: { value: new THREE.Color(0xffffff) }
        },
        vertexShader: `
            attribute float size;
            attribute vec3 customColor;
            varying vec3 vColor;
            void main() {
                vColor = customColor;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (520.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform vec3 color;
            varying vec3 vColor;
            void main() {
                vec2 cxy = 2.0 * gl_PointCoord - 1.0;
                float r = dot(cxy, cxy);
                if (r > 1.0) discard;
                float alpha = smoothstep(1.0, 0.25, r);
                gl_FragColor = vec4(color * vColor, alpha);
            }
        `,
        transparent: true,
        depthWrite: false
    });

    const particles = new THREE.Points(geometry, material);
    group.add(particles);

    let hoveredIdx = -1;
    const defaultMeta = `${count.toLocaleString()} shader points · hover to magnify`;

    return {
        title: 'Interactive Points',
        defaultMeta,
        cameraPos: [0, 0, 1450],
        group,
        update(dt) {
            if (autoSpin) {
                particles.rotation.x += dt * 0.12;
                particles.rotation.y += dt * 0.22;
            }

            const sizeAttr = geometry.attributes.size;
            if (!pointerActive) {
                if (hoveredIdx !== -1) {
                    sizeAttr.array[hoveredIdx] = PARTICLE_SIZE * 0.55;
                    sizeAttr.needsUpdate = true;
                    hoveredIdx = -1;
                }
                return;
            }

            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObject(particles);

            if (intersects.length > 0) {
                const idx = intersects[0].index;
                if (hoveredIdx !== idx) {
                    if (hoveredIdx !== -1) {
                        sizeAttr.array[hoveredIdx] = PARTICLE_SIZE * 0.55;
                    }
                    hoveredIdx = idx;
                    sizeAttr.array[hoveredIdx] = PARTICLE_SIZE * 1.9;
                    sizeAttr.needsUpdate = true;
                }
                infoMeta.textContent = `point #${hoveredIdx.toLocaleString()} · magnified`;
            } else if (hoveredIdx !== -1) {
                sizeAttr.array[hoveredIdx] = PARTICLE_SIZE * 0.55;
                sizeAttr.needsUpdate = true;
                hoveredIdx = -1;
                infoMeta.textContent = defaultMeta;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 8. webgl_interactive_voxelpainter (snap-to-grid voxel builder)
// ---------------------------------------------------------------------------
function createVoxelPainterDemo() {
    const group = new THREE.Group();
    const voxelSize = 50;
    const objects = [];

    const gridHelper = new THREE.GridHelper(1000, 20, 0x3b4252, 0x1e222d);
    group.add(gridHelper);

    const planeGeo = new THREE.PlaneGeometry(1000, 1000);
    planeGeo.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(
        planeGeo,
        new THREE.MeshBasicMaterial({ visible: false })
    );
    group.add(plane);
    objects.push(plane);

    const rollOverGeo = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize);
    const rollOverMat = new THREE.MeshBasicMaterial({
        color: 0xff4d6d,
        opacity: 0.45,
        transparent: true
    });
    const rollOverMesh = new THREE.Mesh(rollOverGeo, rollOverMat);
    rollOverMesh.visible = false;
    group.add(rollOverMesh);

    const cubeGeo = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize);
    const palette = [0xf4a261, 0x2a9d8f, 0xe76f51, 0x4cc9f0, 0xe9c46a, 0x9b5de5];
    let colorIdx = 0;
    let voxelCount = 0;

    // Seed a few starter voxels so the canvas feels alive right away
    const starterCoords = [
        [0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]
    ];
    starterCoords.forEach(([gx, gy, gz]) => {
        const mat = new THREE.MeshLambertMaterial({ color: palette[colorIdx++ % palette.length] });
        const voxel = new THREE.Mesh(cubeGeo, mat);
        voxel.position.set(gx * voxelSize + 25, gy * voxelSize + 25, gz * voxelSize + 25);
        group.add(voxel);
        objects.push(voxel);
        voxelCount++;
    });

    let downPos = null;
    let isShiftDown = false;

    function onKeyDown(e) {
        if (e.key === 'Shift') isShiftDown = true;
    }
    function onKeyUp(e) {
        if (e.key === 'Shift') isShiftDown = false;
    }
    function onPointerDown(e) {
        downPos = { x: e.clientX, y: e.clientY };
    }
    function onPointerUp(e) {
        if (!downPos) return;
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        downPos = null;
        if (dist > 6) return; // Ignore orbit drags

        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(objects, false);
        if (intersects.length === 0) return;

        const intersect = intersects[0];
        if (isShiftDown) {
            if (intersect.object !== plane) {
                group.remove(intersect.object);
                intersect.object.material.dispose();
                objects.splice(objects.indexOf(intersect.object), 1);
                voxelCount--;
            }
        } else {
            const mat = new THREE.MeshLambertMaterial({ color: palette[colorIdx++ % palette.length] });
            const voxel = new THREE.Mesh(cubeGeo, mat);
            voxel.position.copy(intersect.point).add(intersect.face.normal);
            voxel.position.divideScalar(voxelSize).floor().multiplyScalar(voxelSize).addScalar(voxelSize / 2);
            group.add(voxel);
            objects.push(voxel);
            voxelCount++;
        }
        infoMeta.textContent = `${voxelCount} voxels · click to add, Shift+click to delete`;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const defaultMeta = `${voxelCount} voxels · click to add, Shift+click to delete`;

    return {
        title: 'Voxel Painter',
        defaultMeta,
        bgColor: 0x0e1118,
        fog: new THREE.Fog(0x0e1118, 1600, 4000),
        cameraPos: [620, 720, 960],
        group,
        cleanup() {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            renderer.domElement.removeEventListener('pointerdown', onPointerDown);
            renderer.domElement.removeEventListener('pointerup', onPointerUp);
        },
        update() {
            if (!pointerActive) {
                rollOverMesh.visible = false;
                return;
            }
            raycaster.setFromCamera(pointer, camera);
            const intersects = raycaster.intersectObjects(objects, false);
            if (intersects.length > 0) {
                const intersect = intersects[0];
                rollOverMesh.position.copy(intersect.point).add(intersect.face.normal);
                rollOverMesh.position.divideScalar(voxelSize).floor().multiplyScalar(voxelSize).addScalar(voxelSize / 2);
                rollOverMesh.visible = !isShiftDown;
            } else {
                rollOverMesh.visible = false;
            }
        }
    };
}

// ---------------------------------------------------------------------------
// 9. webgl_lights_hemisphere (sky dome shader + hemisphere light + soaring bird)
// ---------------------------------------------------------------------------
function createHemisphereLightDemo() {
    const group = new THREE.Group();

    const themes = [
        { name: 'Daylight', top: 0x0077ff, bottom: 0xffffff, ground: 0xd9cbb8, skyH: 0.6, skyS: 1, skyL: 0.65, gndH: 0.095, gndS: 0.9, gndL: 0.75 },
        { name: 'Golden Hour', top: 0x2c3e75, bottom: 0xffb07c, ground: 0x8f6b58, skyH: 0.08, skyS: 0.95, skyL: 0.62, gndH: 0.05, gndS: 0.6, gndL: 0.35 },
        { name: 'Twilight', top: 0x090d24, bottom: 0x563d7c, ground: 0x241e33, skyH: 0.72, skyS: 0.7, skyL: 0.55, gndH: 0.68, gndS: 0.4, gndL: 0.2 }
    ];
    let themeIdx = 0;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 2.2);
    hemiLight.position.set(0, 200, 0);
    group.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4e0, 2.4);
    sunLight.position.set(-180, 320, 180);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 50;
    sunLight.shadow.camera.far = 1200;
    const d = 320;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    group.add(sunLight);

    // Sky dome shader
    const skyGeo = new THREE.SphereGeometry(2600, 32, 15);
    const skyUniforms = {
        topColor: { value: new THREE.Color(themes[0].top) },
        bottomColor: { value: new THREE.Color(themes[0].bottom) },
        offset: { value: 120 },
        exponent: { value: 0.65 }
    };
    const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        vertexShader: `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 bottomColor;
            uniform float offset;
            uniform float exponent;
            varying vec3 vWorldPosition;
            void main() {
                float h = normalize(vWorldPosition + offset).y;
                gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
            }
        `,
        side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    group.add(sky);

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(5000, 5000);
    const groundMat = new THREE.MeshLambertMaterial({ color: themes[0].ground });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -110;
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    // Stylized geometric soaring bird (flamingo-inspired low-poly sculpture)
    const bird = new THREE.Group();
    const birdMat = new THREE.MeshPhongMaterial({ color: 0xff6b8b, flatShading: true, shininess: 40 });
    const wingMat = new THREE.MeshPhongMaterial({ color: 0xff8fab, flatShading: true, side: THREE.DoubleSide });

    const body = new THREE.Mesh(new THREE.ConeGeometry(28, 120, 6), birdMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    bird.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(8, 14, 75, 6), birdMat);
    neck.position.set(0, 22, 68);
    neck.rotation.x = Math.PI / 3;
    neck.castShadow = true;
    bird.add(neck);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(16, 0), birdMat);
    head.position.set(0, 44, 106);
    head.castShadow = true;
    bird.add(head);

    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        0, 0, 35,
        150, 12, -10,
        0, 0, -40
    ]), 3));
    wingGeo.computeVertexNormals();

    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(14, 6, 0);
    leftWing.castShadow = true;
    bird.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.scale.x = -1;
    rightWing.position.set(-14, 6, 0);
    rightWing.castShadow = true;
    bird.add(rightWing);

    bird.position.y = 45;
    group.add(bird);

    function applyTheme(idx) {
        const t = themes[idx];
        skyUniforms.topColor.value.setHex(t.top);
        skyUniforms.bottomColor.value.setHex(t.bottom);
        groundMat.color.setHex(t.ground);
        hemiLight.color.setHSL(t.skyH, t.skyS, t.skyL);
        hemiLight.groundColor.setHSL(t.gndH, t.gndS, t.gndL);
        scene.background.setHex(t.bottom);
        scene.fog = new THREE.Fog(t.bottom, 600, 2800);
        infoMeta.textContent = `${t.name} · click to cycle sky`;
    }

    applyTheme(themeIdx);

    let downPos = null;
    function onPointerDown(e) {
        downPos = { x: e.clientX, y: e.clientY };
    }
    function onPointerUp(e) {
        if (!downPos) return;
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        downPos = null;
        if (dist > 6) return;
        themeIdx = (themeIdx + 1) % themes.length;
        applyTheme(themeIdx);
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    return {
        title: 'Hemisphere Light',
        defaultMeta: 'Daylight · click to cycle sky',
        bgColor: themes[0].bottom,
        fog: new THREE.Fog(themes[0].bottom, 600, 2800),
        cameraPos: [260, 120, 480],
        group,
        cleanup() {
            renderer.domElement.removeEventListener('pointerdown', onPointerDown);
            renderer.domElement.removeEventListener('pointerup', onPointerUp);
        },
        update(dt, elapsed) {
            const flap = Math.sin(elapsed * 4.2) * 0.42;
            leftWing.rotation.z = flap;
            rightWing.rotation.z = -flap;
            bird.position.y = 45 + Math.sin(elapsed * 4.2 - 0.5) * 14;
            if (autoSpin) {
                bird.rotation.y += dt * 0.35;
            }
        }
    };
}

const DEMOS = {
    buffergeometry: createBufferGeometryDemo,
    instancing: createInstancingRaycastDemo,
    raycasting_points: createRaycastingPointsDemo,
    interactive_points: createInteractivePointsDemo,
    voxelpainter: createVoxelPainterDemo,
    hemisphere: createHemisphereLightDemo,
    cubes: createCubesDemo,
    points: createPointsDemo,
    lines: createLinesDemo
};

function loadDemo(key) {
    if (!DEMOS[key]) return;

    if (activeDemo) {
        if (activeDemo.cleanup) activeDemo.cleanup();
        scene.remove(activeDemo.group);
        disposeObject(activeDemo.group);
    }

    activeKey = key;
    activeDemo = DEMOS[key]();
    scene.add(activeDemo.group);

    scene.background.setHex(activeDemo.bgColor ?? DEFAULT_BG);
    scene.fog = activeDemo.fog ?? new THREE.Fog(DEFAULT_BG, 1800, 3800);

    camera.position.set(...activeDemo.cameraPos);
    controls.target.set(0, 0, 0);
    controls.update();

    infoTitle.textContent = activeDemo.title;
    infoMeta.textContent = activeDemo.defaultMeta;

    demoSelect.value = key;
}

// Events
window.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    pointerActive = true;
});

window.addEventListener('pointerleave', () => {
    pointerActive = false;
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

demoSelect.addEventListener('change', () => loadDemo(demoSelect.value));

spinBtn.addEventListener('click', () => {
    autoSpin = !autoSpin;
    spinBtn.textContent = `Spin: ${autoSpin ? 'On' : 'Off'}`;
});

resetBtn.addEventListener('click', () => {
    if (!activeDemo) return;
    camera.position.set(...activeDemo.cameraPos);
    controls.target.set(0, 0, 0);
    controls.update();
});

function toggleZen() {
    document.body.classList.toggle('zen');
}

zenBtn.addEventListener('click', toggleZen);
zenRestore.addEventListener('click', toggleZen);

window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
        toggleZen();
    } else if (e.key === ' ') {
        e.preventDefault();
        spinBtn.click();
    }
});

// Start with webgl_interactive_buffergeometry
loadDemo(activeKey);

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    controls.update();
    if (activeDemo) {
        activeDemo.update(dt, elapsed);
    }
    renderer.render(scene, camera);
}

animate();
