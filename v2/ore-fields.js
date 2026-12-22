import {shaftOres} from './shaft-ores.js'
export const extraRocks=[
  // Old Mine, leaving the portal approach open.
  ['oldIron1',-60.7,-92.1,'ironOre',1],
  ['oldIron2',-64.6,-94.3,'ironOre',1],
  ['oldIron3',-63.1,-98.4,'ironOre',1],
  ['oldIron4',-49.2,-90.9,'ironOre',1],
  ['oldIron5',-45.3,-93.1,'ironOre',1],
  ['oldCoal1',-58.9,-98.2,'coal',5],
  ['oldCoal2',-54.5,-99.4,'coal',5],
  ['oldCoal3',-50.4,-98.7,'coal',5],
  ['oldCoal4',-47.6,-95.9,'coal',5],

  // Spider grotto. Two seams flank the southern entrance.
  ['grottoMithril1',129.2,-254.6,'mithrilOre',20],
  ['grottoMithril2',132.6,-250.8,'mithrilOre',20],
  ['grottoMithril3',150.8,-253.9,'mithrilOre',20],
  ['grottoMithril4',147.9,-250.6,'mithrilOre',20],
  ['grottoCoal1',125.7,-252.6,'coal',5],
  ['grottoCoal2',129.1,-248.1,'coal',5],
  ['grottoCoal3',154.1,-251.5,'coal',5],

  // Dusk Rise quarry, on the southeastern shoulder.
  ['duskCoal1',-86.5,-483.5,'coal',5],
  ['duskCoal2',-85.6,-479.7,'coal',5],
  ['duskCoal3',-87.3,-475.5,'coal',5],
  ['duskCoal4',-83.3,-473.5,'coal',5],
  ['duskCoal5',-78.9,-474.6,'coal',5],
  ['duskCoal6',-75.2,-472.6,'coal',5],
  ['duskCoal7',-71.3,-475.8,'coal',5],
  ['duskMithril1',-73.2,-479.7,'mithrilOre',20],
  ['duskMithril2',-74.1,-484.2,'mithrilOre',20],
  ['duskMithril3',-77.2,-487.1,'mithrilOre',20],
  ['duskMithril4',-81.7,-486.4,'mithrilOre',20],
  ['duskAdamant1',-81.6,-482.2,'adamantOre',30],
  ['duskAdamant2',-77.6,-481.2,'adamantOre',30],
  ['duskAdamant3',-80.6,-478.1,'adamantOre',30],

  // Sunwall, west of the summit.
  ['sunAdamant1',281.6,-652.6,'adamantOre',30],
  ['sunAdamant2',285.8,-654.1,'adamantOre',30],
  ['sunAdamant3',289.6,-652.2,'adamantOre',30],
  ['sunAdamant4',291.5,-648.4,'adamantOre',30],
  ['sunCoal1',287.3,-647.5,'coal',5],
  ['sunCoal2',283.2,-645.8,'coal',5],
  ['sunCoal3',279.4,-648.9,'coal',5],

  // Nightfall, northwest of the summit.
  ['nightRunite1',-191.5,-799.7,'runiteOre',40],
  ['nightRunite2',-195.8,-800.1,'runiteOre',40]
]

export const oreSites=[
  ['west',-7,-1.5,'ironOre',1],['east',7,-1.5,'ironOre',1],
  ['oldWest',-56,-92,'ironOre',1],['oldEast',-53,-92,'ironOre',1],
  ['coalWest',-57,-94,'coal',5],['coalEast',-53,-95,'coal',5],
  ['grottoWest',133,-255,'mithrilOre',20],['grottoEast',147,-255,'mithrilOre',20],
  ...extraRocks,...shaftOres
]
