import * as T from "three";
import { rand, pathX } from "./garden.js";
const pi = Math.PI;
function canvasTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function environment(scene, low) {
  scene.fog = new T.FogExp2("#c9adae", 0.0058);
  const sky = new T.Mesh(
    new T.SphereGeometry(222, 64, 40),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        low: { value: new T.Color("#efc7ad") },
        mid: { value: new T.Color("#c79bb4") },
        high: { value: new T.Color("#515782") },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}",
      fragmentShader: `
 varying vec3 dir;uniform vec3 low,mid,high;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,113.1)))*43758.5);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float h=d.y;vec3 c=mix(low,mid,smoothstep(-.07,.24,h));c=mix(c,high,smoothstep(.015,.49,h));vec2 p=d.xz/max(.13,h+.17)*vec2(2.,5.);float n=noise(p)*.6+noise(p*2.1)*.29+noise(p*4.1)*.11;c=mix(c,vec3(.90,.61,.62),smoothstep(.49,.76,n)*.40*(1.-smoothstep(.18,.6,abs(h))));vec3 md=normalize(vec3(-.52,.16,-.84));float m=distance(d,md);c+=vec3(.68,.39,.18)*exp(-m*13.);c=mix(c,vec3(1.,.89,.68),1.-smoothstep(.021,.022,m));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sky.frustumCulled=false;sky.name="Island_Sky";scene.add(sky);
  const starPos = [];
  for (let i = 0; i < 38; i++) {
    let a = rand(0, 2 * pi),
      h = rand(0.16, 0.96),
      r = 99 * Math.sqrt(1 - h * h);
    starPos.push(Math.cos(a) * r, h * 99, r * Math.sin(a));
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute("position", new T.Float32BufferAttribute(starPos, 3));
  scene.add(
    new T.Points(
      sg,
      new T.PointsMaterial({
        size: 0.108,
        color: "#ffecd2",
        transparent: true,
        opacity: 0.27,
        fog: false,
        depthWrite: false,
      }),
    ),
  );
  const contact = canvasTexture(128, (c, s) => {
    const g = c.createRadialGradient(64, 64, 3, 64, 64, 63);
    g.addColorStop(0, "rgba(54,36,51,.56)");
    g.addColorStop(0.62, "rgba(54,36,51,.35)");
    g.addColorStop(1, "rgba(54,36,51,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  const shade = new T.MeshBasicMaterial({
    map: contact,
    transparent: true,
    depthWrite: false,
  });
  for (const [x, z, w, d] of [
    [0, 0, 13.6, 11.3],
    [-2.55, 3.8, 5.4, 3.9],
    [-9, 3, 8, 6.5],
    [9, -4, 8, 7],
    [5.6, 5.2, 3.4, 1.7],
    [-7, -5, 7, 6],
  ]) {
    let o = new T.Mesh(new T.PlaneGeometry(w, d), shade);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, 0.006, z);
    scene.add(o);
  }
  scene.add(new T.HemisphereLight("#e0cce3", "#6d6860", 1.42));
  const sun = new T.DirectionalLight("#ffe0bf", 2.05);
  sun.position.set(-17, 17, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 512 : 1536);
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    top: 18,
    bottom: -16,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0003;
  scene.add(sun);
  const glow = canvasTexture(64, (c, s) => {
    let g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff5c4");
    g.addColorStop(0.1, "rgba(255,220,154,.78)");
    g.addColorStop(0.39, "rgba(255,191,120,.22)");
    g.addColorStop(1, "rgba(255,192,110,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  const metal = new T.MeshStandardMaterial({
      color: "#655347",
      metalness: 0.36,
      roughness: 0.54,
    }),
    lit = new T.MeshBasicMaterial({ color: "#ffe3a2" });
  const lamp = (x, y, z, h) => {
    const piece = (g, m, dy) => {
      let o = new T.Mesh(g, m);
      o.position.set(x, y + dy, z);
      if (y > 0) o.name = "facade_lamp";
      scene.add(o);
    };
    piece(new T.CylinderGeometry(0.047, 0.078, h, 8), metal, h / 2);
    piece(new T.CylinderGeometry(0.15, 0.1, 0.28, 6), lit, h + 0.13);
    piece(new T.ConeGeometry(0.216, 0.19, 6), metal, h + 0.36);
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    s.position.set(x, y + h + 0.14, z);
    s.scale.setScalar(0.98);
    if (y > 0) s.name = "facade_glow";
    scene.add(s);
  };
  for (let z of [6.7, 12.8, 17.4])
    for (let k of [-1, 1]) lamp(pathX(z) + k * 1.42, 0, z, 0.83);
  lamp(1.55, 1.73, 3.24, 0.26);
  lamp(-0.38, 1.73, 3.24, 0.26);
  lamp(6.94, 0, 4.76, 1.64);
  const inside = new T.PointLight("#ffc882", 14, 8, 2);
  inside.position.set(0.2, 2.24, 0.9);
  scene.add(inside);
  const plaque = canvasTexture(512, (c) => {
    c.fillStyle = "#55383b";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#d9b88c";
    c.lineWidth = 9;
    c.strokeRect(10, 12, 492, 488);
    c.fillStyle = "#ffdfac";
    c.textAlign = "center";
    c.font = "italic 74px Georgia";
    c.save();
    c.scale(1, 2.25);
    c.fillText("Ran & Xuan", 256, 139);
    c.restore();
  });
  let sign = new T.Mesh(
    new T.BoxGeometry(0.95, 0.27, 0.04),
    new T.MeshStandardMaterial({ map: plaque }),
  );
  sign.name = "entryPlaque";
  sign.position.set(0.56, 2.99, 3.99);
  scene.add(sign);
  return glow;
}
export function effects(scene, glow, low) {
  const n = low ? 20 : 40,
    p = new Float32Array(n * 3),
    g = new T.BufferGeometry(),
    attr = new T.BufferAttribute(p, 3);
  g.setAttribute("position", attr);
  const dots = new T.Points(
    g,
    new T.PointsMaterial({
      size: 0.22,
      map: glow,
      color: "#fff0a1",
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dots.frustumCulled = false;
  scene.add(dots);
  const bases = Array.from({ length: n }, () => [
    rand(-7, 7),
    rand(0.33, 1.78),
    rand(4, 17),
  ]);
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 3),
    new T.MeshStandardMaterial({ color: "#de8498" }),
    low ? 8 : 17,
  );
  scene.add(petals);
  const wings = [];
  for (let i = 0; i < 3; i++) {
    const root = new T.Group();
    for (const side of [-1, 1]) {
      let shape = new T.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(
        side * 0.21,
        0.2,
        side * 0.26,
        0.02,
        side * 0.11,
        -0.009,
      );
      shape.bezierCurveTo(side * 0.19, -0.12, side * 0.046, -0.15, 0, 0);
      const wing = new T.Mesh(
        new T.ShapeGeometry(shape),
        new T.MeshStandardMaterial({
          color: ["#b692cd", "#e4b578", "#cc8395"][i],
          side: T.DoubleSide,
        }),
      );
      root.add(wing);
    }
    scene.add(root);
    wings.push(root);
  }
  const dummy = new T.Object3D();
  return (t) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = bases[i];
      attr.setXYZ(
        i,
        x + 0.43 * Math.sin(t * 0.33 + i),
        y + 0.25 * Math.cos(t * 0.58 + i),
        z + 0.36 * Math.sin(t * 0.31 + i * 2),
      );
    }
    attr.needsUpdate = true;
    for (let i = 0; i < petals.count; i++) {
      const [x, , z] = bases[i];
      dummy.position.set(
        x + Math.sin(t * 0.48 + i) * 0.48,
        3.8 - ((t * 0.2 + i * 1.46) % 3.74),
        z,
      );
      dummy.rotation.set(t * 0.57 + i, t * 0.71 + i, 1);
      dummy.scale.set(0.052, 0.012, 0.084);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    wings.forEach((w, i) => {
      let a = t * 0.41 + i * 2;
      w.position.set(
        -3.1 + i * 3.3 + Math.cos(a) * 0.89,
        1.25 + 0.27 * Math.sin(a * 2),
        7.4 + i * 0.8 + Math.sin(a) * 0.67,
      );
      w.rotation.y = -a;
      w.children.forEach(
        (wing, j) =>
          (wing.rotation.y =
            (j ? 1 : -1) * (0.51 + 0.46 * Math.sin(t * 7 + i))),
      );
    });
  };
}
