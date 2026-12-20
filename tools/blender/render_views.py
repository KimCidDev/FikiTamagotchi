# Renderiza vistas de conferência. Uso: exec com VIEWS e PREFIX definidos.
import os, bpy
def render_views(g, views, prefix, res=(520, 460), dist=3.0, height=1.35, target_z=1.22):
    root = os.path.join(os.path.expanduser("~"), "Documents", "Fiki3D")
    cam = g["studio"]()
    scn = bpy.context.scene
    scn.view_settings.view_transform = 'Standard'
    scn.view_settings.exposure = -0.55   # sem estourar: dá para julgar a cor do moletom
    for ln, e in (("key", 300), ("rim", 200), ("fill", 90)):
        if ln in bpy.data.objects: bpy.data.objects[ln].data.energy = e
    scn.world.node_tree.nodes["Background"].inputs["Color"].default_value = g["hexrgb"]("#c9cdd6")
    scn.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.7
    scn.render.resolution_x, scn.render.resolution_y = res
    outs = []
    for name, yaw in views:
        g["aim_camera"](cam, yaw, dist=dist, height=height, target_z=target_z)
        out = os.path.join(root, "renders", f"{prefix}{name}.png")
        scn.render.filepath = out
        bpy.ops.render.render(write_still=True)
        outs.append(out)
    return outs
