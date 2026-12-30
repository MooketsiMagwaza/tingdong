"""Draws the mark: an ear with a tick in it, which is also the sign of the third tone. Lines swell like a brush's."""
import math
def bez(p,n=40):
    a,b,c,d=p; o=[]
    for i in range(n+1):
        t=i/n; u=1-t; o.append(tuple(u**3*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k] for k in(0,1)))
    return o
def spline(pts,n=16): # Catmull-Rom through points
    P=[pts[0]]+pts+[pts[-1]]; o=[]
    for i in range(1,len(P)-2):
        p0,p1,p2,p3=P[i-1:i+3]
        o+=bez((p1,(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6),(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6),p2),n)[(1 if o else 0):]
    return o
def stroke(line,widths,round_end=True):
    n=len(line)-1; L=[];R=[]
    def w(t):
        x=t*(len(widths)-1); i=min(int(x),len(widths)-2); f=x-i; f=f*f*(3-2*f); return widths[i]*(1-f)+widths[i+1]*f
    for i,(x,y) in enumerate(line):
        a=line[max(0,i-1)];b=line[min(n,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; m=math.hypot(dx,dy) or 1; h=w(i/n)/2
        L.append((x-dy/m*h,y+dx/m*h)); R.append((x+dy/m*h,y-dx/m*h))
    def cap(c,frm,): # half circle round c starting at frm, clockwise by angle
        r=math.hypot(frm[0]-c[0],frm[1]-c[1]); a=math.atan2(frm[1]-c[1],frm[0]-c[0]); return [(c[0]+r*math.cos(a-math.pi*k/10),c[1]+r*math.sin(a-math.pi*k/10)) for k in range(1,10)]
    return L+cap(line[-1],L[-1])+R[::-1]+cap(line[0],R[0])
def path(p,k=1,dx=0,dy=0,skip=2):
    q=p[::skip]; g=lambda c:f'{round(c[0]*k+dx,1):g} {round(c[1]*k+dy,1):g}'
    # smooth closed path: quadratic through midpoints
    mid=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2)
    s='M'+g(mid(q[-1],q[0]))
    for i,a in enumerate(q): s+='Q'+g(a)+' '+g(mid(a,q[(i+1)%len(q)]))
    return s+'Z'
def even(p,n=90):  # points at equal distances, so that the width changes evenly
    d=[0]
    for a,b in zip(p,p[1:]): d.append(d[-1]+math.dist(a,b))
    o=[];j=0
    for i in range(n+1):
        t=d[-1]*i/n
        while j<len(p)-2 and d[j+1]<t: j+=1
        f=(t-d[j])/((d[j+1]-d[j]) or 1); o.append((p[j][0]+(p[j+1][0]-p[j][0])*f,p[j][1]+(p[j+1][1]-p[j][1])*f))
    return o
ear=even(bez(((128,262),(92,150),(158,78),(256,78)))+bez(((256,78),(352,78),(408,146),(392,232)))[1:]+bez(((392,232),(380,302),(330,316),(306,364)))[1:]+bez(((306,364),(286,404),(272,436),(228,434)))[1:]+bez(((228,434),(186,432),(166,402),(172,352)))[1:])
EAR=stroke(ear,[36,48,58,58,54,50,54,54,40])
T1=stroke(even(bez(((196,206),(214,222),(232,248),(248,274))),24),[40,48,48]); T2=stroke(even(bez(((248,274),(266,238),(288,202),(316,172))),24),[48,42,30])


def main():
    """Writes every size and shape of the mark that the website, the course and the app use."""
    import pathlib, subprocess
    root = pathlib.Path(__file__).resolve().parent.parent
    def body(k=1, dx=0, dy=0, ear='#1b1918', tick='#f5eee2'):
        return f'<path fill="{ear}" d="{path(EAR, k, dx, dy)}"/><path fill="{tick}" d="{path(T1, k, dx, dy)}{path(T2, k, dx, dy)}"/>'
    (root / 'docs/images/mark.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 512 512"><rect width="512" height="512" rx="118" fill="#f05a1a"/>{body()}</svg>\n')
    # Android and home screens cut the edges off, so there the mark is smaller.
    flat = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#f05a1a"/>{body(.8, 51, 51)}</svg>\n'
    icon = root / 'course/public/icon.svg'
    icon.write_text(flat)
    for size in (192, 512):
        subprocess.run(['magick', '-background', 'none', '-density', '288', str(icon), '-resize', f'{size}x{size}', '-strip', '-define', 'png:exclude-chunks=date,time', str(root / f'course/public/icon-{size}.png')], check=True)
    draw = root / 'android/app/src/main/res/drawable'
    vector = lambda size, parts: f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{size}" android:viewportHeight="{size}">\n' + ''.join(f'    <path android:fillColor="{c}" android:pathData="{d}" />\n' for c, d in parts) + '</vector>\n'
    k = 66 / 512
    parts = lambda k, o, ear, tick: [(ear, path(EAR, k, o, o)), (tick, path(T1, k, o, o) + path(T2, k, o, o))]
    (draw / 'icon_front.xml').write_text(vector(108, parts(k, 21, '#1B1918', '#F5EEE2')))
    (draw / 'note.xml').write_text(vector(24, parts(24 / 440, -2, '#FFFFFF', '#FFFFFF')))
    (draw / 'icon.xml').write_text('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/mark" />\n    <foreground android:drawable="@drawable/icon_front" />\n    <monochrome android:drawable="@drawable/icon_front" />\n</adaptive-icon>\n')


if __name__ == '__main__':
    main()
