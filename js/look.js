// ===================== look.js : shading that gives shapes more depth =====================
// Three small changes to how things are lit and coloured. None adds a draw call or a triangle.
//   edge:   soldiers and vehicles catch a little sky light along their edges, so they stand out from what is
//           behind them instead of looking flat (it scales with the light already there, so nights stay dark)
//   ground: the ground gets a fine grain when you are close to it and broad soft patches further away, instead
//           of one blurry speckle everywhere
//   colour: a touch more contrast and richer colour on everything in the world, applied before the haze
//   sky:    thin high wisps of cloud painted into the sky behind the solid clouds
// Each can be switched off here.
const LOOK = { edge: true, ground: !LITE, bump: false, colour: true, sky: !LITE };   // bump: the speckle also catching the light. It looked only a little better and cost the most to draw, so it is off
try { const o = localStorage.getItem('bf_look') || ''; if (o === 'off') LOOK.edge = LOOK.ground = LOOK.colour = LOOK.sky = false; if (o === 'noground') LOOK.ground = false; if (o === 'bump') LOOK.bump = true; } catch (e) { }   // for comparing before and after

(function () {
  const chain = (mat, fn) => { const old = mat.onBeforeCompile; mat.onBeforeCompile = function (shader, r) { if (old) old.call(this, shader, r); fn(shader); }; mat.needsUpdate = true; };
  if (LOOK.edge) {
    // soldiers are lit per corner (cheap), so the edge light is worked out there too: it costs nothing per pixel
    const edgeV = sh => { sh.vertexShader = sh.vertexShader.replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\n\t{ float bfEdge = 1.0 - max( dot( geometry.normal, geometry.viewDir ), 0.0 ); vIndirectFront += vIndirectFront * ( bfEdge * bfEdge * bfEdge ) * 1.7; }'); };
    if (typeof SOLDIER_MAT !== 'undefined') chain(SOLDIER_MAT, edgeV);
    if (typeof SOLDIER_SKIN !== 'undefined') chain(SOLDIER_SKIN, edgeV);
    // vehicles are lit per pixel; three multiplies more (left out on phones)
    const edgeF = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\t{ float bfEdge = 1.0 - saturate( dot( geometry.normal, geometry.viewDir ) ); reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * ( bfEdge * bfEdge * bfEdge ) * 1.3; }'); };
    if (!LITE) for (const m of [typeof VEH_MAT !== 'undefined' && VEH_MAT, typeof VEH_SKIN !== 'undefined' && VEH_SKIN]) if (m) { chain(m, edgeF); m.shininess = 36; m.specular.setHex(0x3e3e3e); }   // and the paint is a little glossier in the sun
  }
  if (LOOK.ground && typeof terrainMesh !== 'undefined' && terrainMesh && terrainMesh.material && terrainMesh.material.map) {
    if (LOOK.bump) { terrainMesh.material.bumpMap = terrainMesh.material.map; terrainMesh.material.bumpScale = 0.035; }   // the speckle also catches the light, so the ground has a little relief
    chain(terrainMesh.material, sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
	{ float bfNear = 1.0 - smoothstep( 5.0, 30.0, length( vViewPosition ) );
	  vec3 bfFine = texture2D( map, vUv * 5.3 ).rgb, bfBroad = texture2D( map, vUv * 0.083 + 0.31 ).rgb;
	  diffuseColor.rgb *= mix( vec3( 1.0 ), bfFine * 1.13, bfNear * 0.9 ) * ( 0.72 + 0.32 * bfBroad.g ); }`);
    });
  }
  if (LOOK.colour) {
    // every built-in material ends with the haze step, so the colour change goes just before it: the haze still
    // fades to exactly the sky's horizon colour, and the sky and water (which have their own shaders) are untouched
    THREE.ShaderChunk.fog_fragment = `
	{ vec3 bfC = gl_FragColor.rgb; float bfL = dot( bfC, vec3( 0.299, 0.587, 0.114 ) );
	  bfC = mix( vec3( bfL ), bfC, 1.13 ); bfC = ( bfC - 0.45 ) * 1.07 + 0.45; gl_FragColor.rgb = max( bfC, 0.0 ); }
` + THREE.ShaderChunk.fog_fragment;
  }
  if (LOOK.sky && typeof sky !== 'undefined' && sky.material && sky.material.fragmentShader && sky.material.fragmentShader.indexOf('gl_FragColor = vec4(c, 1.0);') > 0) {
    // wisps take the horizon's own colour, so they are pale by day and all but invisible at night
    sky.material.fragmentShader = sky.material.fragmentShader.replace('void main(){', `float bfH( vec2 p ){ return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
    float bfN( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( bfH( i ), bfH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( bfH( i + vec2( 0.0, 1.0 ) ), bfH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
    void main(){`).replace('gl_FragColor = vec4(c, 1.0);', `if ( h > 0.02 ) { vec2 q = d.xz / ( h + 0.25 ) * vec2( 1.0, 2.6 ); float n = bfN( q * 1.1 ) * 0.6 + bfN( q * 2.7 + 5.3 ) * 0.4;
        c = mix( c, hor * 1.1 + 0.05, smoothstep( 0.56, 0.86, n ) * smoothstep( 0.02, 0.28, h ) * 0.55 ); }
      gl_FragColor = vec4(c, 1.0);`);
    sky.material.needsUpdate = true;
  }
})();
