import { crane, gamepad } from './featured.mjs';
import { modeling } from './modeling.mjs';
import { natural } from './natural.mjs';
import { materials } from './materials.mjs';
import { motion } from './motion.mjs';
import { imaging } from './imaging.mjs';
import { interactive } from './interactive.mjs';
import { documents } from './documents.mjs';

export const illustrations = {
  maya:crane, blender:gamepad,
  ...modeling, ...natural, ...materials, ...motion, ...imaging, ...interactive, ...documents,
};
