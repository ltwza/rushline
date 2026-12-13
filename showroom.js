/* Both the lobby and the equipment preview share the main WebGL context. */
(function(T){
  'use strict';
  function lights(scene) {
    scene.add(new T.HemisphereLight(0xf6f9ff,0xb8b7ff,1.74));
    for(const [color,strength,x,y,z] of [[0xfff3e5,2.27,-4,7,5],[0x66deff,2.3,-4,2,-5],[0xff9ae0,1.65,6,4,-4]]){
      const sun=new T.DirectionalLight(color,strength);
      sun.position.set(x,y,z);scene.add(sun);
    }
  }
  function newDisplayModel(kind,id,color) {
    if(kind==='cars')return makeKart(T,color??Collection.catalog.cars[id].paint,0,id,-1);
    if(kind==='pets')return makeCompanion(T,id);
    return makePilot(T,id);
  }
  function contactShadow() {
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){float d=length(v-.5)*2.;gl_FragColor=vec4(.015,.022,.12,.78*(1.-smoothstep(.12,1.,d)));}'});
    const mesh=new T.Mesh(new T.PlaneGeometry(1.84,1.26),mat);
    mesh.rotation.x=-Math.PI/2;mesh.position.y=.012;
    return mesh;
  }
  class Showroom {
    constructor(renderer) {
      this.renderer=renderer;
      this.scene=new T.Scene();
      lights(this.scene);
      this.group=new T.Group();
      this.scene.add(this.group);
      this.camera=new T.PerspectiveCamera(27,1,.1,80);
      this.camera.position.set(0,2.55,12);
      this.camera.lookAt(0,0,0);
      this.models={};
      this.turn=0;
      this.mirror=new T.WebGLRenderTarget(640,360);
      this.mirrorScene=new T.Scene();
      this.ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
      // Render the model reflections on the painted terrace, slightly diffused.
      this.mirrorMat=new T.ShaderMaterial({
        uniforms:{photo:{value:this.mirror.texture},floorY:{value:.3}},
        transparent:true,depthWrite:false,depthTest:false,
        vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:[
          'varying vec2 v;uniform sampler2D photo;uniform float floorY;',
          'void main(){float h=max(0.,floorY-v.y); vec2 b=vec2(.0009,.0016)+.016*h;',
          'vec4 c=texture2D(photo,v)*.2;',
          'for(int i=0;i<8;i++){float a=float(i)*.785398;c+=texture2D(photo,v+b*vec2(cos(a),sin(a)))*.1;}',
          'gl_FragColor=vec4(c.rgb/max(.01,c.a),c.a*.32*(1.-smoothstep(0.,.255,h)));',
          '#include <colorspace_fragment>',
          '}'].join('\n')
      });
      this.mirrorScene.add(new T.Mesh(new T.PlaneGeometry(2,2),this.mirrorMat));
    }
    display(kind,id,garage) {
      this.turn=0;
      this.kind=kind;
      for(const key of ['cars','pilots','pets']) {
        const choice=key===kind?id:garage.gear[key];
        const paint=key==='cars'?garage.paints[choice]:undefined;
        const signature=choice+'-'+paint;
        let model=this.models[key];
        if(!model||model.userData.signature!==signature){
          if(model)releaseModel(model);
          model=newDisplayModel(key,choice,paint);
          model.userData.signature=signature;
          if(!model.userData.shadow){
            model.userData.shadow=contactShadow();
            model.add(model.userData.shadow);
          }
          this.group.add(model);
          this.models[key]=model;
        }
        model.visible=!kind||key===kind;
      }
    }
    draw(t,dt) {
      const r=this.renderer,cam=this.camera;
      const width=innerWidth,height=innerHeight,aspect=width/height,portrait=aspect<1.06;
      const focus=this.kind,baseline=focus?(portrait?.368:focus==='cars'?.618:.651):(portrait?.555:.735);
      const h=cam.position.length()*2*Math.tan(cam.fov*Math.PI/360),w=h*aspect;
      if(this.lastWidth!==width||this.lastHeight!==height||this.lastY!==baseline) {
        this.lastWidth=width;this.lastHeight=height;this.lastY=baseline;
        cam.aspect=aspect;
        cam.setViewOffset(width,height,0,(.5-baseline)*height,width,height);
        cam.updateProjectionMatrix();
        this.mirror.setSize(Math.round(Math.min(width,720)),Math.round(Math.min(width,720)/aspect));
        this.mirrorMat.uniforms.floorY.value=1-baseline;
      }
      const scale=Math.min(w/9.9,h/4.55);
      const car=this.models.cars,driver=this.models.pilots,pet=this.models.pets;
      const carX=focus?(portrait?.5:.302):(portrait?.325:.279);
      car.position.set((carX-.5)*w,0,focus?0:-.49);
      const longBody=car.userData.signature.startsWith('5-');
      car.scale.setScalar((longBody?.94:1)*(focus?Math.min(w*(portrait?.76:.436)/4.6,h*(portrait?.54:.77)/4.6):
        portrait?Math.min(w*.585/4.6,h*.47/4.6):scale*.963));
      car.rotation.y=(portrait?2.2:2.38)+this.turn+.035*Math.sin(t*.5);
      if(car.visible)car.userData.update(dt,0,-.25,0,0,t);
      driver.position.set(((focus?(portrait?.5:.302):(portrait?.625:.488))-.5)*w,0,focus?0:.54);
      driver.scale.setScalar(focus?Math.min((portrait?.246:.478)*h/2.45,.31*w):
        portrait?Math.min(w*.196,h*.138):scale*1.04);
      driver.rotation.y=(focus?this.turn:-.16)+.038*Math.sin(t*.97);
      if(driver.visible)driver.userData.update(t);
      pet.position.set(((focus?(portrait?.5:.302):(portrait?.84:.627))-.5)*w,0,focus?0:.66);
      pet.scale.setScalar(focus?Math.min(w*.31,h*(portrait?.205:.365)):portrait?w*.171:scale*.94);
      pet.rotation.y=(focus?this.turn:-.36)+.045*Math.sin(t*.77);
      if(pet.visible)pet.userData.update(t);
      r.setClearColor(0,0);
      r.setRenderTarget(this.mirror);
      this.group.scale.y=-1;
      for(const m of this.group.children)m.userData.shadow.visible=false;
      r.render(this.scene,cam);
      this.group.scale.y=1;
      for(const m of this.group.children)m.userData.shadow.visible=true;
      r.setRenderTarget(null);
      r.render(this.mirrorScene,this.ortho);
      r.autoClear=false;
      r.render(this.scene,cam);
      r.autoClear=true;
    }
  }
  window.Showroom=Showroom;
  window.newDisplayModel=newDisplayModel;
  window.showroomLights=lights;
})(THREE);
