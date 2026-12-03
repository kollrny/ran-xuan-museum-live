import * as T from "three";

// Render each plant once into a local colour atlas tile. Nearby plants keep their full geometry.
export function plantLOD(renderer, scene, low) {
  const sets = [],
    targets = new Map(),
    previous = new T.Vector3(1e4, 1e4, 1e4);
  const stampScene = new T.Scene();
  stampScene.add(new T.HemisphereLight("#e0cce3", "#6d6860", 1.17));
  const sun = new T.DirectionalLight("#ffd3a0", 1.58);
  sun.position.set(-14, 22, 13);
  stampScene.add(sun);
  const clear = new T.Color();
  renderer.getClearColor(clear);
  const alpha = renderer.getClearAlpha();
  function stamp(t, key) {
    const size =
      key === "tree" || key === "fir" ? 384 : key === "shrub" ? 192 : 96;
    const rt = new T.WebGLRenderTarget(size, size, {
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true,
    });
    rt.texture.generateMipmaps = true;
    rt.texture.colorSpace = T.LinearSRGBColorSpace;
    const geo = t.geo;
    geo.computeBoundingBox();
    const bounds = geo.boundingBox;
    const radius =
      Math.max(bounds.max.x, -bounds.min.x, bounds.max.z, -bounds.min.z) * 1.07;
    const bottom = bounds.min.y - 0.025,
      height = bounds.max.y - bottom + 0.05;
    const cam = new T.OrthographicCamera(
      -radius,
      radius,
      height / 2,
      -height / 2,
      0.1,
      45,
    );
    cam.position.set(0, bottom + height / 2, 12);
    cam.lookAt(0, bottom + height / 2, 0);
    const material = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      side: T.DoubleSide,
    });
    const model = new T.Mesh(geo, material);
    stampScene.add(model);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(stampScene, cam);
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, alpha);
    stampScene.remove(model);
    material.dispose();
    const card = new T.PlaneGeometry(radius * 2, height);
    card.translate(0, bottom + height / 2, 0);
    const billboard = new T.MeshBasicMaterial({
      map: rt.texture,
      alphaTest: 0.36,
      side: T.DoubleSide,
    });
    // Rotate about the stem so plants stay rooted while the observer moves around them.
    billboard.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        `
    vec4 origin=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    vec2 right=normalize(vec2(cameraPosition.z-origin.z,origin.x-cameraPosition.x)+vec2(.00001,0.));
    float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);
    vec4 mvPosition=viewMatrix*vec4(origin.xyz+vec3(right.x*position.x*sx,position.y*sy,right.y*position.x*sx),1.);
    gl_Position=projectionMatrix*mvPosition;`,
      );
    };
    targets.set(geo, { rt, card, billboard });
    return targets.get(geo);
  }
  function add(key, t, near) {
    const { card, billboard } = targets.get(t.geo) || stamp(t, key);
    const far = new T.InstancedMesh(card, billboard, t.items.length);
    far.frustumCulled = false;
    near.frustumCulled = false;
    far.name = "distant_" + key;
    scene.add(far);
    sets.push({
      key,
      t,
      near,
      far,
      range:
        (key === "tree" ? 10 : key === "fir" ? 8 : key === "shrub" ? 7 : key === "sedge" ? 11 : 5.6) *
        (low ? 0.7 : 1),
    });
  }
  function update(camera) {
    if (previous.distanceToSquared(camera.position) < 1) return;
    previous.copy(camera.position);
    for (const { t, near, far, range } of sets) {
      let n = 0,
        f = 0;
      for (let i = 0; i < t.items.length; i++) {
        const m = t.items[i],
          e = m.elements,
          close =
            (e[12] - previous.x) ** 2 +
              (e[14] - previous.z) ** 2 +
              (e[13] - previous.y) ** 2 <
            range * range;
        const mesh = close ? near : far,
          idx = close ? n++ : f++;
        mesh.setMatrixAt(idx, m);
        mesh.setColorAt(idx, t.colors[i]);
      }
      near.count = n;
      far.count = f;
      for (const o of [near, far]) {
        o.instanceMatrix.needsUpdate = true;
        if (o.instanceColor) o.instanceColor.needsUpdate = true;
      }
    }
  }
  function dispose() {
    for (const { rt } of targets.values()) rt.dispose();
  }
  return { add, update, dispose };
}
