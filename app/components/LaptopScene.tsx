"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ------------------------------------------------------------------ */
/* Settings you can tweak                                              */
/* ------------------------------------------------------------------ */
const MODEL_URL = "/models/macbook.glb";
const SCREEN_W = 1280; // canvas drawn onto the laptop screen
const SCREEN_H = 826; // same 1.55:1 shape as the real screen, so eyes aren't squashed
const MODEL_WIDTH = 4; // we rescale the model so it is 4 units wide
const FRAME_PADDING = { x: 1.2, y: 1.35 }; // >1 = more empty space around the laptop
const CAMERA_HEIGHT = 0.12; // camera height, as a fraction of model height
const MAX_YAW = 0.35; // how far the laptop turns toward the pointer (radians)
const MAX_PITCH = 0.08;
const GLITCH_MS = 650; // length of the boot -> introduction glitch
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

// The soft glow around each eye.
// size     = how far it spreads, in eye-radii (was 3.4)
// strength = how bright it is at the eye's edge, 0 to 1 (was 0.42)
const EYE_GLOW = { size: 2.0, strength: 0.2 };

type Mood = "idle" | "thinking" | "speaking";
export type Phase = "boot" | "introduction" | "ready";

/* ------------------------------------------------------------------ */
/* A tiny spring: moves a value toward a target with a little bounce.  */
/* This is what makes the eyes feel alive instead of linear.           */
/* ------------------------------------------------------------------ */
class Spring {
  value: number;
  target: number;
  velocity = 0;
  stiffness: number;
  damping: number;

  constructor(initial = 0, stiffness = 140, damping = 16) {
    this.value = initial;
    this.target = initial;
    this.stiffness = stiffness;
    this.damping = damping;
  }

  step(dt: number) {
    const force = (this.target - this.value) * this.stiffness;
    this.velocity += (force - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
    return this.value;
  }

  get settled() {
    return (
      Math.abs(this.target - this.value) < 0.002 &&
      Math.abs(this.velocity) < 0.01
    );
  }
}

function disposeMaterial(material: THREE.Material) {
  for (const v of Object.values(material)) {
    if (v instanceof THREE.Texture) v.dispose();
  }
  material.dispose();
}

/* The screen's dark background, drawn ONCE and reused every frame.
   Cheaper than re-drawing the gradient and specks 60 times a second. */
function makeBackdrop(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return c;

  const base = g.createRadialGradient(
    w * 0.5,
    h * 0.48,
    10,
    w * 0.5,
    h * 0.5,
    w * 0.7,
  );
  base.addColorStop(0, "#0c0d10");
  base.addColorStop(1, "#020203");
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  // faint CRT "dust"
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = Math.random() * 1.4 + 0.3;
    g.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.18})`;
    g.fillRect(x, y, s, s);
  }
  return c;
}

type Props = {
  className?: string;
  /** boot = dark screen + [ CLICK TO START ]; introduction/ready = Grace's eyes */
  phase?: Phase;
  /** called once, when the 3D model has finished loading */
  onLoaded?: () => void;
  /** called when the laptop is clicked/tapped while in the boot phase */
  onStart?: () => void;
};

export default function LaptopScene({
  className = "relative h-full w-full",
  phase = "ready",
  onLoaded,
  onStart,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  // Refs let the big effect below (which runs once) talk to React props.
  const phaseRef = useRef<Phase>(phase);
  const onLoadedRef = useRef(onLoaded);
  const onStartRef = useRef(onStart);
  const controlRef = useRef<{ setPhase: (p: Phase) => void } | null>(null);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
    onStartRef.current = onStart;
  }, [onLoaded, onStart]);

  useEffect(() => {
    phaseRef.current = phase;
    controlRef.current?.setPhase(phase);
  }, [phase]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches;

    /* ---------- the 2D canvas that becomes the laptop screen ---------- */
    const canvas = document.createElement("canvas");
    canvas.width = SCREEN_W;
    canvas.height = SCREEN_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      queueMicrotask(() => setStatus("error"));
      return;
    }
    const backdrop = makeBackdrop(SCREEN_W, SCREEN_H);

    // Spare canvases used only by the glitch effect
    const scratch = document.createElement("canvas");
    scratch.width = SCREEN_W;
    scratch.height = SCREEN_H;
    const scratchCtx = scratch.getContext("2d");
    const tint = document.createElement("canvas");
    tint.width = SCREEN_W;
    tint.height = SCREEN_H;
    const tintCtx = tint.getContext("2d");

    /* ---------- renderer (this can fail if WebGL is unavailable) ---------- */
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setStatus("error"));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    // Soft "studio" reflections so the metal looks like metal
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 5, 6);
    scene.add(key);

    // The canvas -> texture. Default flipY is correct for this model: I checked
    // the screen's UVs and V increases going UP the screen.
    const screenTexture = new THREE.CanvasTexture(canvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.anisotropy = Math.min(
      8,
      renderer.capabilities.getMaxAnisotropy(),
    );

    const group = new THREE.Group(); // we move this, not the model itself
    scene.add(group);
    const modelSize = new THREE.Vector3(MODEL_WIDTH, 2.7, 3.8);

    // Used to find out whether a click landed on the laptop
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    /* ---------- animation state ---------- */
    const eyeX = new Spring(0, 140, 16);
    const eyeY = new Spring(0, 140, 16);
    const blinkSpring = new Spring(0, 420, 24);
    const recoil = new Spring(0, 240, 15);
    const pointer = { x: 0, y: 0 };
    let current: Phase = phaseRef.current;
    let mood: Mood = "idle";
    let yaw = 0;
    let pitch = 0;
    let dirty = true; // true = the screen canvas needs redrawing
    let glitchStart: number | null = null;
    let lastBootDraw = 0;
    let nextBlink = performance.now() + 2400;
    let blinkTimeout: ReturnType<typeof setTimeout> | undefined;

    /* ---------- drawing the screen ---------- */
    function drawBoot(now: number) {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.drawImage(backdrop, 0, 0);

      const pulse = reduced ? 1 : 0.55 + 0.45 * Math.sin(now / 380);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.shadowColor = "rgba(255,255,255,0.5)";
      ctx.shadowBlur = 18;
      ctx.font = `500 ${Math.round(w * 0.028)}px ${MONO}`;
      ctx.fillStyle = `rgba(255,255,255,${pulse})`;
      ctx.fillText("[ CLICK TO START ]", w / 2, h * 0.5);
      ctx.shadowBlur = 0;

      ctx.font = `400 ${Math.round(w * 0.016)}px ${MONO}`;
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillText("SOUND ON", w / 2, h * 0.5 + w * 0.045);
    }

    function drawEyes(pulse: number) {
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const ex = eyeX.value;
      const ey = eyeY.value;

      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(backdrop, 0, 0);

      const centerX = w * 0.5 + ex * w * 0.066;
      const centerY = h * 0.43 - ey * h * 0.064;
      const spacing = w * 0.165;
      const radius = w * 0.07 * (1 + pulse);
      const open = Math.max(0.05, 1 - blinkSpring.value * 0.95);

      for (const side of [-1, 1]) {
        const cx = centerX + side * spacing;

        // 1) soft white glow (not squashed when blinking)
        const bloomR = radius * EYE_GLOW.size;
        const bloom = ctx.createRadialGradient(
          cx,
          centerY,
          radius * 0.6,
          cx,
          centerY,
          bloomR,
        );
        bloom.addColorStop(0, `rgba(255,255,255,${EYE_GLOW.strength})`);
        bloom.addColorStop(
          0.35,
          `rgba(255,255,255,${EYE_GLOW.strength * 0.33})`,
        );
        bloom.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(cx, centerY, bloomR, 0, Math.PI * 2);
        ctx.fill();

        // 2) the eye itself, squashed vertically when blinking
        ctx.save();
        ctx.translate(cx, centerY);
        ctx.scale(1, open);

        // faint orange / blue edge fringe (delete this block for pure white)
        ctx.globalCompositeOperation = "lighter";
        const fringe = radius * 0.045;
        ctx.fillStyle = "rgba(255,90,40,0.3)";
        ctx.beginPath();
        ctx.arc(fringe, 0, radius * 1.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(40,140,255,0.3)";
        ctx.beginPath();
        ctx.arc(-fringe, 0, radius * 1.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";

        // bright white core with a slightly soft edge
        const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.08);
        core.addColorStop(0, "#ffffff");
        core.addColorStop(0.8, "#ffffff");
        core.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    /* The glitch. k goes from 1 (full glitch) down to 0 (clean).
       1) red + cyan colour split  2) sideways slices, some with red bars
       3) red/white scan lines     4) a red flash */
    function applyGlitch(k: number) {
      if (!ctx || !scratchCtx || !tintCtx) return;
      const w = canvas.width;
      const h = canvas.height;
      scratchCtx.drawImage(canvas, 0, 0);

      // 1) Colour split. Multiplying by pure red keeps only the red channel,
      //    pure cyan keeps green + blue. We nudge them in opposite directions.
      const split = 12 * k + Math.random() * 16 * k;
      const ghost = (color: string, dx: number, alpha: number) => {
        tintCtx.globalCompositeOperation = "source-over";
        tintCtx.drawImage(scratch, 0, 0);
        tintCtx.globalCompositeOperation = "multiply";
        tintCtx.fillStyle = color;
        tintCtx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha;
        ctx.drawImage(tint, dx, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      };
      ghost("#ff1a1a", -split, 0.15 + 0.85 * k);
      ghost("#00e5ff", split, 0.6 * k);

      // 2) Sideways slices (about a third get a red bar)
      const strips = 3 + Math.floor(k * 9);
      for (let i = 0; i < strips; i++) {
        const sh = 10 + Math.random() * 70;
        const y = Math.random() * (h - sh);
        const dx = (Math.random() - 0.5) * 180 * k;
        ctx.drawImage(scratch, 0, y, w, sh, dx, y, w, sh);
        if (Math.random() < 0.35) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = `rgba(255,24,24,${0.2 + 0.35 * k})`;
          ctx.fillRect(0, y, w, sh);
          ctx.globalCompositeOperation = "source-over";
        }
      }

      // 3) Scan lines, half red and half white
      for (let i = 0; i < 9; i++) {
        const red = Math.random() < 0.5;
        const a = 0.08 + Math.random() * 0.3 * k;
        ctx.fillStyle = red
          ? `rgba(255,40,40,${a})`
          : `rgba(255,255,255,${a * 0.7})`;
        ctx.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2);
      }

      // 4) Flash
      ctx.fillStyle = `rgba(255,30,30,${0.2 * k * Math.random()})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(255,255,255,${0.1 * k * Math.random()})`;
      ctx.fillRect(0, 0, w, h);
    }

    function drawScreen(now: number, pulse: number) {
      if (!ctx) return;
      const t = glitchStart === null ? 1 : (now - glitchStart) / GLITCH_MS;
      if (t >= 1) glitchStart = null;
      const glitching = glitchStart !== null;

      // First third of the glitch still shows the boot text breaking up,
      // then the eyes take over.
      if (current === "boot" || (glitching && t < 0.35)) drawBoot(now);
      else drawEyes(pulse);

      if (glitching) applyGlitch(1 - t);
      screenTexture.needsUpdate = true;
    }

    function setPhase(next: Phase) {
      if (next === current) return;
      const prev = current;
      current = next;

      if (next === "boot") {
        glitchStart = null;
      } else if (prev === "boot") {
        // Waking up: eyes start closed and open, after a glitch
        if (!reduced) {
          blinkSpring.value = 1;
          blinkSpring.velocity = 0;
          blinkSpring.target = 0;
          glitchStart = performance.now();
        }
        nextBlink = performance.now() + 2600;
      }
      dirty = true;
      if (reduced) renderOnce();
    }
    controlRef.current = { setPhase };

    function blink(now: number) {
      blinkSpring.target = 1;
      clearTimeout(blinkTimeout);
      blinkTimeout = setTimeout(() => {
        blinkSpring.target = 0;
        dirty = true;
      }, 115);
      nextBlink =
        now + (mood === "thinking" ? 1400 : 2400) + Math.random() * 3200;
    }

    function applyGaze() {
      if (mood === "thinking") {
        eyeX.target = -0.6; // glance up and away while "thinking"
        eyeY.target = 0.7;
      } else {
        eyeX.target = pointer.x;
        eyeY.target = pointer.y;
      }
      dirty = true;
    }

    /* ---------- sizing ---------- */
    function renderOnce() {
      if (!loaded) return;
      drawScreen(performance.now(), 0);
      renderer.render(scene, camera);
    }

    function fit() {
      const w = mount!.clientWidth;
      const h = mount!.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const distW = (modelSize.x * FRAME_PADDING.x) / 2 / Math.tan(hFov / 2);
      const distH = (modelSize.y * FRAME_PADDING.y) / 2 / Math.tan(vFov / 2);
      const dist = Math.max(distW, distH) + modelSize.z / 2;

      camera.position.set(0, modelSize.y * CAMERA_HEIGHT, dist);
      camera.lookAt(0, -modelSize.y * 0.02, 0);
      if (reduced) renderOnce();
    }

    /* ---------- render loop (only runs while visible) ---------- */
    let loaded = false;
    let running = false;
    let inView = true;
    let raf = 0;
    let last = performance.now();

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.04));
      last = now;

      if (current !== "boot" && now > nextBlink && blinkSpring.value < 0.05) {
        blink(now);
      }

      eyeX.step(dt);
      eyeY.step(dt);
      blinkSpring.step(dt);
      const scale = 1 + recoil.step(dt) * 0.03;

      const pulse =
        mood === "speaking" ? 0.04 * (0.5 + 0.5 * Math.sin(now / 120)) : 0;

      let needsDraw: boolean;
      if (current === "boot") {
        // The boot text only pulses, so ~16 redraws a second is plenty
        needsDraw = dirty || now - lastBootDraw > 60;
        if (needsDraw) lastBootDraw = now;
      } else {
        needsDraw =
          dirty ||
          glitchStart !== null ||
          !eyeX.settled ||
          !eyeY.settled ||
          !blinkSpring.settled ||
          mood === "speaking";
      }
      if (needsDraw) {
        drawScreen(now, pulse);
        dirty = false;
      }

      const ease = Math.min(1, dt * 4);
      yaw += (pointer.x * MAX_YAW - yaw) * ease;
      pitch += (-pointer.y * MAX_PITCH - pitch) * ease;
      group.rotation.set(pitch, yaw, 0);
      group.scale.setScalar(scale);

      renderer.render(scene, camera);
    }

    function sync() {
      const shouldRun = loaded && inView && !document.hidden && !reduced;
      if (shouldRun && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    }

    /* ---------- events ---------- */
    function onPointerMove(e: PointerEvent) {
      pointer.x = THREE.MathUtils.clamp(
        (e.clientX / window.innerWidth) * 2 - 1,
        -1,
        1,
      );
      pointer.y = THREE.MathUtils.clamp(
        -((e.clientY / window.innerHeight) * 2 - 1),
        -1,
        1,
      );
      applyGaze();
    }
    function onMood(e: Event) {
      mood = (e as CustomEvent<Mood>).detail ?? "idle";
      applyGaze();
    }
    function onTap() {
      recoil.velocity -= 1.5;
      if (current !== "boot") blink(performance.now());
    }
    function onVisibility() {
      sync();
    }

    // Did this pointer event land on the laptop? (a ray from the camera)
    function hitsLaptop(e: MouseEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObject(group, true).length > 0;
    }
    function onCanvasMove(e: PointerEvent) {
      const canStart = loaded && current === "boot";
      renderer.domElement.style.cursor =
        canStart && hitsLaptop(e) ? "pointer" : "";
    }
    function onCanvasClick(e: MouseEvent) {
      if (!loaded || current !== "boot") return;
      if (hitsLaptop(e)) onStartRef.current?.();
    }

    if (!reduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      renderer.domElement.addEventListener("pointerdown", onTap);
    }
    // Starting must work even with reduced motion, so these are always on
    renderer.domElement.addEventListener("pointermove", onCanvasMove);
    renderer.domElement.addEventListener("click", onCanvasClick);
    window.addEventListener("grace:mood", onMood);
    document.addEventListener("visibilitychange", onVisibility);

    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(mount);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    intersectionObserver.observe(mount);

    /* ---------- load the model ---------- */
    let disposed = false;
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder); // needed: the .glb is meshopt-compressed
    loader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        // The screen is the one mesh whose material has an emissive (self-lit) texture.
        const screens: THREE.Mesh[] = [];
        model.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = mesh.material;
          if (
            !Array.isArray(mat) &&
            (mat as THREE.MeshStandardMaterial).emissiveMap
          ) {
            screens.push(mesh);
          }
        });
        for (const mesh of screens) {
          const old = mesh.material as THREE.Material;
          mesh.material = new THREE.MeshBasicMaterial({
            map: screenTexture,
            toneMapped: false, // keep the screen bright, not dimmed by tone mapping
          });
          disposeMaterial(old);
        }

        // Rescale to a known width and center it on the origin
        const box = new THREE.Box3().setFromObject(model);
        model.scale.setScalar(MODEL_WIDTH / box.getSize(new THREE.Vector3()).x);
        box.setFromObject(model);
        model.position.sub(box.getCenter(new THREE.Vector3()));
        box.setFromObject(model);
        box.getSize(modelSize);

        group.add(model);
        loaded = true;
        setStatus("ready");
        fit();
        drawScreen(performance.now(), 0);
        sync();
        onLoadedRef.current?.();
      },
      undefined,
      () => {
        if (!disposed) setStatus("error");
      },
    );

    /* ---------- cleanup (runs when the page unmounts) ---------- */
    return () => {
      disposed = true;
      controlRef.current = null;
      cancelAnimationFrame(raf);
      clearTimeout(blinkTimeout);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("grace:mood", onMood);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("pointerdown", onTap);
      renderer.domElement.removeEventListener("pointermove", onCanvasMove);
      renderer.domElement.removeEventListener("click", onCanvasClick);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        mats.forEach(disposeMaterial);
      });
      screenTexture.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className={className}>
      <div
        ref={mountRef}
        role="img"
        aria-label="A 3D MacBook Pro whose screen shows Grace, an animated assistant with two glowing eyes"
        className="absolute inset-0"
      />

      {status === "loading" && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm opacity-50">
          Loading…
        </p>
      )}
      {status === "error" && (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm opacity-60">
          The 3D view couldn’t load on this device. The chat still works.
        </p>
      )}

      {/* Required by the model’s CC-BY-4.0 licence */}
      <p className="absolute bottom-2 left-3 text-[10px] leading-tight opacity-50">
        3D model: “
        <a
          href="https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          macbook pro M3 16 inch 2024
        </a>
        ” by{" "}
        <a
          href="https://sketchfab.com/jackbaeten"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          jackbaeten
        </a>
        , licensed{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          CC-BY-4.0
        </a>
      </p>
    </div>
  );
}