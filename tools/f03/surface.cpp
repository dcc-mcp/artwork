// C++17. Rigid orthographic STL rasterizer. Flat geometry, interpolated shading only.
#include <cmath>
#include <algorithm>
#include <vector>
#include <cstdint>
using namespace std;
#ifdef _WIN32
#define API __declspec(dllexport)
#else
#define API
#endif
struct V {
    float x,y,z;
    V operator+(const V& b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator*(float t)const{return {x*t,y*t,z*t};}
    V unit()const{return *this*(1.f/sqrtf(max(1e-9f,x*x+y*y+z*z)));}
};
static uint8_t channel(float a){return uint8_t(clamp(a+.5f,0.f,255.f));}
extern "C" API void draw(int nv,int nf,const V* xyz,const int* tris,const V* normals,
    const V* rgb,const int* labels,int side,float deg,float scale,float pivot,
    uint8_t* pixels,int* mask,int panels,int skin) {
    const float a=deg*float(M_PI/180.),s=sinf(a),c=cosf(a),ct=.9945218954f,st=.1045284633f;
    auto turn=[&](V q){float v=s*q.x+c*q.y;return V{c*q.x-s*q.y,ct*q.z+st*v,st*q.z-ct*v};};
    int N=side*side;
    vector<V> points(nv),normal(N),color(N);
    vector<float> depth(N,-1e5f);
    for(int k=0;k<nv;k++){
        V p=turn(xyz[k]+V{0,0,-pivot});
        points[k]={side*.5f+scale*p.x,side*.5f-scale*p.y,scale*p.z};
    }
    for(int k=0;k<nf;k++){
        auto f=tris+3*k;
        V p=points[f[0]],q=points[f[1]],r=points[f[2]];
        float bx=q.x-p.x,by=q.y-p.y,dx=r.x-p.x,dy=r.y-p.y;
        float area=bx*dy-by*dx;
        if(area>=-1e-9f)continue;
        int xmin=max(0,int(ceilf(min({p.x,q.x,r.x})))),xmax=min(side-1,int(max({p.x,q.x,r.x})));
        int ymin=max(0,int(ceilf(min({p.y,q.y,r.y})))),ymax=min(side-1,int(max({p.y,q.y,r.y})));
        for(int y=ymin;y<=ymax;y++)for(int x=xmin;x<=xmax;x++){
            float u=((x-p.x)*dy-(y-p.y)*dx)/area,v=((y-p.y)*bx-(x-p.x)*by)/area,w=1-u-v;
            if(u<-.00001f||v<-.00001f||w<-.00001f)continue;
            int i=y*side+x;
            float d=w*p.z+u*q.z+v*r.z;
            if(d<=depth[i])continue;
            depth[i]=d; mask[i]=labels[k];
            auto t=normals+k*3;
            normal[i]=turn(t[0]*w+t[1]*u+t[2]*v).unit();
            color[i]=rgb[k];
        }
    }
    const float light[3]={-.53f,.68f,.505f};
    int offsets[24],ox[24],oy[24];
    for(int k=0;k<24;k++){
        float b=k*2.39996323f,h=scale*(.25f+.11f*k);
        ox[k]=int(roundf(cosf(b)*h));oy[k]=int(roundf(sinf(b)*h));
        offsets[k]=oy[k]*side+ox[k];
    }
    for(int y=0;y<side;y++)for(int x=0;x<side;x++){
        int i=side*y+x;
        auto paint=[&](int j,V col){
            auto ptr=pixels+3*(y*side*panels+j*side+x);
            ptr[0]=channel(col.x);ptr[1]=channel(col.y);ptr[2]=channel(col.z);
        };
        if(depth[i]<-9999){
            float t=float(y)/side;
            V bg=V{29,46,65}+V{27,28,27}*t;
            for(int j=0;j<panels;j++)paint(j,bg);
            continue;
        }
        V n=normal[i];float ao=0;
        for(int k=0;k<24;k++){
            if(unsigned(y+oy[k])>=unsigned(side)||unsigned(x+ox[k])>=unsigned(side))continue;
            float h=depth[i+offsets[k]]-depth[i];
            float d=(h*n.z+ox[k]*n.x-oy[k]*n.y)/scale;
            ao+=clamp((d-.045f)/(.32f+.041f*k),0.f,1.f);
        }
        float key=n.x*light[0]+n.y*light[1]+n.z*light[2];
        float rim=max(0.f,.82f*n.x+.45f*n.y-.32f*n.z);
        float diffuse=.56f+.105f*n.y+.14f*n.z+.36f*max(0.f,key)+.45f*rim*rim;
        float occ=max(.47f,1-.0245f*ao);
        float glint=powf(max(0.f,-.305f*n.x+.392f*n.y+.867f*n.z),26);
        float fres=powf(1-max(0.f,n.z),3);
        auto lit=[&](V col,float spec){
            return (col*diffuse+V{11,22,35}*(fres+.35f)+V{1,1,1}*(glint*spec))*occ;
        };
        paint(0,lit({230,209,178},17));
        if(panels>1){
            V pigment=color[i];
            if(skin){
                float u=(x-side*.5f)/scale,h=(side*.5f-y)/scale,d=depth[i]/scale;
                float v=h*st-d*ct,X=fabsf(c*u+s*v),Y=-s*u+c*v,Z=pivot+h*ct+d*st;
                auto sq=[](float x){return x*x;};
                if(mask[i]==1 && Y<0){
                    float b=1-sq(X/(skin==2?12.45f:14.65f))-sq((Z-16.25f)/12.42f);
                    float cheek=1-sq((X-8.35f)/1.90f)-sq((Z-34.55f)/1.26f);
                    float t=clamp(12*b+.5f,0.f,1.f), q=clamp(3*cheek+.22f,0.f,1.f);
                    pigment=(pigment*(1-t)+V{255,234,183}*t)*(1-q)+V{251,159,109}*q;
                }
                if(pigment.x==119 && pigment.y==66){
                    float v0=clamp((Z-36.1f)/4.9f,0.f,1.f);
                    pigment=V{137,76,37}*(1-v0)+V{65,34,28}*v0;
                }
            }
            paint(1,lit(pigment,pigment.x<110?28:12));
        }
    }
}
