import io, os, uuid
import numpy as np
from PIL import Image, ImageOps, ImageDraw
import cv2
from backend.config import settings

def _url(path: str) -> str:
    path=path.replace('\\','/')
    upload=settings.UPLOAD_DIR.replace('\\','/').rstrip('/')+'/'
    if path.startswith(upload): path=path[len(upload):]
    return f"{settings.public_base_url}/uploads/{path.lstrip('/')}"
def _save(img: Image.Image, subdir: str, name: str) -> str:
    root=os.path.join(settings.UPLOAD_DIR,subdir); os.makedirs(root,exist_ok=True)
    path=os.path.join(root,name); img.save(path,format='PNG'); return _url(path)
def _read(image_bytes: bytes) -> np.ndarray:
    pil=ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert('RGB')
    return cv2.cvtColor(np.asarray(pil),cv2.COLOR_RGB2BGR)
def normalize_product_photo(image_bytes: bytes) -> dict:
    bgr=_read(image_bytes); lab=cv2.cvtColor(bgr,cv2.COLOR_BGR2LAB).astype(np.float32)
    for channel in (1,2): lab[:,:,channel]=np.clip(lab[:,:,channel]-(lab[:,:,channel].mean()-128),0,255)
    lab[:,:,0]=cv2.createCLAHE(clipLimit=2.0,tileGridSize=(8,8)).apply(lab[:,:,0].astype(np.uint8))
    bgr=cv2.cvtColor(lab.astype(np.uint8),cv2.COLOR_LAB2BGR)
    gray=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY); edges=cv2.Canny(gray,50,150)
    contours,_=cv2.findContours(edges,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    warped=False
    for c in sorted(contours,key=cv2.contourArea,reverse=True)[:8]:
        p=cv2.approxPolyDP(c,.02*cv2.arcLength(c,True),True)
        if len(p)==4 and cv2.contourArea(c)>.35*bgr.shape[0]*bgr.shape[1]:
            pts=p.reshape(4,2).astype('float32'); sums=pts.sum(axis=1); dif=np.diff(pts,axis=1).ravel()
            src=np.array([pts[np.argmin(sums)],pts[np.argmin(dif)],pts[np.argmax(sums)],pts[np.argmax(dif)]],dtype='float32')
            bgr=cv2.warpPerspective(bgr,cv2.getPerspectiveTransform(src,np.array([[0,0],[517,0],[517,517],[0,517]],dtype='float32')),(518,518));warped=True;break
    if not warped:
        mask=cv2.threshold(gray,0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU)[1]
        ys,xs=np.where(mask>0)
        if len(xs):
            pad=int(max(xs.max()-xs.min(),ys.max()-ys.min())*.1); x0=max(0,xs.min()-pad);x1=min(bgr.shape[1],xs.max()+pad+1);y0=max(0,ys.min()-pad);y1=min(bgr.shape[0],ys.max()+pad+1);bgr=bgr[y0:y1,x0:x1]
        rgb=cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB); im=Image.fromarray(rgb);im.thumbnail((518,518))
        canvas=Image.new('RGB',(518,518),(128,128,128));canvas.paste(im,((518-im.width)//2,(518-im.height)//2))
        bgr=cv2.cvtColor(np.asarray(canvas),cv2.COLOR_RGB2BGR)
    norm=Image.fromarray(cv2.cvtColor(cv2.resize(bgr,(518,518)),cv2.COLOR_BGR2RGB)); raw=Image.fromarray(cv2.cvtColor(_read(image_bytes),cv2.COLOR_BGR2RGB)); name=uuid.uuid4().hex+'.png'
    return {'raw_url':_save(raw,'qa','raw_'+name),'normalized_url':_save(norm,'qa',name),'image':norm,'white_balance_applied':True,'clahe_applied':True,'perspective_warped':warped}
def render_qa_comparison_image(golden: Image.Image, sample: Image.Image, similarity: float) -> str:
    status='PASS' if similarity>=.90 else ('REWORK_RECOMMENDED' if similarity>=.78 else 'FAIL_REWORK')
    canvas=Image.new('RGB',(1056,570),'white'); d=ImageDraw.Draw(canvas); d.rectangle((0,0,1056,34),fill=(35,70,60));d.text((12,10),f'Similarity {similarity:.2f} | {status}',fill='white')
    for x,im,label in [(0,golden,'Golden Sample [Normalized]'),(538,sample,'Member Day-2 Sample [Normalized]')]:
        canvas.paste(im.convert('RGB').resize((518,518)),(x+10,42));d.text((x+10,548),label,fill='black')
        for gx in range(x+10,x+529,74): d.line((gx,42,gx,560),fill=(190,190,190),width=1)
    filename=uuid.uuid4().hex+'.png';return _save(canvas,'qa',filename)
def normalize_receipt_photo(image_bytes: bytes) -> dict:
    bgr=_read(image_bytes); gray=cv2.cvtColor(bgr,cv2.COLOR_BGR2GRAY); coords=np.column_stack(np.where(gray<245))
    angle=0.0
    if len(coords)>10:
        angle=cv2.minAreaRect(coords.astype(np.float32))[-1]
        if angle < -45: angle=-(90+angle)
        else: angle=-angle
        h,w=bgr.shape[:2];M=cv2.getRotationMatrix2D((w//2,h//2),angle,1);bgr=cv2.warpAffine(bgr,M,(w,h),borderMode=cv2.BORDER_REPLICATE)
    den=cv2.bilateralFilter(bgr,9,75,75); scan=cv2.adaptiveThreshold(cv2.cvtColor(den,cv2.COLOR_BGR2GRAY),255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY,31,11)
    stem=uuid.uuid4().hex
    return {'raw_url':_save(Image.fromarray(cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB)),'receipts',stem+'_leveled.png'),'normalized_url':_save(Image.fromarray(scan),'receipts',stem+'_scan.png'),'deskew_angle':angle}
