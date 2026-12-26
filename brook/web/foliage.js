// Control regions in map pixels. Each group shares a branch joint (x,y), flexibility
// and a set of elliptical crowns. Trunks, river, buildings and paths stay uncovered.
const crowns=[
  // Left bank, above the crossing
  [382,386,1,[
    [305,355,59,45],[311,303,62,53],[352,291,67,61],[397,254,75,57],
    [429,291,68,49],[476,245,73,57],[544,250,88,68],[594,266,53,66],
    [634,325,50,44],[583,321,47,44],[497,339,58,35],[518,379,32,29]]],
  // Right bank, below the crossing
  [919,799,1,[
    [811,765,50,39],[850,725,63,57],[921,685,77,55],[973,678,73,62],
    [946,737,39,28],[1026,730,68,62],[1050,775,43,37]]],
  [286,845,.82,[[244,810,45,38],[290,781,53,42],[350,780,59,39],[366,811,39,35]]],
  // Orchard and far bank
  [1008,156,.77,[[969,103,67,50],[1021,92,71,49],[1040,129,34,29]]],
  [1174,249,.84,[[1135,179,74,77],[1196,180,71,72],[1107,217,47,33]]],
  [912,45,.84,[[917,3,109,35]]],
  [400,58,.87,[[327,21,50,60],[405,-8,91,35],[525,8,88,44],[588,9,65,29],[537,55,45,29]]],
  // Trees framing the four edges
  [51,103,1,[[50,27,75,67],[156,13,80,40],[94,98,46,34],[24,185,55,56]]],
  [1232,108,1,[[1094,4,82,60],[1186,37,104,75],[1250,128,51,54]]],
  [10,670,.94,[[9,565,89,58],[84,640,55,54],[16,602,56,45]]],
  [35,948,.83,[[20,836,67,86],[37,917,53,65],[49,1021,80,51]]],
  [69,1209,1,[[37,1124,94,93],[125,1112,72,76],[185,1200,65,53],[242,1196,43,37]]],
  [1206,1279,1,[[974,1249,88,61],[1066,1220,89,65],[1143,1245,65,55],
    [1198,1177,71,83],[1247,1030,37,87]]],
  // Smaller plants have shorter, springier stems.
  [565,493,.49,[[560,460,42,33]]],
  [353,700,.43,[[359,663,58,35]]],
  [858,612,.46,[[865,575,52,36]]],
  [833,871,.47,[[848,836,49,37]]],
  [1167,943,.55,[[1198,877,85,62],[1118,903,46,49]]]
];

function foliageMesh(){
  // Merge intersecting crowns on one lattice. Soft edges and pinned borders
  // prevent gaps where the moving canopy meets the stationary illustration.
  const step=10, n=Math.ceil(river.size/step)+1;
  const weights=new Float32Array(n*n);
  const arm=new Float32Array(n*n);
  const height=new Float32Array(n*n);
  const spring=new Float32Array(n*n);
  const smooth=t=>t*t*(3-2*t);
  for(const [rootX,rootY,flex,regions] of crowns){
    for(const [x,y,rx,ry] of regions){
      const endI=Math.min(n-1,Math.ceil((x+rx)/step));
      const endJ=Math.min(n-1,Math.ceil((y+ry)/step));
      for(let j=Math.max(1,Math.floor((y-ry)/step));j<endJ;j++){
        for(let i=Math.max(1,Math.floor((x-rx)/step));i<endI;i++){
          const px=i*step,py=j*step;
          const radial=Math.hypot((px-x)/rx,(py-y)/ry);
          if(radial>=1) continue;
          const edge=Math.min(px,py,river.size-px,river.size-py,(1-radial)*Math.min(rx,ry));
          const w=smooth(Math.min(1,edge/18));
          const index=j*n+i;
          if(w<=weights[index]) continue;
          weights[index]=w;
          arm[index]=Math.max(-1,Math.min(1,(px-rootX)/155));
          height[index]=Math.max(0,Math.min(1,(rootY-py)/125));
          spring[index]=flex;
        }
      }
    }
  }
  // Pin structural details enclosed by the foliage, tapering the nearby twigs.
  const fixed=[
    [254,68,28,41],[148,78,19,23],[115,126,28,11],[69,147,11,10],
    [60,493,50,37],[361,379,21,29],[395,350,14,17],[919,774,17,26],
    [1000,161,11,23],[1177,255,17,30],[281,840,13,25],
    [199,1121,22,20],[237,1144,51,10],[1020,916,54,26],
    [1149,798,80,17],[977,980,20,65]
  ];
  for(const [x,y,rx,ry] of fixed){
    for(let j=Math.max(0,Math.floor((y-ry-15)/step));j<n && j*step<y+ry+15;j++){
      for(let i=Math.max(0,Math.floor((x-rx-15)/step));i<n && i*step<x+rx+15;i++){
        const dist=Math.hypot((i*step-x)/rx,(j*step-y)/ry);
        weights[j*n+i]*=smooth(Math.min(1,Math.max(0,(dist-1)*Math.min(rx,ry)/15)));
      }
    }
  }
  const vertices=[],indices=[], ids=new Uint16Array(n*n);
  function vertex(k){
    if(!ids[k]){
      vertices.push(Math.min(1,(k%n)*step/river.size),Math.min(1,Math.floor(k/n)*step/river.size),
        weights[k],arm[k],height[k],spring[k]);
      ids[k]=vertices.length/6;
    }
    return ids[k]-1;
  }
  for(let j=0;j<n-1;j++) for(let i=0;i<n-1;i++){
    const k=j*n+i;
    if(weights[k]+weights[k+1]+weights[k+n]+weights[k+n+1]===0) continue;
    const a=vertex(k), b=vertex(k+1), c=vertex(k+n), d=vertex(k+n+1);
    indices.push(a,b,c,c,b,d);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
