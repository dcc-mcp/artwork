"""sRGB art direction and dependency-free Maya shader assignment."""

from maya import cmds

PALETTE = {
    "skin": "#FFD6AF",
    "shell": "#FFEDDB",
    "cheek": "#FF9781",
    "rouge": "#E6564D",
    "ear": "#EB976E",
    "outline": "#38182B",
    "white": "#FFF8E9",
    "iris": "#642D35",
    "pupil": "#371829",
    "caramel": "#A95944",
    "lid": "#33172D",
    "glint": "#FFFFFF",
    "mouth": "#732032",
    "lip": "#AE4347",
    "tongue": "#FF8875",
    "teardrop": "#5AC9ED",
    "midnight": "#262044",
    "navy": "#2C294F",
    "indigo": "#403768",
    "slate": "#514470",
    "tint": "#6D598F",
    "sky": "#5BC6FF",
    "ice": "#9AE6FF",
    "milk": "#FFF4DF",
    "mint": "#A4D3C8",
    "sage": "#6EABA7",
    "thread": "#FFF5BF",
    "ink": "#102544",
    "tab": "#62C6D2",
    "tabBack": "#465785",
    "coral": "#EF654F",
    "wine": "#953C65",
    "berry": "#612849",
    "gold": "#FFD254",
    "brass": "#E38C21",
    "cream": "#FFEECE",
    "denim": "#454267",
    "leather": "#C27A3F",
    "sole": "#653923",
    "amber": "#FFB55A",
    "cobalt": "#2551AE",
    "teal": "#57ACB2",
    "edge": "#266874",
    "silver": "#BACAD9",
    "yellow": "#FFCC4A",
    "darkYellow": "#E29821",
    "orange": "#FF803C",
    "duck": "#FAD358",
    "fog": "#DDE9EB",
    "stage": "#213146",
    "chalk": "#FFFAF0",
    "stitch": "#53817F",
}


def linear(code):
    rgb = [int(code[j : j + 2], 16) / 255 for j in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]


def make_shaders():
    sets = {}
    for tag, color in PALETTE.items():
        name = "Buddy_" + tag
        shiny = tag in ("brass", "gold", "silver", "iris", "teardrop", "orange", "tab")
        mat = cmds.shadingNode(
            "blinn" if shiny else "lambert", asShader=True, name=name + "_MAT"
        )
        sg = cmds.sets(
            name=name + "_SG", empty=True, renderable=True, noSurfaceShader=True
        )
        cmds.connectAttr(mat + ".outColor", sg + ".surfaceShader")
        cmds.setAttr(mat + ".color", *linear(color), type="double3")
        cmds.setAttr(mat + ".diffuse", 0.78 if tag != "glint" else 0.64)
        cmds.setAttr(mat + ".ambientColor", 0.26, 0.26, 0.26, type="double3")
        if tag == "glint":
            cmds.setAttr(mat + ".incandescence", 0.92, 0.88, 0.8, type="double3")
        if shiny:
            strength = 0.26 if tag in ("gold", "silver", "brass") else 0.085
            cmds.setAttr(
                mat + ".specularColor", strength, strength, strength, type="double3"
            )
            cmds.setAttr(mat + ".eccentricity", 0.26)
            cmds.setAttr(mat + ".reflectivity", 0.02)
        sets[tag] = sg
    return sets
