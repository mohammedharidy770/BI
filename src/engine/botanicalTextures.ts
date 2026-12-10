import * as THREE from 'three';

export interface BotanicalTextureSet {
  petalAlbedo: THREE.CanvasTexture;
  petalBump: THREE.CanvasTexture;
  tulipTepalAlbedo: THREE.CanvasTexture;
  onionTepalAlbedo: THREE.CanvasTexture;
  leafAlbedo: THREE.CanvasTexture;
  leafBump: THREE.CanvasTexture;
  pollenAlbedo: THREE.CanvasTexture;
  pollenBump: THREE.CanvasTexture;
  cellMembraneAlbedo: THREE.CanvasTexture;
  cellMembraneBump: THREE.CanvasTexture;
  peachSkinAlbedo: THREE.CanvasTexture;
  peachFleshAlbedo: THREE.CanvasTexture;
  cornCutawayAlbedo: THREE.CanvasTexture;
  beanCotyledonAlbedo: THREE.CanvasTexture;
  bananaFleshAlbedo: THREE.CanvasTexture;
  pineappleSkinAlbedo: THREE.CanvasTexture;
  pineappleSkinBump: THREE.CanvasTexture;
  pineappleFleshAlbedo: THREE.CanvasTexture;
  meadowGroundAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  softParticle: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createBotanicalTextures(maxAnisotropy = 8): BotanicalTextureSet {
  const allTextures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    allTextures.push(t);
    return t;
  };

  // 1. Rose-Magenta Botanical Petal Albedo + Vein Bump
  const [pCanvas, pCtx] = makeCanvas(512, 512);
  const pGrad = pCtx.createLinearGradient(0, 512, 0, 0);
  pGrad.addColorStop(0.0, '#f5d76e'); // golden nectary throat
  pGrad.addColorStop(0.18, '#e86a82');
  pGrad.addColorStop(0.55, '#d6336c');
  pGrad.addColorStop(1.0, '#a61e4d');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 512, 512);

  // Delicate branching botanical veins
  pCtx.strokeStyle = 'rgba(255, 220, 230, 0.22)';
  pCtx.lineCap = 'round';
  for (let i = -8; i <= 8; i++) {
    pCtx.lineWidth = i === 0 ? 3.5 : 1.8;
    pCtx.beginPath();
    pCtx.moveTo(256 + i * 8, 512);
    pCtx.bezierCurveTo(
      256 + i * 16,
      360,
      256 + i * 26,
      190,
      256 + i * 32,
      10
    );
    pCtx.stroke();
  }
  // Velvety epidermal micro-cells
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    pCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(40,0,20,0.04)';
    pCtx.fillRect(x, y, 2, 4);
  }
  const petalAlbedo = track(finalizeColorTex(pCanvas, maxAnisotropy));

  const [pbCanvas, pbCtx] = makeCanvas(512, 512);
  pbCtx.fillStyle = '#808080';
  pbCtx.fillRect(0, 0, 512, 512);
  pbCtx.strokeStyle = '#b4b4b4';
  for (let i = -8; i <= 8; i++) {
    pbCtx.lineWidth = i === 0 ? 4 : 2;
    pbCtx.beginPath();
    pbCtx.moveTo(256 + i * 8, 512);
    pbCtx.bezierCurveTo(256 + i * 16, 360, 256 + i * 26, 190, 256 + i * 32, 10);
    pbCtx.stroke();
  }
  const petalBump = track(finalizeDataTex(pbCanvas, maxAnisotropy));

  // 2. Tulip Tepal (uniform coral-crimson flame with pale golden base)
  const [tCanvas, tCtx] = makeCanvas(512, 512);
  const tGrad = tCtx.createLinearGradient(0, 512, 0, 0);
  tGrad.addColorStop(0.0, '#f4d35e');
  tGrad.addColorStop(0.15, '#ee6352');
  tGrad.addColorStop(0.7, '#d93829');
  tGrad.addColorStop(1.0, '#f07167');
  tCtx.fillStyle = tGrad;
  tCtx.fillRect(0, 0, 512, 512);
  tCtx.strokeStyle = 'rgba(255, 240, 180, 0.16)';
  for (let i = -7; i <= 7; i++) {
    tCtx.lineWidth = 2;
    tCtx.beginPath();
    tCtx.moveTo(256 + i * 9, 512);
    tCtx.quadraticCurveTo(256 + i * 24, 256, 256 + i * 20, 0);
    tCtx.stroke();
  }
  const tulipTepalAlbedo = track(finalizeColorTex(tCanvas, maxAnisotropy));

  // 3. Onion (Allium) Tepal (pearlescent lilac-white with delicate green-violet midvein)
  const [oCanvas, oCtx] = makeCanvas(256, 256);
  const oGrad = oCtx.createLinearGradient(0, 256, 0, 0);
  oGrad.addColorStop(0.0, '#e5d4ef');
  oGrad.addColorStop(0.4, '#f4effa');
  oGrad.addColorStop(1.0, '#d8b4e2');
  oCtx.fillStyle = oGrad;
  oCtx.fillRect(0, 0, 256, 256);
  oCtx.strokeStyle = 'rgba(130, 90, 160, 0.45)';
  oCtx.lineWidth = 4;
  oCtx.beginPath();
  oCtx.moveTo(128, 256);
  oCtx.lineTo(128, 0);
  oCtx.stroke();
  const onionTepalAlbedo = track(finalizeColorTex(oCanvas, maxAnisotropy));

  // 4. Leaf / Sepal Albedo & Bump
  const [lCanvas, lCtx] = makeCanvas(512, 512);
  const lGrad = lCtx.createLinearGradient(0, 512, 0, 0);
  lGrad.addColorStop(0.0, '#2d5a27');
  lGrad.addColorStop(0.5, '#3d7a34');
  lGrad.addColorStop(1.0, '#5a9c46');
  lCtx.fillStyle = lGrad;
  lCtx.fillRect(0, 0, 512, 512);
  // Midrib
  lCtx.strokeStyle = '#75b858';
  lCtx.lineWidth = 7;
  lCtx.beginPath();
  lCtx.moveTo(256, 512);
  lCtx.lineTo(256, 8);
  lCtx.stroke();
  // Lateral veins
  lCtx.lineWidth = 3;
  lCtx.strokeStyle = 'rgba(145, 205, 110, 0.55)';
  for (let y = 460; y >= 40; y -= 42) {
    lCtx.beginPath();
    lCtx.moveTo(256, y);
    lCtx.quadraticCurveTo(160, y - 20, 40, y - 65);
    lCtx.stroke();
    lCtx.beginPath();
    lCtx.moveTo(256, y);
    lCtx.quadraticCurveTo(352, y - 20, 472, y - 65);
    lCtx.stroke();
  }
  const leafAlbedo = track(finalizeColorTex(lCanvas, maxAnisotropy));

  const [lbCanvas, lbCtx] = makeCanvas(512, 512);
  lbCtx.fillStyle = '#787878';
  lbCtx.fillRect(0, 0, 512, 512);
  lbCtx.strokeStyle = '#d0d0d0';
  lbCtx.lineWidth = 8;
  lbCtx.beginPath();
  lbCtx.moveTo(256, 512);
  lbCtx.lineTo(256, 8);
  lbCtx.stroke();
  lbCtx.lineWidth = 3;
  for (let y = 460; y >= 40; y -= 42) {
    lbCtx.beginPath();
    lbCtx.moveTo(256, y);
    lbCtx.quadraticCurveTo(160, y - 20, 40, y - 65);
    lbCtx.stroke();
    lbCtx.beginPath();
    lbCtx.moveTo(256, y);
    lbCtx.quadraticCurveTo(352, y - 20, 472, y - 65);
    lbCtx.stroke();
  }
  const leafBump = track(finalizeDataTex(lbCanvas, maxAnisotropy));

  // 5. Pollen Exine Sculpted Reticulate Texture
  const [polCanvas, polCtx] = makeCanvas(512, 512);
  polCtx.fillStyle = '#e6a817';
  polCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 9;
    polCtx.strokeStyle = 'rgba(255, 226, 112, 0.5)';
    polCtx.lineWidth = 2;
    polCtx.beginPath();
    polCtx.arc(x, y, r, 0, Math.PI * 2);
    polCtx.stroke();
    polCtx.fillStyle = 'rgba(180, 108, 12, 0.35)';
    polCtx.beginPath();
    polCtx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    polCtx.fill();
  }
  const pollenAlbedo = track(finalizeColorTex(polCanvas, maxAnisotropy));

  const [polbCanvas, polbCtx] = makeCanvas(512, 512);
  polbCtx.fillStyle = '#555555';
  polbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 9;
    polbCtx.strokeStyle = '#ffffff';
    polbCtx.lineWidth = 2.5;
    polbCtx.beginPath();
    polbCtx.arc(x, y, r, 0, Math.PI * 2);
    polbCtx.stroke();
  }
  const pollenBump = track(finalizeDataTex(polbCanvas, maxAnisotropy));

  // 6. Cellular Membrane / Cytoplasm Albedo & Bump
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  const cGrad = cCtx.createRadialGradient(128, 128, 16, 128, 128, 128);
  cGrad.addColorStop(0, '#c8f5e3');
  cGrad.addColorStop(0.6, '#7cd9b6');
  cGrad.addColorStop(1, '#3ca882');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    cCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(20,90,70,0.12)';
    cCtx.beginPath();
    cCtx.arc(Math.random() * 256, Math.random() * 256, 1.5 + Math.random() * 3, 0, Math.PI * 2);
    cCtx.fill();
  }
  const cellMembraneAlbedo = track(finalizeColorTex(cCanvas, maxAnisotropy));

  const [cbCanvas, cbCtx] = makeCanvas(256, 256);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) {
    cbCtx.fillStyle = Math.random() > 0.5 ? '#b8b8b8' : '#585858';
    cbCtx.beginPath();
    cbCtx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 0, Math.PI * 2);
    cbCtx.fill();
  }
  const cellMembraneBump = track(finalizeDataTex(cbCanvas, maxAnisotropy));

  // 7. Peach / Mango Fruit Skin & Flesh
  const [psCanvas, psCtx] = makeCanvas(512, 512);
  const psGrad = psCtx.createLinearGradient(0, 0, 512, 512);
  psGrad.addColorStop(0, '#f4a261');
  psGrad.addColorStop(0.45, '#e76f51');
  psGrad.addColorStop(0.75, '#d64550');
  psGrad.addColorStop(1, '#e9c46a');
  psCtx.fillStyle = psGrad;
  psCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    psCtx.fillStyle = 'rgba(255, 240, 210, 0.08)';
    psCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const peachSkinAlbedo = track(finalizeColorTex(psCanvas, maxAnisotropy));

  const [pfCanvas, pfCtx] = makeCanvas(512, 512);
  const pfGrad = pfCtx.createRadialGradient(256, 256, 30, 256, 256, 250);
  pfGrad.addColorStop(0, '#c83e37'); // juicy crimson pit halo
  pfGrad.addColorStop(0.28, '#f77f00');
  pfGrad.addColorStop(0.75, '#fcbf49');
  pfGrad.addColorStop(1, '#f4a261');
  pfCtx.fillStyle = pfGrad;
  pfCtx.fillRect(0, 0, 512, 512);
  // Radial mesocarp fibers
  pfCtx.strokeStyle = 'rgba(255, 235, 180, 0.2)';
  for (let a = 0; a < Math.PI * 2; a += 0.09) {
    pfCtx.lineWidth = 2;
    pfCtx.beginPath();
    pfCtx.moveTo(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60);
    pfCtx.lineTo(256 + Math.cos(a) * 240, 256 + Math.sin(a) * 240);
    pfCtx.stroke();
  }
  const peachFleshAlbedo = track(finalizeColorTex(pfCanvas, maxAnisotropy));

  // 8. Corn / Wheat Endospermic Seed Cutaway Texture
  const [ccCanvas, ccCtx] = makeCanvas(512, 512);
  ccCtx.fillStyle = '#f8e6a0';
  ccCtx.fillRect(0, 0, 512, 512);
  // Starchy endosperm texture
  for (let i = 0; i < 700; i++) {
    ccCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,225,0.35)' : 'rgba(225,180,70,0.22)';
    ccCtx.beginPath();
    ccCtx.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 0, Math.PI * 2);
    ccCtx.fill();
  }
  const cornCutawayAlbedo = track(finalizeColorTex(ccCanvas, maxAnisotropy));

  // 9. Bean / Pea Cotyledon Texture
  const [bcCanvas, bcCtx] = makeCanvas(512, 512);
  const bcGrad = bcCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
  bcGrad.addColorStop(0, '#f7f3dc');
  bcGrad.addColorStop(0.85, '#e8dfb8');
  bcGrad.addColorStop(1, '#b5c488');
  bcCtx.fillStyle = bcGrad;
  bcCtx.fillRect(0, 0, 512, 512);
  const beanCotyledonAlbedo = track(finalizeColorTex(bcCanvas, maxAnisotropy));

  // 10. Banana Seedless Cutaway Texture (creamy flesh + tiny vestigial ovule specks)
  const [bfCanvas, bfCtx] = makeCanvas(512, 512);
  bfCtx.fillStyle = '#f9eec1';
  bfCtx.fillRect(0, 0, 512, 512);
  // Faint trilocular septa lines
  bfCtx.strokeStyle = 'rgba(218, 195, 130, 0.4)';
  bfCtx.lineWidth = 3;
  bfCtx.beginPath();
  bfCtx.moveTo(0, 256);
  bfCtx.lineTo(512, 256);
  bfCtx.stroke();
  // Tiny vestigial unfertilized ovule specks (no seeds!)
  for (let i = 0; i < 16; i++) {
    const x = 40 + i * 28 + (Math.random() - 0.5) * 8;
    const y = 256 + (Math.random() - 0.5) * 44;
    bfCtx.fillStyle = 'rgba(130, 95, 55, 0.65)';
    bfCtx.beginPath();
    bfCtx.arc(x, y, 2.5, 0, Math.PI * 2);
    bfCtx.fill();
  }
  const bananaFleshAlbedo = track(finalizeColorTex(bfCanvas, maxAnisotropy));

  // 11. Pineapple Diamond Skin & Bump + Juicy Flesh
  const [pasCanvas, pasCtx] = makeCanvas(512, 512);
  pasCtx.fillStyle = '#c88719';
  pasCtx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const ox = (y / step) % 2 === 0 ? 0 : step / 2;
      const cx = x + ox;
      const cy = y + step / 2;
      const g = pasCtx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      g.addColorStop(0, '#5e4212');
      g.addColorStop(0.35, '#d49a24');
      g.addColorStop(0.8, '#e3ae2b');
      g.addColorStop(1, '#7a5210');
      pasCtx.fillStyle = g;
      pasCtx.beginPath();
      pasCtx.moveTo(cx, cy - 34);
      pasCtx.lineTo(cx + 34, cy);
      pasCtx.lineTo(cx, cy + 34);
      pasCtx.lineTo(cx - 34, cy);
      pasCtx.closePath();
      pasCtx.fill();
    }
  }
  const pineappleSkinAlbedo = track(finalizeColorTex(pasCanvas, maxAnisotropy, 2, 2));

  const [pabCanvas, pabCtx] = makeCanvas(512, 512);
  pabCtx.fillStyle = '#303030';
  pabCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const ox = (y / step) % 2 === 0 ? 0 : step / 2;
      const cx = x + ox;
      const cy = y + step / 2;
      const g = pabCtx.createRadialGradient(cx, cy, 2, cx, cy, 34);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#b0b0b0');
      g.addColorStop(1, '#202020');
      pabCtx.fillStyle = g;
      pabCtx.beginPath();
      pabCtx.arc(cx, cy, 32, 0, Math.PI * 2);
      pabCtx.fill();
    }
  }
  const pineappleSkinBump = track(finalizeDataTex(pabCanvas, maxAnisotropy, 2, 2));

  const [pafCanvas, pafCtx] = makeCanvas(512, 512);
  pafCtx.fillStyle = '#f5d24c';
  pafCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    pafCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,245,175,0.4)' : 'rgba(215,165,25,0.3)';
    pafCtx.fillRect(Math.random() * 512, Math.random() * 512, 10, 3);
  }
  const pineappleFleshAlbedo = track(finalizeColorTex(pafCanvas, maxAnisotropy));

  // 12. Meadow Ground Mossy Loam
  const [mgCanvas, mgCtx] = makeCanvas(512, 512);
  mgCtx.fillStyle = '#1e3521';
  mgCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const shade = Math.random();
    mgCtx.fillStyle =
      shade > 0.65
        ? 'rgba(72, 122, 58, 0.24)'
        : shade > 0.3
        ? 'rgba(34, 62, 32, 0.3)'
        : 'rgba(54, 42, 26, 0.25)';
    mgCtx.beginPath();
    mgCtx.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 10, 0, Math.PI * 2);
    mgCtx.fill();
  }
  const meadowGroundAlbedo = track(finalizeColorTex(mgCanvas, maxAnisotropy, 8, 8));

  // 13. Soft Contact Shadow Radial Map
  const [csCanvas, csCtx] = makeCanvas(256, 256);
  const csGrad = csCtx.createRadialGradient(128, 128, 10, 128, 128, 124);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  csGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.25)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadow = track(finalizeColorTex(csCanvas, maxAnisotropy));

  // 14. Soft Glowing Dust / Pollen Particle Sprite
  const [spCanvas, spCtx] = makeCanvas(64, 64);
  const spGrad = spCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 250, 220, 1.0)');
  spGrad.addColorStop(0.4, 'rgba(255, 224, 130, 0.6)');
  spGrad.addColorStop(1, 'rgba(255, 200, 90, 0.0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const softParticle = track(finalizeColorTex(spCanvas, maxAnisotropy));

  return {
    petalAlbedo,
    petalBump,
    tulipTepalAlbedo,
    onionTepalAlbedo,
    leafAlbedo,
    leafBump,
    pollenAlbedo,
    pollenBump,
    cellMembraneAlbedo,
    cellMembraneBump,
    peachSkinAlbedo,
    peachFleshAlbedo,
    cornCutawayAlbedo,
    beanCotyledonAlbedo,
    bananaFleshAlbedo,
    pineappleSkinAlbedo,
    pineappleSkinBump,
    pineappleFleshAlbedo,
    meadowGroundAlbedo,
    contactShadow,
    softParticle,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
