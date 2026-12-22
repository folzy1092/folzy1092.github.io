/* True software 3D fallback: same geometry + orthographic camera, CPU depth buffer.
   No WebGL, screenshot substitution or external service. */
import * as T from './vendor/three.module.min.js';

export function createSoftwareRenderer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)throw Error('Canvas 2D is not available');
  const textureData=new WeakMap(), materialData=new WeakMap();
  const stats={triangles:0,calls:0};
  const lm=new T.Matrix4(), pm=new T.Matrix4(), nm=new T.Matrix3(), norm=new T.Vector3(), color=new T.Color();
  let w=1,h=1,D,img,scale=1;
  function setSize(cssW,cssH) {
    scale=Math.min(1,670/cssW,490/cssH);w=Math.max(2,Math.round(cssW*scale));h=Math.max(2,Math.round(cssH*scale));
    canvas.width=w;canvas.height=h;D=new Float32Array(w*h);img=ctx.createImageData(w,h);
  }
  function base(mat){
    if(materialData.has(mat))return materialData.get(mat);
    color.copy(mat.color??new T.Color(0xffffff)).convertLinearToSRGB();
    let tex=null;const map=mat.map,input=map?.image;
    if(input?.width&&input?.height&&input.getContext){
      if(!textureData.has(input))textureData.set(input,{w:input.width,h:input.height,d:input.getContext('2d').getImageData(0,0,input.width,input.height).data});
      tex=textureData.get(input);
    }
    const result={r:color.r*255,g:color.g*255,b:color.b*255,tex,opacity:mat.opacity??1,transparent:!!mat.transparent,
      alphaTest:mat.alphaTest??0,rim:mat.metalness??0,front:mat.side===T.FrontSide};
    materialData.set(mat,result);return result;
  }
  const cart=new WeakMap();
  function draw(mesh,camera,depth,pix){
    const g=mesh.geometry, p=g.attributes.position, normals=g.attributes.normal, uv=g.attributes.uv, ix=g.index, mat=base(mesh.material);if(!p||!ix)return;
    const m=pm.multiplyMatrices(lm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),mesh.matrixWorld).elements;
    const a=nm.getNormalMatrix(mesh.matrixWorld).elements;
    let v=cart.get(g);if(!v){v=new Float32Array(p.count*5);cart.set(g,v)}
    for(let i=0,k=0;i<p.count;i++,k+=5){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=normals?.getX(i)??0,ny=normals?.getY(i)??1,nz=normals?.getZ(i)??0;
      v[k]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*w*.5;v[k+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13]))*h*.5;v[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      norm.set(a[0]*nx+a[3]*ny+a[6]*nz,a[1]*nx+a[4]*ny+a[7]*nz,a[2]*nx+a[5]*ny+a[8]*nz).normalize();
      const key=Math.max(0,(-.40*norm.x+.68*norm.y+.60*norm.z)),rim=Math.max(0,(.69*norm.x+.22*norm.y-.67*norm.z));
      v[k+3]=.56+.47*key+.16*rim;v[k+4]=.28*mat.rim*Math.pow(key,12);
    }
    const ixs=ix.array, tex=mat.tex, u=uv?.array;
    stats.calls++;stats.triangles+=ix.count/3;
    for(let i=0;i<ix.count;i+=3){
      const ia=ixs[i],ib=ixs[i+1],ic=ixs[i+2],aa=ia*5,bb=ib*5,cc=ic*5;
      const x=v[aa],y=v[aa+1],xb=v[bb],yb=v[bb+1],xc=v[cc],yc=v[cc+1];
      const den=(yb-yc)*(x-xc)+(xc-xb)*(y-yc);
      if(Math.abs(den)<.002||mat.front&&den>=0)continue;
      const xl=Math.max(0,Math.floor(Math.min(x,xb,xc))),xr=Math.min(w-1,Math.ceil(Math.max(x,xb,xc)));
      const yt=Math.max(0,Math.floor(Math.min(y,yb,yc))),yd=Math.min(h-1,Math.ceil(Math.max(y,yb,yc)));
      if(xl>xr||yt>yd)continue;
      const fx=(yb-yc)/den,fy=(xc-xb)/den,gx=(yc-y)/den,gy=(x-xc)/den;
      const za=v[aa+2],zb=v[bb+2],zc=v[cc+2],la=v[aa+3],lb=v[bb+3],lc=v[cc+3],ra=v[aa+4],rb=v[bb+4],rc=v[cc+4];
      for(let py=yt;py<=yd;py++){
        let f=fx*(xl+.5-xc)+fy*(py+.5-yc),q=gx*(xl+.5-xc)+gy*(py+.5-yc);
        for(let px=xl,j=py*w+xl;px<=xr;px++,j++,f+=fx,q+=gx){
          const z0=1-f-q;if(f<-.00001||q<-.00001||z0<-.00001)continue;
          const z=f*za+q*zb+z0*zc;if(z>depth[j]+.000001)continue;
          const lum=f*la+q*lb+z0*lc,spec=100*(f*ra+q*rb+z0*rc);
          let R=mat.r,G=mat.g,B=mat.b,alpha=mat.opacity;
          if(tex&&u){
            const uu=f*u[ia*2]+q*u[ib*2]+z0*u[ic*2],vv=f*u[ia*2+1]+q*u[ib*2+1]+z0*u[ic*2+1];
            const tx=Math.max(0,Math.min(tex.w-1,(uu*tex.w)|0)),ty=Math.max(0,Math.min(tex.h-1,((1-vv)*tex.h)|0)),ti=4*(ty*tex.w+tx);
            R*=tex.d[ti]/255;G*=tex.d[ti+1]/255;B*=tex.d[ti+2]/255;alpha*=tex.d[ti+3]/255;
          }
          if(alpha<=Math.max(.005,mat.alphaTest))continue;
          const o=4*j;raster(pix,o,R*lum+spec,G*lum+spec,B*lum+spec,alpha);
          if(!mat.transparent)depth[j]=z;
        }
      }
    }
  }
  function raster(p,o,r,g,b,a){
    if(a>=.999){p[o]=r;p[o+1]=g;p[o+2]=b;p[o+3]=255;return}
    const k=p[o+3]/255*(1-a),sum=a+k;if(sum===0)return;
    p[o]=(r*a+p[o]*k)/sum;p[o+1]=(g*a+p[o+1]*k)/sum;p[o+2]=(b*a+p[o+2]*k)/sum;p[o+3]=sum*255;
  }
  return {
    info:{render:stats},setSize,setPixelRatio(){},setClearColor(){},getContext(){return {isContextLost:()=>false}},dispose(){},
    render(scene,camera){
      if(!D)return;D.fill(Infinity);img.data.fill(0);stats.calls=0;stats.triangles=0;
      camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);const solid=[],transparent=[];
      scene.traverseVisible(o=>{if(o.isMesh&&o.material)(o.material.transparent?transparent:solid).push(o)});
      for(const m of solid)draw(m,camera,D,img.data);
      for(const m of transparent)draw(m,camera,D,img.data);
      ctx.putImageData(img,0,0);
    }
  };
}
