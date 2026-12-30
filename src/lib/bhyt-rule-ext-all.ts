import * as Xg1a from "./bhyt-rule-ext-g1a";
import * as Xg1b from "./bhyt-rule-ext-g1b";
import * as Xg2 from "./bhyt-rule-ext-g2";
import * as Xg3 from "./bhyt-rule-ext-g3";
import * as Xg4 from "./bhyt-rule-ext-g4";
import * as Xg5 from "./bhyt-rule-ext-g5";
import * as Xg6 from "./bhyt-rule-ext-g6";
import * as Xg7 from "./bhyt-rule-ext-g7";
import * as Xg8 from "./bhyt-rule-ext-g8";

const all = [Xg1a, Xg1b, Xg2, Xg3, Xg4, Xg5, Xg6, Xg7, Xg8];
const merge = <T,>(pick: (m: (typeof all)[number]) => Record<string, T>): Record<string, T> => Object.assign({}, ...all.map(pick));
export const EXT_LEGAL = merge((m) => m.LEGAL_EXT);
export const EXT_LOGIC_CHECK = merge((m) => m.LOGIC_CHECK_EXT);
export const EXT_LOGIC_REV = merge((m) => m.LOGIC_REV_EXT);
