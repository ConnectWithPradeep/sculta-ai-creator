import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export default function ModelViewer({ url }) {
  const host = useRef(null);

  useEffect(() => {
    if (!url || !host.current) return;
    const node = host.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#171b24");
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 10000);
    camera.position.set(5, 4, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    node.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x586070, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 7, 5);
    scene.add(key);

    const grid = new THREE.GridHelper(10, 20, 0x596273, 0x303746);
    grid.position.y = -0.01;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    let loaded;
    const loader = new GLTFLoader();
    loader.load(url, (gltf) => {
      loaded = gltf.scene;
      scene.add(loaded);
      const bounds = new THREE.Box3().setFromObject(loaded);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      loaded.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z, 1);
      camera.position.set(maxDim * 1.8, maxDim * 1.35, maxDim * 1.8);
      camera.near = Math.max(maxDim / 1000, 0.001);
      camera.far = maxDim * 100;
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.update();
    }, undefined, (err) => console.error("GLB preview error:", err));

    const resize = () => {
      const w = Math.max(node.clientWidth, 1);
      const h = Math.max(node.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();

    let frame;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      if (loaded) {
        loaded.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            for (const m of (Array.isArray(o.material) ? o.material : [o.material])) m.dispose();
          }
        });
      }
      node.replaceChildren();
    };
  }, [url]);

  return <div className="viewer" ref={host}><div className="viewer-hint">Your model preview will appear here</div></div>;
}
