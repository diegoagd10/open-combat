import bpy,sys
quien,fuente=sys.argv[sys.argv.index('--')+1:][:2]; D='/home/dagd/projects/open-combat-3d/personajes/'
bpy.ops.wm.open_mainfile(filepath=D+f'salida/{quien}-{fuente}.blend')
rig=bpy.data.objects['ElPatron']; cuerpo=bpy.data.objects[quien.capitalize()+'Cuerpo']
bpy.ops.object.select_all(action='DESELECT')
for o in (rig,cuerpo): o.hide_set(False); o.hide_viewport=False; o.select_set(True)
if rig.animation_data: rig.animation_data_clear()
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=D+f'glb/{quien}-{fuente}.glb',use_selection=True,export_animations=False,export_image_format='WEBP',export_image_quality=88,export_yup=True)
