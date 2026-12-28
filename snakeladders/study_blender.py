import bpy,numpy as np,os
bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ['Hood','Crown']:
    mesh=bpy.data.meshes.new(name)
    points=np.fromfile(name+'.bin',dtype='f4').reshape(-1,3)
    faces=[(j,j+257,j+258,j+1) for j in range(257*256) if j%257<256]
    if name=='Crown':faces=[face[::-1] for face in faces]
    mesh.from_pydata(points.tolist(),[],faces)
    uv=mesh.uv_layers.new()
    for loop in mesh.loops:
        j=loop.vertex_index
        uv.data[loop.index].uv=(j%257/256,j//257/256)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mesh.materials.append(mat)
    tree=mat.node_tree
    for channel,socket,y in [('Color','Base Color',300),('Rough','Roughness',-150)]:
        node=tree.nodes.new('ShaderNodeTexImage')
        node.location=(-600,y)
        node.image=bpy.data.images.load(os.path.abspath(name+channel+'.png'))
        if channel=='Rough':node.image.colorspace_settings.name='Non-Color'
        node.image.pack()
        tree.links.new(node.outputs[0],tree.nodes.get('Principled BSDF').inputs[socket])
bpy.context.scene.render.engine='CYCLES'
bpy.context.scene.cycles.device='CPU'
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('Cobra-12D-Study.blend'),compress=True)
