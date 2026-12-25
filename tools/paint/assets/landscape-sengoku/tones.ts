// Vorschlag der Farbreihen für die Welt Sengoku. „cloth“ ist hier die Kirschblüte (Kronen und freistehende Bäume), „moss“ das Bambusgrün.
import { himmel, type Tonsatz, type Zeit } from '../landscape-nil/kit/tone';

export const TOENE: Record<Zeit, Tonsatz> = {
  morning: {
    sky: himmel('#5f7ba4 #8d9cb8 #c4b4c0 #ecc4b8 #f8d4b4 #f8cfa8 #eeb49c'), haze: '#e0c0bc', hazeLight: '#ffe4c0', above: '#a4a0b0', below: '#6e6058', key: '#ffd8b0', glint: '#fff0dc', water: '#4a7c90',
    ramps: {
      cloud: '#8a90ac #b0a8bc #dcb8be #f6d2c0 #ffe8d0 #fff8ee', far1: '#8290b4 #aea6c0 #dcbcc0 #ffe0c8', far2: '#56749a #8aa0b4 #d0bcbc #fce4cc', forest1: '#3c6070 #648884 #a8a890 #f0d2b0', forest2: '#1e444c #3c6a58 #88984e #dcc084 #ffe8c0',
      depths: '#4c7070 #7c9684 #c0ae90 #f4d4b0', leaf: '#0e2a30 #1c4640 #2e6444 #6c8a4a #c8b460 #ffe8a0', bark: '#1e1a24 #3e2e34 #664a48 #a47c68 #f4cca4', moss: '#1c3c30 #3a6a40 #7c9c48 #d0c48c #fcf0dc',
      earth: '#1e1c22 #3a302e #5c4a40 #94785c #e0bc90', grass: '#143830 #2c5e3c #6a9044 #c4bc58 #fcf0a0', stone: '#343a48 #5c6270 #948e94 #ccb8ac #fce6cc', castle: '#4c5a80 #8088a4 #d0b8bc #fff0e0', front: '#0c141c #2c2832 #e8a0b0', cloth: '#3c1c34 #84405c #c46c88 #ec9cac #fccccc #fff2ea',
    },
  },
  day: {
    sky: himmel('#3c84c0 #64a4d0 #98c4dc #b4d0e0 #c8dae0 #d8dcdc #e0d4d0'), haze: '#b8ccdc', hazeLight: '#e8e8e4', above: '#b8c4d0', below: '#747464', key: '#fff0d8', glint: '#fffcf0', water: '#3484a0',
    ramps: {
      cloud: '#94acc8 #b8c8d8 #dce0e4 #f6eeea #fffaf4 #ffffff', far1: '#6488b4 #8ca8c8 #bccad8 #f4f0ec', far2: '#3c74a0 #6c9cb8 #acc8d4 #fcf6ec', forest1: '#386878 #5c9080 #98b48c #ecf0dc', forest2: '#1c4c50 #387454 #7ca450 #c8d08c #fcfce0',
      depths: '#3c706c #689478 #a8bc88 #f0eabc', leaf: '#0c2e2e #18503c #2c7444 #64a04c #b4c860 #f8f4a4', bark: '#1c1a20 #3c3032 #64504a #a08470 #f0dcbc', moss: '#1c4830 #3c7c40 #7cac48 #d0d49c #fcf8ec',
      earth: '#1e1e20 #3c3430 #604e42 #9c8264 #e4cca0', grass: '#104030 #286c3c #5ca044 #b0cc58 #f8f8a4', stone: '#343e48 #606a74 #98a0a4 #ccccc4 #f8f4e4', castle: '#345480 #6c8cb0 #c0d0e0 #fffcf6', front: '#0c1820 #283038 #f0b0c0', cloth: '#4c2440 #a04c70 #dc7c9c #f8a8bc #ffd8dc #fffaf6',
    },
  },
  evening: {
    sky: himmel('#33406c #5c5684 #986c90 #d08488 #f0a07c #f0946c #dc7464'), haze: '#c88c88', hazeLight: '#ffc08c', above: '#84788c', below: '#5a443c', key: '#ffb878', glint: '#ffd0a0', water: '#305474',
    ramps: {
      cloud: '#58587c #846a88 #c0788a #ec9480 #ffbc88 #ffe4bc', far1: '#5c6090 #886c94 #cc8488 #ffbc94', far2: '#3c4c74 #6c6484 #bc7c80 #ffc498', forest1: '#2c4458 #505a68 #907068 #ecac80', forest2: '#142e3c #2c4a44 #64683c #cc9454 #ffd08c',
      depths: '#38505c #5e6860 #a88068 #ecac78', leaf: '#0a1c28 #143434 #264c34 #5c6834 #bc8c3c #ffcc70', bark: '#16121c #30222a #583a38 #9c6448 #f4a868', moss: '#142c2a #2c5038 #646c34 #c8a068 #ffe0b0',
      earth: '#17141a #2e2426 #4c3830 #845a40 #d49860', grass: '#0e2828 #244630 #5c6834 #c09840 #ffdc78', stone: '#262838 #464454 #786870 #b88c78 #f8c090', castle: '#383c68 #645c84 #b87c80 #ffd0a4', front: '#080e16 #1c1a28 #c06c80', cloth: '#30142c #6c2c50 #ac4c6c #e47c80 #ffb494 #ffe4c0',
    },
  },
  ember: {
    sky: himmel('#262c58 #48406c #804c74 #b45468 #d86858 #cc5850 #a44450'), haze: '#985c70', hazeLight: '#f48c64', above: '#605878', below: '#443034', key: '#ff8c5c', glint: '#ffac7c', water: '#283e60',
    ramps: {
      cloud: '#3c3c64 #644870 #a05068 #d46858 #fc9460 #ffcc98', far1: '#404070 #684a74 #b05c6c #f48c6c', far2: '#2c3460 #54446c #a0545c #f49064', forest1: '#20304c #3c4054 #785050 #c87c5c', forest2: '#10222e #203634 #484830 #a06c38 #f0a45c',
      depths: '#2a3a48 #48484c #845450 #cc7c58', leaf: '#08141e #0e2628 #1c382a #485028 #946830 #f8a858', bark: '#100e18 #261a24 #482c30 #805038 #e08c54', moss: '#0e2020 #20382a #4c5028 #a47850 #f8c494',
      earth: '#121018 #26201e #3e2c2a #6c4634 #bc7c50', grass: '#0a1c20 #1a3226 #44502a #947030 #f0b460', stone: '#1c1e2e #363448 #5c505c #947064 #e89c78', castle: '#28305c #4c4470 #985c68 #fcac84', front: '#060a12 #161422 #98485e', cloth: '#240e24 #502040 #883854 #c45c60 #f49070 #ffc89c',
    },
  },
  night: {
    sky: himmel('#0e1838 #18264c #263c64 #345074 #44607e #506c84 #546c80'), haze: '#3c5074', hazeLight: '#8ca8cc', above: '#4c6088', below: '#2a3040', key: '#b0c8f0', glint: '#d4e4fc', water: '#183454',
    ramps: {
      cloud: '#202e50 #304468 #486084 #6c88ac #a0b8d4 #dce6f4', far1: '#2a3a64 #3c5076 #5e7498 #a0b4d0', far2: '#1c3054 #304a6c #587090 #a0b8d0', forest1: '#162a40 #243e50 #405a6c #8098ac', forest2: '#0a1a28 #122c36 #264044 #54707c #a8c0cc',
      depths: '#162c40 #243e50 #3e5868 #708c9c', leaf: '#050f1c #0a1e2c #143234 #284c4c #587c80 #b0d0cc', bark: '#0a0c18 #181a2a #2c3044 #525a74 #a4b0cc', moss: '#081a20 #143034 #2a4c48 #587c78 #b0d0c4',
      earth: '#0b0d18 #181a28 #2a2c3c #484c64 #848ca8', grass: '#071a22 #102e30 #24464a #54747c #b0ced4', stone: '#161c2e #2a3248 #485068 #747c98 #bcc4dc', castle: '#1c2c54 #3c4c74 #74849c #d0d8e8', front: '#03070f #0a0e1a #546080', cloth: '#141430 #30305c #585684 #8c88b0 #c0bcd8 #eceaf8',
    },
  },
};

/** Stärke der Lichtbahnen gegenüber dem Wald. */
export const STRAHLEN = 0.7;
/** Zeilen, deren Laub in einer eigenen Farbreihe steht (Feld `ramp` der Zeile). */
export const ZEILEN: Record<string, 'cloth'> = { krone: 'cloth', laubbaum: 'cloth' };
