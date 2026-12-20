import cv2, numpy as np
I8 = cv2.imread('/mnt/user-data/uploads/af2688a9-image.jpg')            # BGR
H, W = I8.shape[:2]
mask = np.zeros((H, W), np.uint8)
rect = (175, 35, 600, 790)   # x, y, w, h — Fiki inteiro com folga
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(I8, mask, rect, bgd, fgd, 10, cv2.GC_INIT_WITH_RECT)
m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
cv2.imwrite('m0.png', m)
vis = I8.copy(); vis[m == 0] = (vis[m == 0] * 0.25).astype(np.uint8)
cv2.imwrite('m0_vis.jpg', vis)
print(m.mean() / 255)
