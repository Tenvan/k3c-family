// Vorschlag der Farbreihen für die Welt Britannien: Regenwolken und blassgoldenes Licht über sattem Grün. „cloth“ ist hier das blühende Heidekraut.
import { himmel, type Tonsatz, type Zeit } from '../landscape-nil/kit/tone';

export const TOENE: Record<Zeit, Tonsatz> = {
  morning: {
    sky: himmel('#4c647c #74889a #a4b0ac #d0ccac #ece0b0 #f4dea0 #e8c894'), haze: '#ccd0b8', hazeLight: '#fff0c0', above: '#94a0a4', below: '#6a644c', key: '#ffeab8', glint: '#fffae0', water: '#446c74',
    ramps: {
      cloud: '#3c4c64 #66788c #a0a8a8 #dcd8bc #fcf0cc #fffcec', far1: '#7488a0 #98a8b0 #c0c8b8 #f0ecc8', far2: '#54746c #8ca49c #c8d0bc #fffcec', forest1: '#48685c #789070 #a8b480 #f0e8b0', forest2: '#24483c #44704c #849c50 #d4cc80 #fcf4c0',
      depths: '#4c6c60 #789074 #b4bc88 #f4ecb4', leaf: '#0e2620 #1c4430 #3c6c34 #7c9c3c #ccc85c #fcf4a8', bark: '#1c1a1c #38302c #5c4c3c #9c8864 #f0e4bc', moss: '#1c3c24 #3c6c30 #80a03c #d4d070 #fcf8c4',
      earth: '#1a1a1a #322c26 #544838 #8c7c58 #dccc98', grass: '#103424 #28602c #64963a #b8c450 #fcf8a0', stone: '#30383c #586468 #8c9890 #ccccb0 #fcf8dc', castle: '#4c5c74 #808c98 #c4c4b4 #fff8dc', front: '#0a1416 #1c3424 #6c8c44', cloth: '#16302a #2c4c34 #6c3c74 #a85ca4 #dc98c8 #fce0ec',
    },
  },
  day: {
    sky: himmel('#3c6c94 #6490b0 #94b4c4 #b8ccc8 #d4dcc8 #e8e4c8 #ece0bc'), haze: '#c0d0cc', hazeLight: '#f0ecd0', above: '#a4b4bc', below: '#6c7058', key: '#fff4d0', glint: '#fffcec', water: '#3c7480',
    ramps: {
      cloud: '#4c6078 #7c90a4 #b4c0c4 #e4e4d8 #fcf8e8 #ffffff', far1: '#6484a4 #8ca8b8 #b8c8c4 #f0f0dc', far2: '#487468 #88a8a0 #c8d4c8 #ffffff', forest1: '#406c60 #6c9470 #a0b880 #ecf0c4', forest2: '#204c3c #3c7848 #7ca84c #c8d480 #f8fccc',
      depths: '#3c6858 #689070 #a8bc84 #f0f0b8', leaf: '#0c2a20 #184c30 #347834 #74a83c #c0cc58 #f8f8a4', bark: '#1a1a1c #3a322e #60503e #a08c6c #f4ecd0', moss: '#184024 #3c7430 #80ac40 #d0d878 #fcfcd0',
      earth: '#1a1a1a #362e28 #5a4c3a #94845c #e4d4a4', grass: '#0c3824 #246c30 #5ca43c #b0d050 #f8fca4', stone: '#303a40 #5c6a70 #94a09c #d0d4c0 #fcfcec', castle: '#446080 #7c94a8 #c4ccc4 #fffcec', front: '#0a1618 #1c3c28 #7ca048', cloth: '#143428 #2c5438 #743c80 #b464b0 #e4a4d4 #fce8f4',
    },
  },
  evening: {
    sky: himmel('#2c3c54 #4c5868 #84807c #c0a078 #ecc078 #f4b464 #dc9454'), haze: '#c0a484', hazeLight: '#ffd890', above: '#6c7080', below: '#54442c', key: '#ffd084', glint: '#ffe4a8', water: '#345464',
    ramps: {
      cloud: '#28344c #505868 #98847c #e0ac74 #ffd484 #fff4cc', far1: '#546480 #7c7c84 #b89c80 #fcd094', far2: '#405850 #7c7c70 #c8a880 #ffe0ac', forest1: '#344c48 #5c6850 #948450 #ecbc70', forest2: '#183430 #38543c #74783c #d0a850 #ffe08c',
      depths: '#384e48 #60684c #a49058 #f0c074', leaf: '#0a1c1c #143824 #345428 #78782c #d0a03c #ffe07c', bark: '#141418 #2c2624 #4c3a2c #90683c #f0b868', moss: '#142c1e #305028 #70742c #d0a848 #ffe494',
      earth: '#141414 #2a2420 #46382a #7c603c #d0a060', grass: '#0c2820 #244c24 #64782c #c4a83c #ffe880', stone: '#24282e #484c50 #787068 #bc9c74 #fcd494', castle: '#34446c #646c80 #b89c84 #ffdca0', front: '#080e10 #14241c #5c6430', cloth: '#142420 #28382a #5c2c5c #984878 #dc7c90 #ffc8b0',
    },
  },
  ember: {
    sky: himmel('#1c2438 #343850 #64505c #a4604c #d88040 #d46c34 #a4482c'), haze: '#906454', hazeLight: '#f8a058', above: '#504c60', below: '#402c20', key: '#ffa054', glint: '#ffbc74', water: '#28404c',
    ramps: {
      cloud: '#1c2438 #40405a #84545c #d47444 #ffa450 #ffd890', far1: '#38446c #5c5068 #a06858 #f49c5c', far2: '#28403c #5c5450 #a87450 #fcac68', forest1: '#243838 #48483c #78603c #cc8c4c', forest2: '#10241f #283824 #585020 #ac7830 #f8b050',
      depths: '#283838 #4c483c #886444 #d08c4c', leaf: '#08141a #10281c #283c1c #5c5420 #a87028 #fcb44c', bark: '#0e0e14 #221c1c #3c2c22 #74482a #dc8c44', moss: '#0e2018 #243c20 #545420 #ac8034 #fcc464',
      earth: '#101012 #201c1a #382a20 #64442c #b87840', grass: '#081c18 #1a381c #48541e #987828 #f8bc50', stone: '#1a1c26 #34343c #585050 #946c50 #ec9c60', castle: '#242e54 #484868 #90605c #fcac68', front: '#050a0c #101a16 #48401e', cloth: '#0e1a1a #20281e #48203c #803450 #c85c58 #ffa070',
    },
  },
  night: {
    sky: himmel('#0c1830 #162844 #223c58 #305064 #40606c #4c6c74 #506c70'), haze: '#385464', hazeLight: '#8cb0b8', above: '#465c74', below: '#28342f', key: '#acccdc', glint: '#d4ecf0', water: '#143444',
    ramps: {
      cloud: '#142036 #28405a #486478 #6c8c9c #a0bcc4 #dcecec', far1: '#243854 #385468 #587888 #9cb8c0', far2: '#1c3a40 #34545c #607c80 #b8d0d0', forest1: '#142c30 #244440 #40645c #88a49c', forest2: '#0a1e20 #12342c #28503c #587c68 #acc8b4',
      depths: '#142e34 #244640 #406458 #7c9c8c', leaf: '#04100f #0a221c #14382c #2c5444 #5c846c #b4d4bc', bark: '#0a0e14 #181e26 #2c363c #54666c #a8c0c0', moss: '#082018 #143c28 #2c5c3c #5c8868 #b4d8bc',
      earth: '#0a0e12 #161c22 #283036 #465458 #84989c', grass: '#061e18 #0e3a28 #20563a #50846a #b0d8bc', stone: '#141e28 #283640 #465860 #748c90 #bcd0d0', castle: '#18304c #345468 #6c8894 #cce0e4', front: '#03080c #08161a #2c4c3c', cloth: '#081a1c #142c2c #302c50 #58487c #8c7cac #ccc0dc',
    },
  },
};

/** Stärke der Lichtbahnen gegenüber dem Wald: durch Wolkenlücken fallen sie kräftiger. */
export const STRAHLEN = 1.05;
/** Zeilen, deren Laub in einer eigenen Farbreihe steht (Feld `ramp` der Zeile). */
export const ZEILEN: Record<string, 'cloth'> = { busch: 'cloth' };
