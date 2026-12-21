#!/usr/bin/env python3
"""
Rig Rocky: the source model is a single unrigged mesh (1 node, 0 skins).
This segments vertices into body + 5 radial limbs by spatial clustering
(angle around the vertical axis, radial distance, height), builds smooth
skin weights (diffused over mesh edges so joints don't tear), and exports
a rigged GLB with a bone hierarchy + baked gait/wave animations.

Input : frontend/public/models/rocky-scroll.glb  (untouched)
Output: frontend/public/models/rocky-rigged.glb
"""
import struct, json, math
import numpy as np

SRC = 'frontend/public/models/rocky-scroll.glb'
DST = 'frontend/public/models/rocky-rigged.glb'

# ── parse GLB ────────────────────────────────────────────────────────────────
data = open(SRC, 'rb').read()
ln = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20+ln])
off = 20 + ln
bln = struct.unpack('<I', data[off:off+4])[0]
binbuf = data[off+8:off+8+bln]

prim = gltf['meshes'][0]['primitives'][0]
bv = gltf['bufferViews'][prim['attributes']['POSITION'] and 2]
raw = np.frombuffer(binbuf, dtype=np.float32, count=39710*8,
                    offset=bv.get('byteOffset', 0)).reshape(-1, 8)
pos, uv, nrm = raw[:, :3].copy(), raw[:, 3:5].copy(), raw[:, 5:8].copy()
N = len(pos)
idx_bv = gltf['bufferViews'][gltf['accessors'][prim['indices']]['bufferView']]
idx = np.frombuffer(binbuf, dtype=np.uint16,
                    count=gltf['accessors'][prim['indices']]['count'],
                    offset=idx_bv.get('byteOffset', 0)).astype(np.int64)
faces = idx.reshape(-1, 3)
img_bv = gltf['bufferViews'][gltf['images'][0]['bufferView']]
img = binbuf[img_bv.get('byteOffset', 0): img_bv.get('byteOffset', 0) + img_bv['byteLength']]
print(f'verts={N} faces={len(faces)} texture={len(img)//1024}KB')

# ── find 5 limb centres: angle histogram of low, far vertices ───────────────
x, y, z = pos[:, 0], pos[:, 1], pos[:, 2]
r = np.hypot(x, z)
ang = np.mod(np.arctan2(z, x), 2 * math.pi)
sel = (r > 0.55) & (y < -0.15)
hist, _ = np.histogram(ang[sel], bins=72, range=(0, 2 * math.pi))
peaks = []
for i in np.argsort(-hist):
    if len(peaks) >= 5:
        break
    if all(min(abs(int(i)-p), 72-abs(int(i)-p)) >= 8 for p in peaks):
        peaks.append(int(i))
limb_angles = sorted((p + 0.5) / 72 * 2 * math.pi for p in peaks)
print('limb angles deg:', [round(math.degrees(a), 1) for a in limb_angles])

# ── initial weights: 6 bones (0=body, 1..5=limbs) ──────────────────────────
def smoothstep(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

W = np.zeros((N, 6), dtype=np.float64)
for li, la in enumerate(limb_angles):
    d = np.abs(ang - la)
    d = np.minimum(d, 2 * math.pi - d)
    ang_w = 1 - smoothstep(0.38, 0.66, d)
    W[:, li+1] = smoothstep(0.30, 0.60, r) * (1 - smoothstep(0.10, 0.40, y)) * ang_w
W[:, 0] = np.clip(1 - W[:, 1:].sum(1), 0.02, 1)
W /= W.sum(1, keepdims=True)

# ── diffuse weights over mesh edges (kills sector-seam tearing) ─────────────
edges = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
edges = np.unique(np.sort(edges, axis=1), axis=0)
src_e, dst_e = edges[:, 0], edges[:, 1]
deg = np.bincount(np.concatenate([src_e, dst_e]), minlength=N).astype(np.float64)
for it in range(60):
    agg = np.zeros_like(W)
    np.add.at(agg, src_e, W[dst_e])
    np.add.at(agg, dst_e, W[src_e])
    W = 0.55 * W + 0.45 * (agg / np.maximum(deg, 1)[:, None])
    W /= W.sum(1, keepdims=True)
print('weight diffusion done; max limb weight', W[:, 1:].max().round(3),
      'verts >50% limb:', int((W[:, 1:].max(1) > 0.5).sum()))

# top-4 influences
order = np.argsort(-W, axis=1)[:, :4]
joints = order.astype(np.uint8)
weights = np.take_along_axis(W, order, axis=1).astype(np.float32)
weights /= weights.sum(1, keepdims=True)

# ── bone hierarchy ───────────────────────────────────────────────────────────
# root(body) at (0,0.08,0); limb bones at radial pivots, local X = tangent
# (swing axis), so gait = rotation about local X.
def quat_from_mat(m):
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t + 1) * 2
        return np.array([(m[2,1]-m[1,2])/s, (m[0,2]-m[2,0])/s, (m[1,0]-m[0,1])/s, 0.25*s])
    i = int(np.argmax(np.diag(m)))
    if i == 0:
        s = math.sqrt(1 + m[0,0]-m[1,1]-m[2,2]) * 2
        return np.array([0.25*s, (m[0,1]+m[1,0])/s, (m[0,2]+m[2,0])/s, (m[2,1]-m[1,2])/s])
    if i == 1:
        s = math.sqrt(1 + m[1,1]-m[0,0]-m[2,2]) * 2
        return np.array([(m[0,1]+m[1,0])/s, 0.25*s, (m[1,2]+m[2,1])/s, (m[0,2]-m[2,0])/s])
    s = math.sqrt(1 + m[2,2]-m[0,0]-m[1,1]) * 2
    return np.array([(m[0,2]+m[2,0])/s, (m[1,2]+m[2,1])/s, 0.25*s, (m[1,0]-m[0,1])/s])

root_pos = np.array([0.0, 0.08, 0.0])
bones = []  # (name, global_pos, global_rot_mat)
bones.append(('body', root_pos, np.eye(3)))
for li, a in enumerate(limb_angles):
    tangent = np.array([-math.sin(a), 0, math.cos(a)])
    radial = np.array([math.cos(a), 0, math.sin(a)])
    up = np.cross(radial, tangent)  # ~ -Y or +Y depending; normalise sign
    if up[1] < 0:
        up = -up
        tangent = np.cross(up, radial)
    # columns: X=tangent(swing), Y=up, Z=radial-ish
    zaxis = np.cross(tangent, up)
    m = np.column_stack([tangent, up, zaxis])
    # orthonormalise
    u_, _, vt = np.linalg.svd(m)
    m = u_ @ vt
    if np.linalg.det(m) < 0:
        m[:, 2] *= -1
    pivot = np.array([math.cos(a) * 0.34, 0.08, math.sin(a) * 0.34])
    bones.append((f'limb{li}', pivot, m))

nodes = [{'name': 'rocky', 'mesh': 0, 'skin': 0}]
# joint nodes start at index 1; body joint is root of skeleton
joint_node_ids = []
for bi, (name, gp, gm) in enumerate(bones):
    node = {'name': name}
    if bi == 0:
        node['translation'] = gp.tolist()
        node['children'] = list(range(2, 7))
    else:
        # local transform relative to body bone (identity rotation)
        node['translation'] = (gp - root_pos).tolist()
        node['rotation'] = quat_from_mat(gm).tolist()
    joint_node_ids.append(len(nodes))
    nodes.append(node)

# inverse bind matrices (column-major)
ibm = []
for name, gp, gm in bones:
    inv = np.eye(4)
    inv[:3, :3] = gm.T
    inv[:3, 3] = -gm.T @ gp
    ibm.append(inv.T.flatten())  # column-major for glTF
ibm = np.array(ibm, dtype=np.float32)

# ── animations: gait (2s loop) + wave (1.6s) ────────────────────────────────
def quat_axis_angle(axis, angle):
    s = math.sin(angle / 2)
    return [axis[0]*s, axis[1]*s, axis[2]*s, math.cos(angle / 2)]

def build_anim(name, duration, keys, fn):
    """fn(t01) -> {bone_index: (translation_offset, quat)}"""
    times = np.linspace(0, duration, keys, dtype=np.float32)
    samplers, channels, blobs = [], [], []
    for bi in range(6):
        rots, trans = [], []
        base_t = nodes[joint_node_ids[bi]]['translation']
        base_q = nodes[joint_node_ids[bi]].get('rotation', [0, 0, 0, 1])
        for k in range(keys):
            off_t, dq = fn(k / (keys - 1), bi)
            # compose dq * base_q
            x1, y1, z1, w1 = dq; x2, y2, z2, w2 = base_q
            q = [w1*x2 + x1*w2 + y1*z2 - z1*y2,
                 w1*y2 - x1*z2 + y1*w2 + z1*x2,
                 w1*z2 + x1*y2 - y1*x2 + z1*w2,
                 w1*w2 - x1*x2 - y1*y2 - z1*z2]
            rots.append(q)
            trans.append([base_t[i] + off_t[i] for i in range(3)])
        blobs.append((f'{name}_t', times, 'SCALAR'))
        blobs.append((f'{name}_r{bi}', np.array(rots, dtype=np.float32), 'VEC4'))
        blobs.append((f'{name}_p{bi}', np.array(trans, dtype=np.float32), 'VEC3'))
    return times, blobs

def gait_fn(t, bi):
    if bi == 0:
        bob = abs(math.sin(t * 2 * math.pi)) * 0.035
        rock = math.sin(t * 2 * math.pi) * 0.05
        return [0, bob, 0], quat_axis_angle([0, 0, 1], rock)
    ph = (t + (bi - 1) / 5) * 2 * math.pi
    swing = math.sin(ph) * 0.48 + max(0.0, math.cos(ph)) * 0.16
    return [0, 0, 0], quat_axis_angle([1, 0, 0], swing)

def wave_fn(t, bi):
    # raise limb nearest camera-right (max x pivot) and oscillate
    wave_bone = 1 + int(np.argmax([math.cos(a) for a in limb_angles]))
    if bi == wave_bone:
        raise_a = 0.95 * math.sin(min(t * 1.4, 1) * math.pi / 2) * (1 if t < 0.8 else (1 - t) / 0.2)
        wiggle = math.sin(t * 2 * math.pi * 3) * 0.22 * math.sin(t * math.pi)
        return [0, 0, 0], quat_axis_angle([1, 0, 0], raise_a + wiggle)
    if bi == 0:
        return [0, math.sin(t * math.pi) * 0.02, 0], quat_axis_angle([0, 0, 1], math.sin(t * 2 * math.pi) * 0.03)
    return [0, 0, 0], [0, 0, 0, 1]

# ── assemble GLB ─────────────────────────────────────────────────────────────
buffers, views, accessors = [], [], []
def add_blob(arr, comp, typ, target=None):
    b = arr.tobytes()
    pad = (4 - len(b) % 4) % 4
    offset = sum(len(x) for x in buffers)
    buffers.append(b + b'\x00' * pad)
    view = {'buffer': 0, 'byteOffset': offset, 'byteLength': len(b)}
    if target:
        view['target'] = target
    views.append(view)
    acc = {'bufferView': len(views) - 1, 'componentType': comp,
           'count': len(arr), 'type': typ}
    if typ in ('VEC3', 'SCALAR'):
        a = np.asarray(arr, dtype=np.float64)
        acc['min'] = a.min(0).tolist() if a.ndim > 1 else [float(a.min())]
        acc['max'] = a.max(0).tolist() if a.ndim > 1 else [float(a.max())]
    accessors.append(acc)
    return len(accessors) - 1

a_pos = add_blob(pos.astype(np.float32), 5126, 'VEC3', 34962)
a_nrm = add_blob(nrm.astype(np.float32), 5126, 'VEC3', 34962)
a_uv = add_blob(uv.astype(np.float32), 5126, 'VEC2', 34962)
a_jnt = add_blob(joints, 5121, 'VEC4', 34962)
a_wgt = add_blob(weights, 5126, 'VEC4', 34962)
a_idx = add_blob(idx.astype(np.uint32), 5125, 'SCALAR', 34963)
a_ibm = add_blob(ibm, 5126, 'MAT4')
# texture image
img_off = sum(len(x) for x in buffers)
buffers.append(img + b'\x00' * ((4 - len(img) % 4) % 4))
views.append({'buffer': 0, 'byteOffset': img_off, 'byteLength': len(img)})
img_view = len(views) - 1

animations = []
for name, dur, keys, fn in [('gait', 2.0, 41, gait_fn), ('wave', 1.6, 33, wave_fn)]:
    times, blobs = build_anim(name, dur, keys, fn)
    acc_ids = {}
    for label, arr, typ in blobs:
        if label not in acc_ids:
            acc_ids[label] = add_blob(arr, 5126, typ)
    samplers, channels = [], []
    for bi in range(6):
        for path, label in [('rotation', f'{name}_r{bi}'), ('translation', f'{name}_p{bi}')]:
            samplers.append({'input': acc_ids[f'{name}_t'], 'output': acc_ids[label],
                             'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1,
                             'target': {'node': joint_node_ids[bi], 'path': path}})
    animations.append({'name': name, 'samplers': samplers, 'channels': channels})

out = {
    'asset': {'version': '2.0', 'generator': 'rig_rocky.py (spatial segmentation + smoothed skin weights)'},
    'scene': 0,
    'scenes': [{'nodes': [0, joint_node_ids[0]]}],
    'nodes': nodes,
    'meshes': [{'name': 'rocky', 'primitives': [{
        'attributes': {'POSITION': a_pos, 'NORMAL': a_nrm, 'TEXCOORD_0': a_uv,
                       'JOINTS_0': a_jnt, 'WEIGHTS_0': a_wgt},
        'indices': a_idx, 'material': 0}]}],
    'skins': [{'name': 'rocky_skin', 'joints': joint_node_ids,
               'skeleton': joint_node_ids[0], 'inverseBindMatrices': a_ibm}],
    'materials': [{'doubleSided': True, 'pbrMetallicRoughness': {
        'roughnessFactor': 0.8, 'metallicFactor': 0,
        # source texture is greyscale; sprites were tan-tinted, bake that in
        'baseColorFactor': [0.62, 0.42, 0.26, 1.0],
        'baseColorTexture': {'index': 0}}}],
    'textures': [{'source': 0, 'sampler': 0}],
    'images': [{'mimeType': 'image/jpeg', 'bufferView': img_view}],
    'samplers': [{'wrapS': 10497, 'wrapT': 10497}],
    'animations': animations,
    'accessors': accessors,
    'bufferViews': views,
    'buffers': [{'byteLength': sum(len(x) for x in buffers)}],
}
js = json.dumps(out).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
bin_all = b''.join(buffers)
total = 12 + 8 + len(js) + 8 + len(bin_all)
with open(DST, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(bin_all), 0x004E4942)); f.write(bin_all)
print(f'wrote {DST}: {total/1024/1024:.2f} MB, bones=6, anims=gait+wave')
