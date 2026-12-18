import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface NeuralSphere3DProps {
  scrollProgressRef?: React.MutableRefObject<number>;
  className?: string;
}

const SphereFallbackVisual: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black select-none"
      onPointerMove={(e) => {
        if (reducedMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        setTilt({ x: ny * -8, y: nx * 10 });
      }}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
    >
      <div
        className="relative h-[300px] w-[300px] sm:h-[420px] sm:w-[420px] lg:h-[520px] lg:w-[520px] transition-transform duration-300 ease-out"
        style={{
          transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* Outer atmospheric halo */}
        <div
          className="absolute inset-0 rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 38% 32%, rgba(255,255,255,0.22) 0%, rgba(161,161,170,0.08) 48%, transparent 72%)',
          }}
        />
        {/* Chrome sculptural sphere */}
        <div
          className="absolute inset-[14%] rounded-full border border-white/25 shadow-[0_0_90px_rgba(255,255,255,0.12)]"
          style={{
            background:
              'radial-gradient(circle at 32% 28%, #ffffff 0%, #d4d4d8 18%, #52525b 42%, #18181b 68%, #050507 88%, #a1a1aa 100%)',
          }}
        />
        {/* Precision orbital rings */}
        <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full opacity-55" aria-hidden="true">
          <ellipse
            cx="200"
            cy="200"
            rx="178"
            ry="66"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1"
            transform="rotate(-18 200 200)"
          />
          <ellipse
            cx="200"
            cy="200"
            rx="188"
            ry="58"
            fill="none"
            stroke="rgba(161,161,170,0.26)"
            strokeWidth="0.9"
            transform="rotate(24 200 200)"
          />
        </svg>
      </div>
    </div>
  );
};

function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') return { supported: false, isSoftwareGl: true };
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const NeuralSphere3D: React.FC<NeuralSphere3DProps> = ({
  scrollProgressRef,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const isReduced = Boolean(mql?.matches);
    setReducedMotion(isReduced);

    const { supported, isSoftwareGl } = detectWebGLSupport();
    const container = mountRef.current;
    if (!supported || !container) {
      setFallbackActive(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    let disposed = false;

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;

    try {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const isCompact = width < 768;

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 1);

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setFallbackActive(true);
      };
      const onContextRestored = () => {
        setFallbackActive(false);
      };
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);
      scene.fog = new THREE.FogExp2(0x000000, 0.042);

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.15, isCompact ? 7.6 : 6.2);

      // Studio environment reflections for high-metalness chrome
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Balanced 3-point monochrome studio lighting rig
      const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x050507, 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
      keyLight.position.set(4.5, 5.2, 4.2);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe4e4e7, 2.6);
      rimLight.position.set(-4.5, -2.2, -4.8);
      scene.add(rimLight);

      const accentPoint = new THREE.PointLight(0xdbeafe, 16, 18, 1.8);
      accentPoint.position.set(-3.2, 2.6, 2.8);
      scene.add(accentPoint);

      // Composite Multi-Part Learning Core Assembly (THREE.Group)
      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      // 1. Primary sculpted liquid-chrome sphere (extended via onBeforeCompile for calm breathing surface)
      const shaderUniforms = { uTime: { value: 0 } };
      const sphereGeo = new THREE.SphereGeometry(1.44, isCompact ? 48 : 72, isCompact ? 48 : 72);
      disposableGeometries.push(sphereGeo);

      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xe4e4e7,
        metalness: 0.97,
        roughness: 0.075,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.9,
      });
      chromeMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = shaderUniforms.uTime;
        shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
          '#include <begin_vertex>',
          `
            #include <begin_vertex>
            float ripple = sin(position.x * 2.6 + uTime * 0.85) * cos(position.y * 2.4 - uTime * 0.7) * sin(position.z * 2.2 + uTime * 0.6);
            transformed += normal * ripple * 0.032;
          `
        );
      };
      disposableMaterials.push(chromeMat);

      const coreSphere = new THREE.Mesh(sphereGeo, chromeMat);
      rootGroup.add(coreSphere);

      // 2. Machined dark graphite collar ring (roughness >= 0.25 contrast vs chrome)
      const collarGeo = new THREE.TorusGeometry(1.48, 0.032, 24, 120);
      disposableGeometries.push(collarGeo);
      const collarMat = new THREE.MeshStandardMaterial({
        color: 0x18181b,
        metalness: 0.82,
        roughness: 0.38,
        envMapIntensity: 1.1,
      });
      disposableMaterials.push(collarMat);
      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.rotation.set(0.42, 0.25, 0.14);
      rootGroup.add(collarMesh);

      // 3. Precision tilted silver orbital ring
      const ring1Geo = new THREE.TorusGeometry(2.08, 0.013, 18, 128);
      disposableGeometries.push(ring1Geo);
      const ring1Mat = new THREE.MeshStandardMaterial({
        color: 0xd4d4d8,
        metalness: 0.92,
        roughness: 0.2,
        envMapIntensity: 1.4,
      });
      disposableMaterials.push(ring1Mat);
      const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
      ring1.rotation.set(Math.PI / 2.4, 0.32, 0.12);
      rootGroup.add(ring1);

      // 4. Outer titanium counter-ring
      const ring2Geo = new THREE.TorusGeometry(2.5, 0.0085, 16, 128);
      disposableGeometries.push(ring2Geo);
      const ring2Mat = new THREE.MeshStandardMaterial({
        color: 0x71717a,
        metalness: 0.86,
        roughness: 0.32,
      });
      disposableMaterials.push(ring2Mat);
      const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
      ring2.rotation.set(-Math.PI / 3.1, -0.45, -0.2);
      rootGroup.add(ring2);

      // 5. Orbiting knowledge satellites + 6. Neural connection lines
      const nodeCount = isCompact ? 4 : 6;
      const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
      disposableGeometries.push(nodeGeo);
      const nodeChromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f4f5,
        metalness: 0.94,
        roughness: 0.12,
        clearcoat: 0.8,
      });
      const nodeObsidianMat = new THREE.MeshStandardMaterial({
        color: 0x27272a,
        metalness: 0.4,
        roughness: 0.42,
      });
      disposableMaterials.push(nodeChromeMat, nodeObsidianMat);

      const satelliteConfigs = Array.from({ length: nodeCount }, (_, idx) => ({
        radius: idx % 2 === 0 ? 2.08 : 2.5,
        speed: (idx % 2 === 0 ? 0.22 : -0.17) * (1 + idx * 0.08),
        phase: (Math.PI * 2 * idx) / nodeCount,
        tiltX: idx % 2 === 0 ? Math.PI / 2.4 : -Math.PI / 3.1,
        tiltZ: idx % 2 === 0 ? 0.12 : -0.2,
      }));

      const satellites: THREE.Mesh[] = satelliteConfigs.map((_, idx) => {
        const mesh = new THREE.Mesh(nodeGeo, idx % 2 === 0 ? nodeChromeMat : nodeObsidianMat);
        rootGroup.add(mesh);
        return mesh;
      });

      const linePositions = new Float32Array(nodeCount * 6);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      disposableGeometries.push(lineGeo);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xa1a1aa,
        transparent: true,
        opacity: 0.28,
      });
      disposableMaterials.push(lineMat);
      const neuralLines = new THREE.LineSegments(lineGeo, lineMat);
      rootGroup.add(neuralLines);

      // Minimal atmospheric particle field
      const particleCount = isCompact ? 110 : 210;
      const particlePositions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const r = 3.1 + Math.random() * 4.5;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        particlePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
        particlePositions[i * 3 + 2] = r * Math.cos(phi) - 1.2;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
      disposableGeometries.push(particleGeo);
      const particleMat = new THREE.PointsMaterial({
        color: 0xd4d4d8,
        size: 0.024,
        transparent: true,
        opacity: 0.42,
        sizeAttenuation: true,
      });
      disposableMaterials.push(particleMat);
      const particleField = new THREE.Points(particleGeo, particleMat);
      scene.add(particleField);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Reusable scratch vectors (zero allocation inside frame loop)
      const _satVec = new THREE.Vector3();
      const _euler = new THREE.Euler();

      const updateSatellites = (elapsed: number) => {
        for (let i = 0; i < satellites.length; i++) {
          const cfg = satelliteConfigs[i];
          const angle = cfg.phase + elapsed * cfg.speed;
          _satVec.set(Math.cos(angle) * cfg.radius, 0, Math.sin(angle) * cfg.radius);
          _euler.set(cfg.tiltX, 0, cfg.tiltZ);
          _satVec.applyEuler(_euler);
          satellites[i].position.copy(_satVec);
          satellites[i].rotation.y = elapsed * 0.6 + i;
          satellites[i].rotation.x = elapsed * 0.4;

          const baseIdx = i * 6;
          linePositions[baseIdx] = 0;
          linePositions[baseIdx + 1] = 0;
          linePositions[baseIdx + 2] = 0;
          linePositions[baseIdx + 3] = _satVec.x;
          linePositions[baseIdx + 4] = _satVec.y;
          linePositions[baseIdx + 5] = _satVec.z;
        }
        lineGeo.attributes.position.needsUpdate = true;
      };

      const onPointerMove = (e: PointerEvent) => {
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        pointerTarget.x = (e.clientX / w) * 2 - 1;
        pointerTarget.y = -((e.clientY / h) * 2 - 1);
      };
      const onPointerLeave = () => {
        pointerTarget.x = 0;
        pointerTarget.y = 0;
      };
      const onTouchMove = (e: TouchEvent) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        const w = window.innerWidth || 1;
        const h = window.innerHeight || 1;
        pointerTarget.x = (t.clientX / w) * 2 - 1;
        pointerTarget.y = -((t.clientY / h) * 2 - 1);
      };
      const onTouchEnd = () => {
        pointerTarget.x = 0;
        pointerTarget.y = 0;
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });

      const onResize = () => {
        if (!container || !renderer) return;
        const nw = Math.max(1, container.clientWidth);
        const nh = Math.max(1, container.clientHeight);
        camera.aspect = nw / nh;
        camera.position.z = nw < 768 ? 7.6 : 6.2;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const renderFrame = () => {
        if (disposed || !renderer) return;
        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = isReduced ? 0 : clock.getElapsedTime();
        const scrollRatio = scrollProgressRef ? scrollProgressRef.current : 0;

        shaderUniforms.uTime.value = elapsed;

        const dampFactor = isReduced ? 2.5 : 4.2;
        pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, dampFactor, delta);
        pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, dampFactor, delta);

        // Controlled rotation + pointer parallax + scroll transition
        rootGroup.rotation.y = elapsed * 0.18 + pointerCurrent.x * 0.42 + scrollRatio * 0.9;
        rootGroup.rotation.x = Math.sin(elapsed * 0.25) * 0.06 - pointerCurrent.y * 0.28 + scrollRatio * 0.25;
        rootGroup.position.y = Math.sin(elapsed * 0.7) * (isReduced ? 0 : 0.08) + scrollRatio * 0.45;
        rootGroup.position.x = pointerCurrent.x * 0.18;

        collarMesh.rotation.z = 0.14 + elapsed * 0.12;
        ring1.rotation.z = 0.12 + elapsed * 0.08;
        ring2.rotation.z = -0.2 - elapsed * 0.06;

        particleField.rotation.y = elapsed * 0.03 + pointerCurrent.x * 0.08;
        particleField.rotation.x = -pointerCurrent.y * 0.05;

        updateSatellites(elapsed);
        renderer.render(scene, camera);

        if (isReduced) return;
        if (isSoftwareGl) afterDraw(renderFrame);
        else frameId = requestAnimationFrame(renderFrame);
      };

      if (isReduced) {
        updateSatellites(0.8);
        renderer.render(scene, camera);
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('resize', onResize);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);

        disposableGeometries.forEach((g) => g.dispose());
        disposableMaterials.forEach((m) => m.dispose());
        envRenderTarget?.dispose();
        renderer?.dispose();
      };
    } catch {
      setFallbackActive(true);
      renderer?.dispose();
    }
  }, [scrollProgressRef]);

  if (fallbackActive) {
    return (
      <div className={`relative w-full h-full ${className}`}>
        <SphereFallbackVisual reducedMotion={reducedMotion} />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full bg-black ${className}`}
      aria-label="Interactive 3D monochrome StudySprint sphere"
    />
  );
};
