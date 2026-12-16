import os, uuid
from backend.config import settings

def save_upload(data: bytes, filename: str, subdir: str) -> tuple[str,str]:
    ext=os.path.splitext(filename or '')[1].lower()
    if ext not in {'.ogg','.wav','.mp3','.webm','.jpg','.jpeg','.png','.webp','.m4a'}: ext='.bin'
    root=os.path.join(settings.UPLOAD_DIR,subdir);os.makedirs(root,exist_ok=True)
    name=uuid.uuid4().hex+ext; path=os.path.join(root,name)
    with open(path,'wb') as f:f.write(data)
    url=f"{settings.public_base_url}/uploads/{subdir}/{name}"
    return path,url

def url_to_path(url: str) -> str:
    marker='/uploads/'
    if marker not in url: raise ValueError('URL is not an uploaded local asset')
    return os.path.join(settings.UPLOAD_DIR,url.split(marker,1)[1].replace('/',os.sep))
