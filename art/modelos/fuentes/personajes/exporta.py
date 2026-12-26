import bpy,sys,os
q,trabajo=sys.argv[sys.argv.index('--')+1:][:2]; D=os.path.abspath(trabajo)+'/'; os.makedirs(D+'juego',exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=D+f'salida/{q}-tripo.blend')
print('OBJ',[(o.name,o.type,o.hide_get(),o.hide_viewport) for o in bpy.data.objects])
for m in bpy.data.materials:
    if not m.node_tree: continue
    for b in [n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED']:
        l=b.inputs['Base Color'].links
        if l and l[0].from_node.type=='MIX' and l[0].from_node.inputs[6].links: m.node_tree.links.new(l[0].from_node.inputs[6].links[0].from_socket,b.inputs['Base Color'])
for o in bpy.data.objects:
    if o.animation_data:
        for t in o.animation_data.nla_tracks: t.mute=False
bpy.context.scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=D+f'juego/{q}.glb',export_format='GLB',export_extras=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=88,export_optimize_animation_size=False,export_optimize_animation_keep_anim_object=True,export_force_sampling=True,export_copyright='open-combat, todos los derechos reservados. Generado con IA (Tripo) y editado en Blender.')
