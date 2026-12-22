import numpy as np, json
from PIL import Image
from scipy import ndimage as ndi
im = np.asarray(Image.open('source/photo-full.jpg').convert('RGB')).astype(np.float32) / 255
L = im @ np.array([.299, .587, .114], np.float32)
out = None
for sg in (2.0, 3.5):
    xx = ndi.gaussian_filter(L, sg, order=(0, 2)) * sg * sg
    yy = ndi.gaussian_filter(L, sg, order=(2, 0)) * sg * sg
    xy = ndi.gaussian_filter(L, sg, order=(1, 1)) * sg * sg
    tr = xx + yy; det = np.sqrt(((xx - yy) / 2) ** 2 + xy ** 2)
    l1 = tr / 2 + det; l2 = tr / 2 - det   # l1 >= l2
    v = np.clip(l1 - np.abs(l2) * 1.5, 0, None)   # dark thin line: l1 >> 0, l2 ~ 0
    out = v if out is None else np.maximum(out, v)
np.save('work/valley.npy', out.astype(np.float32))
p = np.percentile(out[out > 0], 99.5)
Image.fromarray(np.clip(out / p * 255, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save('work/valley-1024.png')
print('done', p)
