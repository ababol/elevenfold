window.KEEP=true
export const look={shade:'real',tone:'neutral',sky:['#046b9d','#239db3','#b7edda'],clouds:0,sun:{dir:[.78,.74,.38],power:3.65,color:'#ffdbac'},fill:{sky:'#93c5fa',ground:'#995370',power:.93},envPower:.5,fog:{near:21,far:94,color:'#98d5d5'},bloom:{threshold:1.04,strength:.16,radius:.35}}
import {play} from './lane.js'
import {boss,wrath} from './duel.js'
import {arrive} from './arrival.js'
export const shots={play,boss,wrath,arrive}
