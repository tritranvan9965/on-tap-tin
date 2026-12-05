/* Nhân vật (4, vẽ bằng SVG) và thú cưng (6, vẽ bằng SVG): bản sao từ web luyện thi GenAI (cùng chủ), không dùng ảnh nhân vật bên ngoài.
   heroSVG(id, pose) pose: idle | think | worry | happy | bonk.  petSVG(id, pose) pose: idle | happy | sad | special.
   Mở khóa theo cấp: HERO_UNLOCK, PET_UNLOCK. petSpecial(box, id, back, bub): pet làm động tác riêng khi bấm vào. */
const HEROES = { robo:"Robo", kai:"Kai", mia:"Mia", zed:"Zed" };
const HERO_UNLOCK = { robo:1, kai:1, mia:1, zed:1 };
const PETS = { meo:"Mèo Cam", cun:"Cún Nâu", cu:"Cú Mèo", cao:"Cáo Lửa", tho:"Thỏ Bông", voi:"Voi Ma Mút" };
const PET_UNLOCK = { meo:2, cun:3, cu:5, cao:7, tho:9, voi:11 };
// Nhân vật / thú cưng ẢNH (bản sao từ web GenAI): img/nv/<id>/<tư thế>.webp. Đăng ký thêm vào HEROES/PETS và mở khóa theo cấp.
const NV = {"chopper": {"name": "Chopper", "cap": 8, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "goku": {"name": "Goku", "cap": 4, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "gokublue": {"name": "Goku Blue", "cap": 15, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "luffy": {"name": "Luffy", "cap": 3, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "luffy5": {"name": "Luffy Gear 5", "cap": 14, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "nami": {"name": "Nami", "cap": 5, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "naruto": {"name": "Naruto", "cap": 6, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "shiba": {"name": "Shiba Béo", "cap": 12, "kind": "pet", "poses": ["happy", "idle", "sad"]}, "steve": {"name": "Steve", "cap": 9, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}, "zoro": {"name": "Zoro", "cap": 10, "kind": "hero", "poses": ["bonk", "happy", "idle", "think", "worry"]}};
Object.keys(NV).forEach(id=>{ const v=NV[id]; if(v.kind==="pet"){ PETS[id]=v.name; PET_UNLOCK[id]=v.cap; } else { HEROES[id]=v.name; HERO_UNLOCK[id]=v.cap; } });
function nvSVG(id, pose){
  const v=NV[id], pet=v.kind==="pet", vb=pet?[80,76]:[120,124], p=v.poses.includes(pose)?pose:"idle", cls=pose==="special"?(v.poses.includes("special")?"nv-sp":"nv-sp nv-sp-gen"):"";
  return `<svg${cls?` class="${cls}"`:""} viewBox="0 0 ${vb[0]} ${vb[1]}" aria-hidden="true"><image href="img/nv/${id}/${p}.webp" x="0" y="0" width="${vb[0]}" height="${vb[1]}" preserveAspectRatio="xMidYMax meet"/></svg>`;
}
const SKIN = "#F6C9A0";
const ARMS = { idle:["M40 86 Q30 100 34 112","M80 86 Q90 100 86 112"], think:["M40 86 Q30 100 34 112","M80 86 Q102 66 86 36"],
  worry:["M40 86 Q22 78 37 63","M80 86 Q98 78 83 63"], happy:["M40 86 Q24 64 22 40","M80 86 Q96 64 98 40"],
  bonk:["M40 90 Q24 96 14 88","M80 90 Q96 96 106 88"] };
const sline = (d,c,w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w||2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
function heroFace(pose, eye, ink){
  ink=ink||"#222";
  const E = pose==="happy" ? sline("M44 53 Q50 46 56 53 M64 53 Q70 46 76 53",ink,3)
    : pose==="bonk" ? sline("M45 48 L55 57 M55 48 L45 57 M65 48 L75 57 M75 48 L65 57",ink,3)
    : `<circle class="g-eye" cx="50" cy="52" r="3.8" fill="${eye}"/><circle class="g-eye" cx="70" cy="52" r="3.8" fill="${eye}"/><circle cx="51.2" cy="50.8" r="1.2" fill="#fff"/><circle cx="71.2" cy="50.8" r="1.2" fill="#fff"/>`;
  const B = pose==="worry" ? sline("M44 45 L54 42 M76 45 L66 42",ink,2.4) : pose==="think" ? sline("M44 43 L54 44 M66 42 L76 40",ink,2.4) : "";
  const M = pose==="happy" ? `<path d="M50 61 Q60 76 70 61Z" fill="${ink==="#222"?"#8B2E2E":ink}"/>`
    : pose==="think" ? sline("M54 65 L65 63",ink)
    : pose==="worry"||pose==="bonk" ? sline("M50 66 Q55 61 60 66 Q65 71 70 66",ink)
    : sline("M51 62 Q60 70 69 62",ink);
  const X = pose==="worry" ? `<path d="M93 22 Q99 31 93 35 Q87 31 93 22Z" fill="#4BA3F2"/>` : "";
  return B+E+M+X;
}
// 4 nhân vật tự thiết kế, mở sẵn: Kai (ninja nhí, mặc định), Mia (tóc vàng), Robo (robot AI), Zed (người ngoài hành tinh). Đã gỡ Bin, Na, Leo, Sao.
function heroSVG(id, pose){
  if(NV[id] && NV[id].kind!=="pet") return nvSVG(id,pose);
  if(!["kai","mia","zed","robo"].includes(id)) id="kai";          // id lạ (nhân vật đã gỡ) -> Kai
  const A = ARMS[pose]||ARMS.idle;
  const skinHead = `<circle cx="60" cy="52" r="28" fill="${SKIN}"/>`;
  let body, head=skinHead, top="", sleeve, eye="#222", ink="#222", extra="", over="";
  if(id==="kai"){            // ninja nhí: áo xanh đen, băng đô đỏ
    sleeve="#2C3E5C";
    body=`<rect x="36" y="76" width="48" height="44" rx="14" fill="#2C3E5C"/><rect x="36" y="100" width="48" height="7" fill="#E8483A"/><circle cx="60" cy="103.5" r="5" fill="#FFB100"/>`;
    extra=`<path d="M32 46 Q30 22 60 22 Q90 22 88 46 Q82 33 60 33 Q38 33 32 46Z" fill="#1c1c24"/><rect x="30" y="34" width="60" height="8" rx="3" fill="#E8483A"/><path d="M88 37 L103 30 M88 40 L102 47" stroke="#E8483A" stroke-width="4" stroke-linecap="round"/><path d="M52 38 L56 38 M64 38 L68 38" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  } else if(id==="mia"){     // cô bé tóc vàng dài, áo hồng
    sleeve="#F670C1";
    body=`<rect x="36" y="76" width="48" height="44" rx="14" fill="#F670C1"/><path d="M52 92 l8 8 l8 -8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    top=`<path d="M30 52 Q26 22 60 22 Q94 22 90 52 L93 86 Q78 92 75 72 L45 72 Q42 92 27 86Z" fill="#E0A030"/>`;
    extra=`<path d="M32 50 Q30 24 60 23 Q90 24 88 50 Q80 34 62 36 Q46 38 32 50Z" fill="#E0A030"/><path d="M76 29 l9 -3 l-2 9 z M76 29 l-8 -4 l1 9 z" fill="#F670C1"/><circle cx="76" cy="29" r="2.6" fill="#FFD166"/><circle cx="43" cy="62" r="4.5" fill="#F7A1A1" opacity=".8"/><circle cx="77" cy="62" r="4.5" fill="#F7A1A1" opacity=".8"/>`;
  } else if(id==="zed"){     // người ngoài hành tinh xanh lá, hai ăng-ten
    sleeve="#7B61FF"; eye="#1b1b22";
    body=`<rect x="36" y="76" width="48" height="44" rx="14" fill="#7B61FF"/><circle cx="60" cy="96" r="7" fill="#FFD166"/><circle cx="60" cy="96" r="3" fill="#7B61FF"/>`;
    top=sline("M48 28 Q42 14 34 10","#7BC443",3)+sline("M72 28 Q78 14 86 10","#7BC443",3)+`<circle cx="33" cy="9" r="5" fill="#F670C1"/><circle cx="87" cy="9" r="5" fill="#F670C1"/>`;
    head=`<circle cx="60" cy="52" r="28" fill="#9BE564"/><circle cx="76" cy="38" r="3" fill="#7BC443"/><circle cx="43" cy="36" r="2.2" fill="#7BC443"/><circle cx="82" cy="58" r="2.2" fill="#7BC443"/>`;
    extra=`<circle cx="43" cy="62" r="4.5" fill="#7BC443" opacity=".7"/><circle cx="77" cy="62" r="4.5" fill="#7BC443" opacity=".7"/>`;
  } else if(id==="robo"){
    sleeve="#7B8794"; eye="#3DE0F0"; ink="#3DE0F0";
    body=`<rect x="36" y="76" width="48" height="44" rx="10" fill="#9AA5B1"/><circle cx="60" cy="96" r="7" fill="#3DE0F0"/><rect x="44" y="108" width="32" height="4" rx="2" fill="#7B8794"/>`;
    head=sline("M60 26 L60 12","#7B8794",3)+`<circle cx="60" cy="10" r="4.5" fill="#E8483A"/><rect x="32" y="26" width="56" height="50" rx="12" fill="#C9D1D9" stroke="#7B8794" stroke-width="2"/>`
      + `<rect x="38" y="36" width="44" height="34" rx="7" fill="#1D2A3A"/><rect x="26" y="44" width="6" height="14" rx="2" fill="#7B8794"/><rect x="88" y="44" width="6" height="14" rx="2" fill="#7B8794"/>`;
  }
  return `<svg viewBox="0 0 120 124" aria-hidden="true">${body}${sline(A[0],sleeve,9)}${sline(A[1],sleeve,9)}${top}${head}${extra}${heroFace(pose,eye,ink)}${over}</svg>`;
}
// Thú cưng nhỏ (6 con, mở khóa theo cấp): mèo, chó, cú, cáo, thỏ, voi ma mút. Tư thế: idle (đứng), happy (giơ tay cổ vũ, nhảy), sad (buồn, tai cụp), special (động tác riêng của từng loài: cún sủa, mèo vươn vai, cú xoay đầu, cáo vẫy đuôi, thỏ nhảy, voi ma mút giơ vòi rống; chỉ gọi qua petSpecial()).
// petSVG(id, pose): pose nhận cả tên tư thế của nhân vật (happy -> happy; worry / bonk -> sad; còn lại -> idle).
const petPoseOf = p => p==="special" ? "special" : p==="happy"||p==="cheer" ? "happy" : p==="worry"||p==="bonk"||p==="sad" ? "sad" : "idle";
function petEyes(pose,y,ink){
  return pose==="happy" ? sline(`M31 ${y} Q35 ${y-6} 39 ${y} M41 ${y} Q45 ${y-6} 49 ${y}`,ink,2.6)
    : pose==="sad" ? sline(`M31 ${y+1} Q35 ${y+4} 39 ${y+1} M41 ${y+1} Q45 ${y+4} 49 ${y+1}`,ink,2.6)+`<path d="M34 ${y+6} Q31 ${y+11} 34 ${y+12} Q37 ${y+11} 34 ${y+6}Z" fill="#4BA3F2"/>`
    : `<circle cx="35" cy="${y}" r="3" fill="${ink}"/><circle cx="45" cy="${y}" r="3" fill="${ink}"/><circle cx="36" cy="${y-1.2}" r="1" fill="#fff"/><circle cx="46" cy="${y-1.2}" r="1" fill="#fff"/>`;
}
function petMouth(pose,y,ink){
  return pose==="happy" ? `<path d="M35 ${y} Q40 ${y+9} 45 ${y}Z" fill="#8B2E2E"/>`
    : pose==="sad" ? sline(`M36 ${y+4} Q40 ${y-1} 44 ${y+4}`,ink,2.2)
    : sline(`M36 ${y} Q38 ${y+3} 40 ${y} Q42 ${y+3} 44 ${y}`,ink,2);
}
function petSVG(id, pose){
  if(NV[id] && NV[id].kind==="pet") return nvSVG(id,pose);
  pose = petPoseOf(pose);
  const sp = pose==="special", happy = pose==="happy", sad = pose==="sad", ink = "#2b2b33";
  const spg = (cls,ox,oy,inner) => `<g class="${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;   // nhóm có điểm xoay riêng cho hoạt ảnh special
  const dy = sad ? 3 : 0;                                   // đầu cúi xuống khi buồn
  const arms = (c,w) => happy ? sline("M23 56 Q10 46 13 31",c,w||7)+sline("M57 56 Q70 46 67 31",c,w||7)+`<circle cx="13" cy="30" r="4.8" fill="${c}"/><circle cx="67" cy="30" r="4.8" fill="${c}"/>` : "";
  const feet = c => `<ellipse cx="31" cy="71" rx="6.5" ry="4" fill="${c}"/><ellipse cx="49" cy="71" rx="6.5" ry="4" fill="${c}"/>`;
  const shadow = `<ellipse cx="40" cy="73" rx="24" ry="3" fill="#000" opacity=".1"/>`;
  const body = (c,b) => `<ellipse cx="40" cy="58" rx="19" ry="15" fill="${c}"/><ellipse cx="40" cy="61" rx="11" ry="10" fill="${b}"/>`;
  const wrap = inner => `<svg viewBox="0 0 80 76" aria-hidden="true">${shadow}${inner}</svg>`;
  if(id==="cun"){           // chó nâu, tai cụp, lưỡi thè khi vui
    const C="#C48A5A", E="#7A4B2A", B="#F3DDC2";
    const ear = (x,rot) => `<ellipse cx="${x}" cy="${30+dy}" rx="6.5" ry="11" fill="${E}" transform="rotate(${rot} ${x} ${30+dy})"/>`;
    const tl = sline(happy?"M57 62 Q70 54 66 40":"M57 62 Q70 60 68 50",C,6);
    const bark = `<path d="M34 41 Q40 56 46 41Z" fill="#8B2E2E"/><path d="M37 48 Q40 45 43 48 Q40 53 37 48Z" fill="#F0668B"/>`;
    const wave = sp ? `<g class="sp-wave" fill="none" stroke="#7A4B2A" stroke-width="2" stroke-linecap="round"><path d="M65 25 Q68 29 65 33"/><path d="M69 22 Q75 29 69 36"/></g>` : "";
    return wrap((sp?spg("sp-tail",57,62,tl):tl)+body(C,B)+arms(C)+feet(C)
      +ear(24,happy?-38:sad?24:14)+ear(56,happy?38:sad?-24:-14)
      +`<g transform="translate(0 ${dy})">${sp?`<g class="sp-head" style="transform-origin:40px 46px">`:""}<circle cx="40" cy="32" r="17" fill="${C}"/><circle cx="48" cy="29" r="6.5" fill="${E}" opacity=".5"/><ellipse cx="40" cy="39" rx="9.5" ry="7" fill="${B}"/><ellipse cx="40" cy="36" rx="3.8" ry="2.7" fill="${ink}"/>${petEyes(sp?"idle":pose,30,ink)}${sp?bark:petMouth(pose,41,ink)}${happy?`<path d="M40 46 q0 7 4 7 q3 0 2 -7z" fill="#F0668B"/>`:""}${sp?"</g>":""}</g>`+wave);
  }
  if(id==="cu"){            // cú mèo: mắt to, cánh vỗ lên khi vui
    const C="#8C6A4F", W="#6E5139", D="#F3E6D0", beak="#F2A03C", d=sad?2:0;
    const wing = (x,rot) => `<ellipse cx="${x}" cy="${happy?44:52}" rx="7" ry="14" fill="${W}" transform="rotate(${rot} ${x} ${happy?44:52})"/>`;
    const eye = x => happy ? sline(`M${x-5} 34 Q${x} 27 ${x+5} 34`,ink,2.6)
      : sad ? sline(`M${x-5} 35 Q${x} 39 ${x+5} 35`,ink,2.6)+`<path d="M${x-2} 40 Q${x-5} 45 ${x-2} 46 Q${x+1} 45 ${x-2} 40Z" fill="#4BA3F2"/>`
      : `<g class="${sp?"sp-eye":"g-eye"}"><circle cx="${x}" cy="34" r="6.2" fill="#fff"/><circle cx="${x}" cy="34" r="3.3" fill="${ink}"/><circle cx="${x+1}" cy="32.6" r="1.1" fill="#fff"/></g>`;
    const tuft = `<path d="M19 26 L22 9 L33 21Z M61 26 L58 9 L47 21Z" fill="${C}"/>`;
    return wrap(wing(15,happy?40:8)+wing(65,happy?-40:-8)+`<ellipse cx="40" cy="46" rx="24" ry="26" fill="${C}"/><ellipse cx="40" cy="57" rx="14" ry="13" fill="#E9D3B5"/>`
      +sline("M33 54 q3 3 6 0 M41 54 q3 3 6 0 M36 61 q3 3 6 0","#B89A78",1.8)
      +(sp?"":tuft)+`<g transform="translate(0 ${d})">${sp?`<g class="sp-head" style="transform-origin:40px 44px">${tuft}`:""}<circle cx="31" cy="34" r="11" fill="${D}"/><circle cx="49" cy="34" r="11" fill="${D}"/>${eye(31)}${eye(49)}<path d="M37 40 L43 40 L40 47Z" fill="${beak}"/>${sp?"</g>":""}</g>`
      +`<ellipse cx="32" cy="72" rx="6" ry="2.6" fill="${beak}"/><ellipse cx="48" cy="72" rx="6" ry="2.6" fill="${beak}"/>`);
  }
  if(id==="cao"){           // cáo lửa: tai nhọn, đuôi to đầu trắng, tất đen
    const C="#E8672A", K="#3A2A22";
    const tail = happy ? `<path d="M58 64 Q84 56 74 26 Q68 46 56 54Z" fill="${C}"/><path d="M74 26 Q80 38 77 46 Q71 44 69 36Z" fill="#fff"/>`
      : `<path d="M58 66 Q84 66 76 40 Q70 54 58 58Z" fill="${C}"/><path d="M76 40 Q81 50 77 58 Q72 54 71 47Z" fill="#fff"/>`;
    const spTail = `<path d="M58 66 Q84 62 78 34 Q70 52 58 58Z" fill="${C}"/><path d="M78 34 Q82 46 78 55 Q73 51 72 43Z" fill="#fff"/>`;
    return wrap((sp?spg("sp-tail",58,64,spTail):tail)+body(C,"#FFF1E3")+arms(C)+`<ellipse cx="31" cy="71" rx="6.5" ry="4" fill="${K}"/><ellipse cx="49" cy="71" rx="6.5" ry="4" fill="${K}"/>`
      +(sad?`<path d="M23 28 L11 24 L25 15Z M57 28 L69 24 L55 15Z" fill="${C}"/>`:`<path d="M24 24 L25 3 L38 16Z M56 24 L55 3 L42 16Z" fill="${C}"/><path d="M27 19 L27.5 9 L34 16Z M53 19 L52.5 9 L46 16Z" fill="${K}"/>`)
      +`<g transform="translate(0 ${dy})"><circle cx="40" cy="32" r="17" fill="${C}"/><path d="M23 35 Q40 52 57 35 Q52 46 40 48 Q28 46 23 35Z" fill="#fff"/><circle cx="40" cy="42" r="2.5" fill="${ink}"/>${petEyes(sp?"happy":pose,30,ink)}${happy||sp?`<path d="M36 45 Q40 52 44 45Z" fill="#8B2E2E"/>`:sad?sline("M37 48 Q40 45 43 48",ink,2):sline("M37 45 Q40 48 43 45",ink,2)}</g>`);
  }
  if(id==="tho"){           // thỏ bông: tai dài dựng khi vui, cụp khi buồn
    const C="#E6DFF3", I="#F7A1C4";
    const ear1 = (x,r,cls) => spg(cls,x,22,`<ellipse cx="${x}" cy="11" rx="5.5" ry="13" fill="${C}" transform="rotate(${r} ${x} 11)"/><ellipse cx="${x}" cy="11" rx="2.8" ry="9" fill="${I}" transform="rotate(${r} ${x} 11)"/>`);
    const ears = sp ? ear1(30,-4,"sp-ear")+ear1(50,4,"sp-ear r") : sad ? `<ellipse cx="20" cy="30" rx="5" ry="12" fill="${C}" transform="rotate(62 20 30)"/><ellipse cx="60" cy="30" rx="5" ry="12" fill="${C}" transform="rotate(-62 60 30)"/><ellipse cx="21" cy="30" rx="2.6" ry="8" fill="${I}" transform="rotate(62 21 30)"/><ellipse cx="59" cy="30" rx="2.6" ry="8" fill="${I}" transform="rotate(-62 59 30)"/>`
      : `<ellipse cx="30" cy="11" rx="5.5" ry="13" fill="${C}" transform="rotate(${happy?-10:-4} 30 11)"/><ellipse cx="50" cy="11" rx="5.5" ry="13" fill="${C}" transform="rotate(${happy?10:4} 50 11)"/><ellipse cx="30" cy="11" rx="2.8" ry="9" fill="${I}" transform="rotate(${happy?-10:-4} 30 11)"/><ellipse cx="50" cy="11" rx="2.8" ry="9" fill="${I}" transform="rotate(${happy?10:4} 50 11)"/>`;
    return wrap(`<circle cx="61" cy="64" r="6.5" fill="#fff"/>`+body(C,"#fff")+arms(C)+feet(C)+ears
      +`<g transform="translate(0 ${dy})"><circle cx="40" cy="32" r="17" fill="${C}"/><circle cx="29" cy="38" r="4" fill="${I}" opacity=".7"/><circle cx="51" cy="38" r="4" fill="${I}" opacity=".7"/><path d="M38 36 h4 l-2 2.6z" fill="#E87A9A"/>${petEyes(sp?"happy":pose,30,ink)}${happy||sp?`<path d="M35 40 Q40 48 45 40Z" fill="#8B2E2E"/><rect x="38" y="40" width="4" height="4" rx="1" fill="#fff"/>`:sad?sline("M36 44 Q40 41 44 44",ink,2.2):sline("M36 40 Q38 43 40 40 Q42 43 44 40",ink,2)}</g>`);
  }
  if(id==="voi"){           // voi ma mút: lông nâu xù, tai to, ngà cong; vòi vẫy sang bên khi vui, rủ thẳng khi buồn, giơ cao rống khi special (miệng nằm dưới vòi nên chỉ thấy khi vòi giơ)
    const C="#8A5634", D="#5E3720", B="#B07A52", I="#D9A07E", T="#FFF4DC";
    const ear = (x,s) => { const r = happy ? 26*s : sad ? -22*s : 8*s, y = (sad?36:31)+dy;
      return `<g transform="rotate(${r} ${x+10*s} ${y-6})"><ellipse cx="${x}" cy="${y}" rx="10" ry="13" fill="${C}"/><ellipse cx="${x+1.5*s}" cy="${y+1}" rx="6" ry="9" fill="${I}"/></g>`; };
    const fur = sline("M23 54 l-3 3 l3 2 l-3 3 M57 54 l3 3 l-3 2 l3 3",D,1.8)+sline("M33 50 l2 -3 l2 3 M43 50 l2 -3 l2 3",D,1.6);
    const tusk = s => sline(`M${40-5*s} 40 Q${40-15*s} 46 ${40-11*s} 55`,"#CDB88F",5.2)+sline(`M${40-5*s} 40 Q${40-15*s} 46 ${40-11*s} 55`,T,3.4);
    const trunkD = sp ? "M40 36 Q37 24 43 13 Q46 8 51 10" : happy ? "M40 37 Q49 42 55 36 Q60 30 55 27" : sad ? "M40 37 Q41 50 40 62" : "M40 37 Q40 50 37 56 Q35 61 40 61";
    const trunk = sline(trunkD,D,8.4)+sline(trunkD,C,6)+sline(sad?"M38 46 h4 M38 52 h4 M38 57 h4":"M38 45 h4 M37 50 h4",D,1.2);
    const toot = sp ? `<g class="sp-wave" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round"><path d="M55 6 Q59 9 57 14"/><path d="M59 2 Q66 9 61 17"/></g>` : "";
    const feet = `<ellipse cx="30" cy="70" rx="7.5" ry="5" fill="${D}"/><ellipse cx="50" cy="70" rx="7.5" ry="5" fill="${D}"/>`+sline("M27 72.5 h2 M31 72.5 h2 M47 72.5 h2 M51 72.5 h2",T,1.4);
    return wrap(sline("M58 62 Q66 64 66 56",D,2.6)+`<circle cx="66.5" cy="55" r="2.6" fill="${D}"/>`+body(C,B)+fur+arms(C)+feet+ear(22,-1)+ear(58,1)
      +`<g transform="translate(0 ${dy})"><circle cx="40" cy="31" r="17" fill="${C}"/>${sline("M33 15 Q35 9 38 14 M38 14 Q40 6 43 14 M43 14 Q46 9 47 15",D,2.6)}`
      +`${petEyes(sp?"happy":pose,28,ink)}${happy||sp?`<path d="M35 42 Q40 51 45 42Z" fill="#8B2E2E"/>`:""}`
      +tusk(1)+tusk(-1)+(sp?spg("sp-tail",40,37,trunk+toot):trunk)+`</g>`);
  }
  // mèo cam (mặc định)
  const C="#F2994A", B="#FFE2BF";
  const tail = sline(happy||sp?"M58 62 Q78 54 70 34":"M58 64 Q78 62 72 46",C,6);
  const ears = sad ? `<path d="M24 30 L12 24 L27 17Z M56 30 L68 24 L53 17Z" fill="${C}"/>`
    : `<path d="M25 24 L26 7 L38 17Z M55 24 L54 7 L42 17Z" fill="${C}"/><path d="M28 20 L28.5 12 L34 17Z M52 20 L51.5 12 L46 17Z" fill="#F7A1A1"/>`;
  const meow = `<ellipse cx="40" cy="43" rx="3.2" ry="3.8" fill="#8B2E2E"/>`;
  const stretch = c => sline("M24 58 Q12 60 8 66",c,7)+sline("M56 58 Q68 60 72 66",c,7)+`<circle cx="8" cy="66.5" r="4.4" fill="${c}"/><circle cx="72" cy="66.5" r="4.4" fill="${c}"/>`;
  return wrap(tail+body(C,B)+(sp?stretch(C):arms(C))+feet(C)+ears
    +`<g transform="translate(0 ${dy})"><circle cx="40" cy="32" r="17" fill="${C}"/>${sline("M40 16 L40 22 M35 17 L36 22 M45 17 L44 22","#C96F1E",2)}<ellipse cx="40" cy="39" rx="7.5" ry="5.5" fill="${B}"/><path d="M38 36 h4 l-2 2.6z" fill="#E87A8A"/>${sline("M21 34 L30 36 M21 40 L30 39 M59 34 L50 36 M59 40 L50 39","#8a5420",1.4)}${petEyes(sp?"happy":pose,30,ink)}${sp?meow:petMouth(pose,41,ink)}</g>`);
}
const PET_SP = { meo:{t:"Meooo~",ms:2400}, cun:{t:"Gâu! Gâu!",ms:2300}, cu:{t:"Húuu…",ms:2900}, cao:{t:"Yip yip!",ms:2400}, tho:{t:"Tưng tưng!",ms:2200}, voi:{t:"Toòoot! 🎺",ms:2300} };
function petSpecial(box, pid, back, bub){
  if(!box || box.dataset.sp || !pid) return false;
  const sp=PET_SP[pid]||{t:"✨",ms:2400}, cls="sp-"+(PET_SP[pid]?pid:"nv");
  box.dataset.sp="1"; box.classList.add("sp-on",cls); box.innerHTML=petSVG(pid,"special");
  if(bub) bub(sp.t);
  setTimeout(()=>{ delete box.dataset.sp; box.classList.remove("sp-on",cls); const bb=box.parentElement&&box.parentElement.querySelector(".g-pet-bub"); if(bb) bb.classList.remove("in"); if(box.isConnected) box.innerHTML=back(); }, sp.ms);
  return true;
}
const spNext = () => Date.now()+8000+Math.random()*4000;
// gậy bóng chày (cầm ở gốc (0,0), thân gậy hướng lên -y)
