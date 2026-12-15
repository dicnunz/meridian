// A compact first-order directional field for things that have no fixed
// place on the light sheet. The spectral means and luminance-weighted
// incident directions are stored separately for daylight and lamp light.
// We use the charted solution as the boundary radiance of all the walls.
struct Moments {
    V rgb{},gradient{};
    void add(V d,V c) {
        rgb+=c;
        gradient+=d*energy(c);
    }
    void scale(float s){
        rgb=rgb*s;
        gradient=gradient*s;
    }
};
struct Probe {
    Moments sky,lamp;
    float available=0;
};
#ifdef MERIDIAN_SUITE
// Room-centred grid, X across the window, Z into the tower.
constexpr int across=64,along=64,high=36,volume=across*along*high;
V pointAt(int i){
    float h=(i/(across*along))*.19f+.086f;
    return {(i%across-31.5f)*.184f,h,((i/across)%along-63.5f)*.18f};
}
#else
constexpr int across=80,along=136,high=20,volume=across*along*high;
V pointAt(int i){
    float h=(i/(across*along))*.625f+.213f;
    return {(i%across-39.5f)*.72f,h,((i/across)%along-67.5f)*.75f};
}
#endif
void incident(Moments &m,V p,int count,uint32_t seed){
    for(const Emitter &l:lights){
        V diff=l.o-p;
        float axis2=dot(l.axis,l.axis);
        V nearest=diff-l.axis*clamp(dot(diff,l.axis)/max(.000001f,axis2),-1.f,1.f);
        float d2=dot(nearest,nearest);
        if(d2>l.power.x*1366.f)continue;
        const Axis frame=tangentFrame(unit(diff));
        float theta=tau*noise(seed);
        float o=noise(seed+3544);
        seed=scramble(seed+578123);
        int samples=(axis2>.002f?2:1)*(d2<20.f?count:max(1,count/3));
        for(int j=0;j<samples;j++){
            float a=theta+j*2.39996323f;
            float r=l.r*sqrtf((j+.5f)/samples);
            V point=diff+frame.u*(cosf(a)*r)+frame.v*(sinf(a)*r)+l.axis*(2*frac(o+j*.75487766f)-1.f);
            float dist=length(point);
            if(dist<.0005f)continue;
            V ray=point*(1.f/dist);
            float cone=1.f-l.directivity*(1.f-max(0.f,ray.y));
            if(cone<.002f||!visible(p,ray,dist-.0008f))continue;
            float e=cone/(dist*dist+.92f*sq(l.r)+.075f);
            m.add(ray,l.power*(.25f*e/samples));
        }
    }
}
void probeField(const string &dest,const Image& field,int count,int lamps){
    vector<Probe> points(volume);
    vector<V> rays;
    for(int j=0;j<count;j++){
        float y=2*(j+.5f)/count-1;
        float r=sqrtf(1-y*y);
        rays.push_back({r*cosf(j*2.39996323f),y,r*sinf(j*2.39996323f)});
    }
    #pragma omp parallel for schedule(dynamic,12)
    for(int i=0;i<volume;i++){
        V p=pointAt(i);
        auto &point=points[i];
        float a=tau*noise(i+457);
        float c=cosf(a),s=sinf(a);
        for(V v:rays){
            V ray{v.x*c-v.z*s,v.y,v.z*c+v.x*s};
            float u,w,d=456.f;
            int hit=intersect(p,ray,u,w,d);
            point.available+=sat((d-.073f)*2.7f);
            if(hit<0){
                point.sky.add(ray,outside(ray));
                continue;
            }
            const auto &face=polys[hit];
            if(face.w>0&&dot(ray,frames[hit].n)<.151f){
                Pair reflected=sample(face,u,w,field)*face.reflectance;
                point.sky.add(ray,reflected.sky);
                point.lamp.add(ray,reflected.lamp);
            }else if(d>.037f){
                // Uncharted furniture still reflects a little room light.
                point.sky.add(ray,face.reflectance*.117f);
                point.lamp.add(ray,face.reflectance*V{.161f,.084f,.031f});
            }
        }
        point.available/=count;
        point.sky.scale(1.f/count);
        point.lamp.scale(1.f/count);
        incident(point.lamp,p,lamps,scramble(i+3734));
    }
    // Suppress samples trapped inside piers and cabinets. A very short
    // weighted stencil leaves the change from room to arcade intact.
    vector<uint8_t> output(volume*12);
    double skyMean=0,lampMean=0;
    int dark=0;
    for(int i=0;i<volume;i++){
        const auto &p=points[i];
        Moments sky{},lamp{};
        float self=sat((p.available-.094f)*2.118f);
        float weight=.000001f;
        for(int j:{0,-1,1,-across,across,-across*along,across*along}){
            if(i+j<0||i+j>=volume||length(pointAt(i)-pointAt(i+j))>1.f)continue;
            const auto &r=points[i+j];
            float w=j==0?.0001f+12.f*self:powf(sat(r.available*1.41f),2.f);
            sky.rgb+=r.sky.rgb*w;
            sky.gradient+=r.sky.gradient*w;
            lamp.rgb+=r.lamp.rgb*w;
            lamp.gradient+=r.lamp.gradient*w;
            weight+=w;
        }
        sky.scale(1.f/weight);
        lamp.scale(1.f/weight);
        if(self<.07f)dark++;
        skyMean+=energy(sky.rgb);
        lampMean+=energy(lamp.rgb);
        auto encode=[&](int row,V rgb,float factor,bool direction){
            auto fix=[&](float c){
                float v=direction?.5f+.5f*c/factor:sqrtf(max(.0f,c))/factor;
                return uint8_t(255.f*sat(v)+.5f);
            };
            int at=3*(i+row*volume);
            output[at]=fix(rgb.x);output[at+1]=fix(rgb.y);output[at+2]=fix(rgb.z);
        };
        encode(0,sky.rgb,1.169f,false);
        encode(1,lamp.rgb,1.907f,false);
        encode(2,sky.gradient,.012f+energy(sky.rgb),true);
        encode(3,lamp.gradient,.019f+energy(lamp.rgb),true);
    }
    FILE *out=fopen(dest.c_str(),"wb");
    if(!out||fwrite(output.data(),1,output.size(),out)!=output.size())throw runtime_error("Cannot write probe file");
    fclose(out);
    printf("%d probes at %d directions. %d occluded. Mean skylight %.4f practical %.4f\n",volume,count,dark,skyMean/volume,lampMean/volume);
}
Image readSheet(const string &file){
    FILE *data=fopen(file.c_str(),"rb");
    int n=width*height;
    Image values(n);
    vector<uint8_t> raw(6*n);
    if(!data||fread(raw.data(),1,raw.size(),data)!=raw.size())throw runtime_error("Missing input light sheet");
    fclose(data);
    auto restore=[&](int at,float k){
        return V{sq(k*raw[at]),sq(k*raw[at+1]),sq(k*raw[at+2])};
    };
    for(int i=0;i<n;i++)values[i]={restore(i*3,1.35f/255),restore((i+n)*3,2.41f/255)};
    return values;
}
