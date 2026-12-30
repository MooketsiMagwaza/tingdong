"""Draws the mark: a cat that listens with its eyes closed. Its smile is the dip of the third tone."""
import math, re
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
HEAD='M256 164C282 164 304 167 324 173C340 150 362 132 382 130C404 128 414 148 414 178C414 204 410 226 404 244C414 260 418 278 418 298C418 376 348 422 256 422C164 422 94 376 94 298C94 278 98 260 108 244C102 226 98 204 98 178C98 148 108 128 130 130C150 132 172 150 188 173C208 167 230 164 256 164Z'
EARS='M134 166C146 168 158 180 166 192C152 200 140 210 132 222C126 204 124 182 126 172C127 167 130 165 134 166ZM378 166C366 168 354 180 346 192C360 200 372 210 380 222C386 204 388 182 386 172C385 167 382 165 378 166Z'
line=lambda x0,x1,y,deep,w:stroke(even(bez(((x0,y),(x0+(x1-x0)*.19,y+deep),(x1-(x1-x0)*.19,y+deep),(x1,y))),40),[w,w])
EYES=[line(158,210,288,26,17),line(302,354,288,26,17)]; SMILE=line(212,300,334,45,21)
def move(d,k,o):  # the same path, smaller and further in
    out=[]
    for part in re.findall(r'[A-Z]|-?[\d.]+',d): out.append(part if part.isalpha() else f'{round(float(part)*k+o,2):g}')
    return re.sub(r' ?([A-Z]) ?',r'\1',' '.join(out))


def main():
    """Writes every size and shape of the mark that the website, the course and the app use."""
    import pathlib, subprocess
    root = pathlib.Path(__file__).resolve().parent.parent
    ink, pink, cream, orange, amber = '#3a2b27', '#f2a9bc', '#fff6ea', '#f58a52', '#fbcf86'
    def parts(k=1, o=0):
        return [(ink, move(HEAD, k, o)), (pink, move(EARS, k, o)), (cream, ''.join(path(e, k, o, o) for e in EYES)), (orange, path(SMILE, k, o, o))]
    body = lambda k=1, o=0: ''.join(f'<path fill="{c}" d="{d}"/>' for c, d in parts(k, o))
    (root / 'docs/images/mark.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="{amber}"/>{body(1.14, -38)}</svg>\n')
    # Android and home screens cut the edges off, so there the mark is smaller.
    icon = root / 'course/public/icon.svg'
    icon.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="{amber}"/>{body(.84, 41)}</svg>\n')
    for size in (192, 512):
        subprocess.run(['magick', '-background', 'none', '-density', '288', str(icon), '-resize', f'{size}x{size}', '-strip', '-define', 'png:exclude-chunks=date,time', str(root / f'course/public/icon-{size}.png')], check=True)
    draw = root / 'android/app/src/main/res/drawable'
    vector = lambda size, shapes: f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" android:height="{size}dp" android:viewportWidth="{size}" android:viewportHeight="{size}">\n' + ''.join(f'    <path android:fillColor="{c.upper()}" android:pathData="{d}"{more} />\n' for c, d, more in shapes) + '</vector>\n'
    # In one colour the face is cut out of the head.
    cut = lambda k, o: [('#ffffff', move(HEAD, k, o) + ''.join(path(e, k, o, o) for e in EYES) + path(SMILE, k, o, o), ' android:fillType="evenOdd"')]
    (draw / 'icon_front.xml').write_text(vector(108, [(c, d, '') for c, d in parts(74 / 512, 17)]))
    (draw / 'icon_one.xml').write_text(vector(108, cut(74 / 512, 17)))
    (draw / 'note.xml').write_text(vector(24, cut(24 / 344, -5.9)))
    (draw / 'icon.xml').write_text('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/mark" />\n    <foreground android:drawable="@drawable/icon_front" />\n    <monochrome android:drawable="@drawable/icon_one" />\n</adaptive-icon>\n')


if __name__ == '__main__':
    main()
