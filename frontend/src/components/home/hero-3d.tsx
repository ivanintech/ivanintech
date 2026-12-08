'use client';

/**
 * Fondo 3D del hero de la home.
 *
 * Escena: una esfera de partículas (wireframe de puntos) que gira despacio y
 * responde al cursor con un parallax suave, con una cabeza de piloto de
 * Celestial Racers como centro (411 KB, servida desde /public/models).
 *
 * Reglas de rendimiento y accesibilidad (importantes, no de adorno):
 * - devicePixelRatio acotado a 2: en pantallas 3x/4x el canvas costaría el cuádruple.
 * - El bucle de requestAnimationFrame se PAUSA cuando la pestaña no está visible
 *   (visibilitychange) y cuando el hero sale del viewport (IntersectionObserver).
 *   Así no se gasta GPU ni batería con la home en una pestaña de fondo.
 * - En móvil se usa la mitad de partículas y no se carga el .glb (ahorra datos).
 * - prefers-reduced-motion: escena estática, sin bucle ni parallax.
 * - `pointer-events-none`: el canvas nunca captura clics de los botones ni bloquea el scroll.
 *
 * Este módulo solo se importa desde un componente cliente con next/dynamic ssr:false,
 * así que three.js jamás se ejecuta en el servidor.
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const MODEL_URL = '/models/leo_helia_cabeza.glb';

export default function Hero3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- Preferencias del usuario y del dispositivo ---
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;

    // Sin WebGL, `new WebGLRenderer()` lanza dentro del efecto y Next lo propaga
    // al error boundary: la HOME ENTERA se caía con "Ocurrió un error al intentar
    // cargar esta sección". Hay navegadores sin WebGL (GPU en lista negra, ahorro
    // de energía, equipos viejos): aquí se sale en silencio y se queda el
    // degradado CSS del hero, que ya está puesto.
    const probe = document.createElement('canvas');
    const tieneGL = !!(probe.getContext('webgl2') || probe.getContext('webgl'));
    if (!tieneGL) {
      console.warn('[hero-3d] WebGL no disponible: fondo CSS, sin escena');
      return;
    }

    // --- Renderer ---
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true, // transparente: el degradado de fondo del hero se ve detrás
        antialias: !isMobile, // el antialias en móvil es caro y apenas se nota
        powerPreference: 'low-power',
      });
    } catch (error) {
      // Contexto denegado pese a existir el constructor (driver roto, límite de
      // contextos del navegador). Nunca debe tumbar la página.
      console.warn('[hero-3d] no se pudo crear el contexto WebGL', error);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    // Red de seguridad por si el CSS del contenedor no se aplicara a tiempo.
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    // --- Escena y cámara ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 6;

    // Colores leídos de los tokens CSS del tema (funciona en claro y oscuro).
    // Si el usuario cambia de tema, se actualizan vía MutationObserver más abajo.
    const sphereColor = new THREE.Color('#3b82f6');
    const accentColor = new THREE.Color('#60a5fa');
    const readThemeColors = () => {
      const isDark = document.documentElement.classList.contains('dark');
      // Azul de acento: más luminoso en modo oscuro para que se vea sobre el fondo.
      sphereColor.set(isDark ? '#60a5fa' : '#1d4ed8');
      accentColor.set(isDark ? '#a5b4fc' : '#6366f1');
    };
    readThemeColors();

    // --- Esfera de partículas ---
    // Distribución de Fibonacci: puntos repartidos de forma uniforme sobre la
    // esfera (sin los polos apiñados de la parametrización lat/long).
    const particleCount = isMobile ? 1400 : 2800;
    const radius = 2.1;
    const positions = new Float32Array(particleCount * 3);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < particleCount; i++) {
      const y = 1 - (i / (particleCount - 1)) * 2;
      const ringRadius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      positions[i * 3] = Math.cos(theta) * ringRadius * radius;
      positions[i * 3 + 1] = y * radius;
      positions[i * 3 + 2] = Math.sin(theta) * ringRadius * radius;
    }
    const sphereGeometry = new THREE.BufferGeometry();
    sphereGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    const sphereMaterial = new THREE.PointsMaterial({
      color: sphereColor,
      size: isMobile ? 0.028 : 0.022,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const sphere = new THREE.Points(sphereGeometry, sphereMaterial);
    scene.add(sphere);

    // --- Wireframe interior sutil (una malla de alambre más densa detrás) ---
    const wireMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.92, 3),
      new THREE.MeshBasicMaterial({
        color: accentColor,
        wireframe: true,
        transparent: true,
        opacity: 0.06,
        depthWrite: false,
      })
    );
    scene.add(wireMesh);

    // --- Centro: cabeza de piloto (solo escritorio, ahorra datos en móvil) ---
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    let disposeModel: (() => void) | null = null;

    if (!isMobile) {
      // Carga dinámica para no meter GLTFLoader en el bundle inicial.
      import('three/examples/jsm/loaders/GLTFLoader.js')
        .then(({ GLTFLoader }) => {
          const loader = new GLTFLoader();
          loader.load(
            MODEL_URL,
            (gltf) => {
              const model = gltf.scene;
              // Centrar y escalar al tamaño de la esfera.
              const box = new THREE.Box3().setFromObject(model);
              const size = new THREE.Vector3();
              const center = new THREE.Vector3();
              box.getSize(size);
              box.getCenter(center);
              model.position.sub(center);
              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              const targetScale = (radius * 1.05) / maxDim;
              model.scale.setScalar(targetScale);
              // Material sencillo y luminoso para integrarlo con las partículas.
              model.traverse((child) => {
                if ((child as THREE.Mesh).isMesh) {
                  const mesh = child as THREE.Mesh;
                  disposeModel = () => {
                    (mesh.geometry as THREE.BufferGeometry)?.dispose();
                    const mat = mesh.material as THREE.Material | THREE.Material[];
                    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
                    else mat?.dispose();
                  };
                  mesh.material = new THREE.MeshStandardMaterial({
                    color: accentColor,
                    emissive: accentColor,
                    emissiveIntensity: 0.35,
                    metalness: 0.6,
                    roughness: 0.35,
                    transparent: true,
                    opacity: 0.9,
                  });
                }
              });
              modelGroup.add(model);
            },
            undefined,
            () => {
              // Si el modelo falla (red, 404), la escena sigue solo con partículas.
              // No es un error fatal: el hero queda bonito igualmente.
            }
          );
        })
        .catch(() => {
          // Idem: sin cabeza, pero con esfera.
        });
    }

    // Luz para el modelo (las partículas no la necesitan).
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    // --- Parallax de ratón ---
    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      if (reduceMotion) return; // escena estática: no reacciona
      const rect = container.getBoundingClientRect();
      target.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      target.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };

    // --- Tamaño y observadores ---
    const resize = () => {
      const width = container.clientWidth || 1;
      const height = container.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let isVisible = true; // pestaña visible
    let isInViewport = true; // hero en pantalla
    const onVisibilityChange = () => {
      isVisible = document.visibilityState === 'visible';
      scheduleLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInViewport = entry.isIntersecting;
        scheduleLoop();
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(container);

    // --- Bucle de animación controlado (solo corre si merece la pena) ---
    let frameId: number | null = null;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      frameId = null;
      const elapsed = clock.getElapsedTime();
      const delta = Math.min(clock.getDelta(), 0.05);

      if (!reduceMotion) {
        // Rotación lenta y constantes suaves.
        sphere.rotation.y += delta * 0.08;
        sphere.rotation.x += delta * 0.02;
        wireMesh.rotation.y -= delta * 0.04;
        modelGroup.rotation.y += delta * 0.15;

        // Parallax: se acerca al objetivo con inercia (easing) para que no sea nervioso.
        pointer.x += (target.x - pointer.x) * 0.05;
        pointer.y += (target.y - pointer.y) * 0.05;
        camera.position.x = pointer.x * 0.6;
        camera.position.y = -pointer.y * 0.4;
        camera.lookAt(0, 0, 0);

        // Latido muy leve en la opacidad de la malla.
        wireMesh.material.opacity = 0.05 + Math.sin(elapsed * 0.8) * 0.02;
      }

      renderer.render(scene, camera);
      scheduleLoop();
    };

    function scheduleLoop() {
      const shouldRun = !reduceMotion && isVisible && isInViewport;
      if (shouldRun && frameId === null) {
        frameId = requestAnimationFrame(renderFrame);
      } else if (!shouldRun && frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    if (reduceMotion) {
      // Escena estática: un único frame, sin bucle.
      sphere.rotation.set(0.2, 0.4, 0);
      wireMesh.rotation.set(0.1, -0.3, 0);
      renderer.render(scene, camera);
    } else {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      scheduleLoop();
    }

    // --- Cambio de tema en vivo ---
    const themeObserver = new MutationObserver(() => {
      readThemeColors();
      sphereMaterial.color.copy(sphereColor);
      (wireMesh.material as THREE.MeshBasicMaterial).color.copy(accentColor);
      renderer.render(scene, camera);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // --- Limpieza ---
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();

      sphereGeometry.dispose();
      sphereMaterial.dispose();
      wireMesh.geometry.dispose();
      (wireMesh.material as THREE.Material).dispose();
      disposeModel?.();
      modelGroup.clear();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
    />
  );
}
